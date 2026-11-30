"""Real pgvector storage with model identity and tenant filtering. Lab DB only."""

import hashlib
import json
import os

from support_rag.documents import load_chunks
from support_rag.retrieval import can_access, cosine_similarity

DEFAULT_DSN = "postgresql://support_rag:local-lab-only@localhost:55432/support_rag_lab"


def open_database(dsn, dimensions, model_id, schema="support_rag_demo"):
    if not 1 <= dimensions <= 2000:
        raise ValueError("HNSW vector dimension must be between 1 and 2000 in this lab")
    import psycopg
    from psycopg import sql
    from pgvector.psycopg import register_vector
    if psycopg.conninfo.conninfo_to_dict(dsn).get("dbname") != "support_rag_lab":
        raise ValueError("This teaching adapter only writes to the support_rag_lab database")
    try:
        db = psycopg.connect(dsn, connect_timeout=5, autocommit=True)
    except psycopg.Error as error:
        raise RuntimeError(f"PostgreSQL connection failed ({type(error).__name__}); start the lab Compose service") from None
    try:
        with db.transaction():
            db.execute("CREATE EXTENSION IF NOT EXISTS vector")
            register_vector(db)
            db.execute(sql.SQL("CREATE SCHEMA IF NOT EXISTS {}").format(sql.Identifier(schema)))
            db.execute(sql.SQL("SET search_path TO {}, public").format(sql.Identifier(schema)))
            db.execute("CREATE TABLE IF NOT EXISTS settings (singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), dimensions integer, model_id text)")
            db.execute("INSERT INTO settings VALUES (true,%s,%s) ON CONFLICT DO NOTHING", (dimensions, model_id))
            stored = db.execute("SELECT dimensions, model_id FROM settings").fetchone()
            if stored != (dimensions, model_id):
                raise ValueError("Embedding model or dimension mismatch: create a new collection and re-embed")
            db.execute(sql.SQL("CREATE TABLE IF NOT EXISTS chunks (id text PRIMARY KEY, tenant text NOT NULL, "
                               "roles text[] NOT NULL, payload jsonb NOT NULL, embedding vector({}) NOT NULL)").format(sql.Literal(dimensions)))
            db.execute("CREATE INDEX IF NOT EXISTS chunks_hnsw ON chunks USING hnsw (embedding vector_cosine_ops)")
        return db
    except Exception:
        db.close()
        raise


def upsert_chunks(db, chunks, vectors):
    from pgvector import Vector
    if len(chunks) != len(vectors):
        raise ValueError("Every chunk must have exactly one embedding")
    dimensions = db.execute("SELECT dimensions FROM settings").fetchone()[0]
    for vector in vectors:
        if len(vector) != dimensions:
            raise ValueError("Embedding dimension does not match collection")
        cosine_similarity(vector, vector)
    with db.transaction():
        with db.cursor() as cursor:
            cursor.executemany("INSERT INTO chunks VALUES (%s,%s,%s,%s,%s) ON CONFLICT(id) DO UPDATE SET "
                               "tenant=excluded.tenant,roles=excluded.roles,payload=excluded.payload,embedding=excluded.embedding",
                               [(chunk["id"], chunk["tenant"], chunk["roles"], json.dumps(chunk), Vector(vector))
                                for chunk, vector in zip(chunks, vectors)])


def search_chunks(db, query_vector, tenant, roles, top_k=3, mode="exact"):
    from pgvector import Vector
    dimensions = db.execute("SELECT dimensions FROM settings").fetchone()[0]
    if len(query_vector) != dimensions:
        raise ValueError("Query dimension does not match stored embedding model")
    cosine_similarity(query_vector, query_vector)
    if mode not in {"exact", "ann"} or not 1 <= top_k <= 20:
        raise ValueError("Use exact/ann and top_k between 1 and 20")
    with db.transaction():
        db.execute("SET LOCAL statement_timeout='5s'")
        if mode == "exact":
            db.execute("SET LOCAL enable_indexscan=off")
            db.execute("SET LOCAL enable_bitmapscan=off")
        else:
            db.execute("SET LOCAL enable_seqscan=off")
            db.execute("SET LOCAL hnsw.ef_search=100")
            db.execute("SET LOCAL hnsw.iterative_scan='strict_order'")
        rows = db.execute("SELECT payload FROM chunks WHERE tenant=%s AND roles && %s::text[] "
                          "ORDER BY embedding <=> %s LIMIT %s",
                          (tenant, list(roles), Vector(query_vector), top_k)).fetchall()
    return [row[0] for row in rows]


def pgvector_demo(embedding_provider="offline", query="What is the warranty period?"):
    if embedding_provider == "offline":
        model_id = "three-dimensional-fixture-v1"
        chunks = [{"id": "warranty:1:0", "text": "Two-year warranty.", "source": "synthetic://fixture/warranty",
                   "tenant": "acme", "roles": ["support"]},
                  {"id": "charging:1:0", "text": "Charging instructions.", "source": "synthetic://fixture/charging",
                   "tenant": "acme", "roles": ["support"]}]
        vectors, query_vector = [[1, 0, 0], [0, 1, 0]], [1, 0, 0]
    else:
        from support_rag.providers import embed_texts, model_name
        model_id = embedding_provider + ":" + model_name("EMBEDDING_MODEL")
        chunks = [chunk for chunk in load_chunks() if can_access(chunk, "acme", {"support"})]
        embeddings = embed_texts([query, *(chunk["text"] for chunk in chunks)], embedding_provider)
        query_vector, vectors = embeddings[0], embeddings[1:]
    schema = "demo_" + hashlib.sha256(model_id.encode()).hexdigest()[:12]
    db = open_database(os.getenv("DATABASE_URL", DEFAULT_DSN), len(query_vector), model_id, schema=schema)
    try:
        upsert_chunks(db, chunks, vectors)
        exact = search_chunks(db, query_vector, "acme", {"support"}, mode="exact")
        ann = search_chunks(db, query_vector, "acme", {"support"}, mode="ann")
        exact_ids, ann_ids = [c["id"] for c in exact], [c["id"] for c in ann]
        return {"mode": "fixture adapter check" if embedding_provider == "offline" else "real semantic document retrieval",
                "embedding_model": model_id, "dimensions": len(query_vector), "schema": schema,
                "stored_chunks": db.execute("SELECT count(*) FROM chunks").fetchone()[0],
                "exact_ids": exact_ids, "ann_ids": ann_ids,
                "ann_recall_at_k": len(set(ann_ids) & set(exact_ids)) / len(exact_ids) if exact_ids else None,
                "hits": exact, "note": "Persistent PostgreSQL rows; tiny corpus, not a performance benchmark. Offline fixtures ignore query wording."}
    finally:
        db.close()
