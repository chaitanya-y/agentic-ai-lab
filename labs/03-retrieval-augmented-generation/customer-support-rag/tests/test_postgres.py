import importlib
import os
import uuid

import pytest


def api():
    try:
        return importlib.import_module("support_rag.postgres")
    except ModuleNotFoundError:
        pytest.fail("Implement the real pgvector adapter")


def test_postgres_rejects_invalid_dimensions_before_connecting():
    with pytest.raises(ValueError, match="dimension"):
        api().open_database("postgresql://not-a-server", 0, "fixture")


@pytest.fixture
def store():
    dsn = os.getenv("SUPPORT_RAG_TEST_DSN")
    if not dsn:
        pytest.skip("Set SUPPORT_RAG_TEST_DSN to the isolated support_rag_lab service")
    postgres = api()
    schema = "test_" + uuid.uuid4().hex
    db = postgres.open_database(dsn, 3, "fixture-v1", schema=schema)
    yield postgres, db
    from psycopg import sql
    # Only this test's unique, validated schema is removed.
    with db.transaction():
        db.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(schema)))
    db.close()


@pytest.mark.integration
def test_pgvector_persists_filters_and_matches_exact_ann(store):
    postgres, db = store
    chunks = [{"id": "public:1:0", "text": "warranty", "tenant": "acme", "roles": ["support"], "source": "synthetic://public"},
              {"id": "other:1:0", "text": "private", "tenant": "beta", "roles": ["support"], "source": "synthetic://other"},
              {"id": "manager:1:0", "text": "secret", "tenant": "acme", "roles": ["manager"], "source": "synthetic://manager"}]
    postgres.upsert_chunks(db, chunks, [[1, 0, 0], [1, 0, 0], [1, 0, 0]])
    for mode in ("exact", "ann"):
        hits = postgres.search_chunks(db, [1, 0, 0], "acme", {"support"}, mode=mode)
        assert [hit["id"] for hit in hits] == ["public:1:0"]
        assert hits[0]["source"] == "synthetic://public"
    with pytest.raises(ValueError, match="dimension"):
        postgres.search_chunks(db, [1, 0], "acme", {"support"})


@pytest.mark.integration
def test_pgvector_rejects_wrong_embedding_model_on_reopen(store):
    postgres, db = store
    schema = db.execute("SELECT current_schema()").fetchone()[0]
    with pytest.raises(ValueError, match="model"):
        postgres.open_database(os.environ["SUPPORT_RAG_TEST_DSN"], 3, "different-model", schema=schema)
