"""A single-worker SQLite analogue of a durable queue and published index."""

import json
from pathlib import Path
import sqlite3
import uuid

from support_rag.documents import chunk_document


def should_apply(current_version, incoming_version):
    return incoming_version > current_version


def open_store(path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE IF NOT EXISTS jobs (
            event_id TEXT PRIMARY KEY, payload TEXT NOT NULL, operation TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'queued', attempts INTEGER NOT NULL DEFAULT 0,
            error TEXT);
        CREATE TABLE IF NOT EXISTS documents (
            id TEXT PRIMARY KEY, version INTEGER NOT NULL, deleted INTEGER NOT NULL,
            payload TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS published (
            id TEXT PRIMARY KEY, document_id TEXT NOT NULL, version INTEGER NOT NULL,
            payload TEXT NOT NULL);
    """)
    return db


def enqueue(db, event_id, document, operation="upsert"):
    if operation not in {"upsert", "delete"}:
        raise ValueError("operation must be upsert or delete")
    with db:
        cursor = db.execute("INSERT OR IGNORE INTO jobs(event_id,payload,operation) VALUES (?,?,?)",
                            (event_id, json.dumps(document), operation))
    return cursor.rowcount == 1


def process_next(db):
    """One atomic job. A process crash rolls back both data and acknowledgement."""
    with db:
        row = db.execute("SELECT * FROM jobs WHERE status IN ('queued','retry') ORDER BY attempts,rowid LIMIT 1").fetchone()
        if row is None:
            return None
        doc = json.loads(row["payload"])
        try:
            if not doc.get("id") or not isinstance(doc.get("version"), int) or doc["version"] < 1:
                raise ValueError("Document requires an ID and a positive integer version")
            current = db.execute("SELECT version FROM documents WHERE id=?", (doc["id"],)).fetchone()
            status = "ignored"
            if should_apply(current["version"] if current else 0, doc["version"]):
                deleted = row["operation"] == "delete"
                if not deleted and (not doc.get("text", "").strip() or doc.get("authority") != "approved-policy"
                                    or doc.get("status") != "active" or not doc.get("tenant") or not doc.get("roles")):
                    raise ValueError("Quarantine: empty extraction, unapproved source, inactive policy, or missing ACL")
                stored = {**doc, "text": ""} if deleted else doc
                db.execute("INSERT INTO documents VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET "
                           "version=excluded.version,deleted=excluded.deleted,payload=excluded.payload",
                           (doc["id"], doc["version"], int(deleted), json.dumps(stored)))
                status = "applied"
            db.execute("UPDATE jobs SET status='done',attempts=attempts+1,error=NULL WHERE event_id=?", (row["event_id"],))
            return {"event_id": row["event_id"], "status": status}
        except (ValueError, KeyError, TypeError) as error:
            status = "dead" if row["attempts"] + 1 >= 3 else "retry"
            db.execute("UPDATE jobs SET status=?,attempts=attempts+1,error=? WHERE event_id=?",
                       (status, str(error), row["event_id"]))
            return {"event_id": row["event_id"], "status": status, "error": str(error)}


def publish_index(db):
    """Replace the tiny serving snapshot atomically after all chunks are prepared."""
    with db:
        rows = db.execute("SELECT payload FROM documents WHERE deleted=0").fetchall()
        chunks = [chunk for row in rows for chunk in chunk_document(json.loads(row["payload"]))]
        db.execute("DELETE FROM published")
        db.executemany("INSERT INTO published VALUES (?,?,?,?)", [
            (c["id"], c["document_id"], c["version"], json.dumps(c)) for c in chunks])
    return len(chunks)


def read_index(db):
    """A tombstone or newer version hides an old published snippet immediately."""
    rows = db.execute("SELECT p.payload FROM published p JOIN documents d ON p.document_id=d.id "
                      "WHERE d.deleted=0 AND p.version=d.version ORDER BY p.id").fetchall()
    return [json.loads(row["payload"]) for row in rows]


def ingestion_demo(path):
    doc_id = "demo-" + uuid.uuid4().hex[:8]
    doc = {"id": doc_id, "version": 2, "text": "Warranty lasts two years.", "source": "synthetic://demo",
           "tenant": "acme", "roles": ["support"], "authority": "approved-policy", "status": "active"}
    db = open_store(path)
    try:
        enqueue(db, doc_id + "-new", doc)
        duplicate = enqueue(db, doc_id + "-new", doc)
        process_next(db)
        enqueue(db, doc_id + "-replay", doc)
        replay = process_next(db)
        enqueue(db, doc_id + "-old", {**doc, "version": 1})
        stale = process_next(db)
        publish_index(db)
        enqueue(db, doc_id + "-delete", {**doc, "version": 3}, "delete")
        process_next(db)
        hidden = not any(c["document_id"] == doc_id for c in read_index(db))
    finally:
        db.close()
    db = open_store(path)
    try:
        persisted = db.execute("SELECT deleted FROM documents WHERE id=?", (doc_id,)).fetchone()["deleted"] == 1
    finally:
        db.close()
    return {"db": str(path), "duplicate_queued": duplicate, "replay_ignored": replay["status"] == "ignored",
            "stale_ignored": stale["status"] == "ignored", "deletion_hidden": hidden,
            "tombstone_survived_restart": persisted, "scope": "single-worker local analogue"}
