import importlib

import pytest


def api():
    try:
        return importlib.import_module("support_rag.ingestion")
    except ModuleNotFoundError:
        pytest.fail("Implement the durable ingestion lifecycle")


def document(version=1, text="Warranty is two years"):
    return {"id": "warranty", "version": version, "text": text, "source": "synthetic://warranty",
            "tenant": "acme", "roles": ["support"], "status": "active", "authority": "approved-policy"}


def test_strict_version_gate():
    assert api().should_apply(2, 3) is True
    assert api().should_apply(2, 2) is False
    assert api().should_apply(2, 1) is False


def test_duplicate_replay_and_reordered_jobs_are_safe(tmp_path):
    ingest = api()
    db = ingest.open_store(tmp_path / "index.sqlite")
    assert ingest.enqueue(db, "event-new", document(2)) is True
    assert ingest.enqueue(db, "event-new", document(2)) is False
    assert ingest.process_next(db)["status"] == "applied"
    ingest.enqueue(db, "event-old", document(1))
    assert ingest.process_next(db)["status"] == "ignored"
    ingest.enqueue(db, "event-replay", document(2))
    assert ingest.process_next(db)["status"] == "ignored"
    ingest.publish_index(db)
    assert [c["id"] for c in ingest.read_index(db)] == ["warranty:2:0"]
    db.close()


def test_delete_tombstone_hides_published_data_and_survives_restart(tmp_path):
    ingest = api()
    path = tmp_path / "index.sqlite"
    db = ingest.open_store(path)
    ingest.enqueue(db, "add", document())
    ingest.process_next(db)
    ingest.publish_index(db)
    assert len(ingest.read_index(db)) == 1
    ingest.enqueue(db, "delete", document(2), operation="delete")
    ingest.process_next(db)
    assert ingest.read_index(db) == []
    db.close()
    db = ingest.open_store(path)
    ingest.enqueue(db, "late-add", document())
    assert ingest.process_next(db)["status"] == "ignored"
    assert ingest.read_index(db) == []
    db.close()


def test_retries_are_bounded_and_bad_source_is_quarantined(tmp_path):
    ingest = api()
    db = ingest.open_store(tmp_path / "index.sqlite")
    ingest.enqueue(db, "broken", document(text=""))
    assert [ingest.process_next(db)["status"] for _ in range(3)] == ["retry", "retry", "dead"]
    assert ingest.process_next(db) is None
    assert ingest.publish_index(db) == 0
    db.close()


def test_unapproved_source_never_reaches_published_index(tmp_path):
    ingest = api()
    db = ingest.open_store(tmp_path / "index.sqlite")
    ingest.enqueue(db, "untrusted", {**document(), "authority": "forum"})
    assert ingest.process_next(db)["status"] == "retry"
    assert ingest.publish_index(db) == 0
    db.close()
