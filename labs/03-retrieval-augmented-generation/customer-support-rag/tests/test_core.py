import importlib
import math

import pytest


def module(name):
    try:
        return importlib.import_module(f"support_rag.{name}")
    except ModuleNotFoundError:
        pytest.fail(f"Implement support_rag.{name} before this behavior can pass")


@pytest.fixture
def document():
    return {"id": "warranty", "text": "one two three four five six", "source": "synthetic://warranty",
            "tenant": "a", "roles": ["support"], "version": 1}


def test_chunking_preserves_metadata_and_overlap(document):
    chunks = module("documents").chunk_document(document, max_words=4, overlap=1)
    assert [c["text"] for c in chunks] == ["one two three four", "four five six"]
    assert [c["id"] for c in chunks] == ["warranty:1:0", "warranty:1:1"]
    assert chunks[1]["source"] == "synthetic://warranty"
    assert chunks[1]["tenant"] == "a"
    assert chunks[1]["roles"] == ["support"]
    assert chunks[1]["document_id"] == "warranty"
    assert document["text"] == "one two three four five six"


def test_chunking_rejects_nonadvancing_window(document):
    with pytest.raises(ValueError, match="overlap"):
        module("documents").chunk_document(document, max_words=2, overlap=2)


def test_cosine_rejects_model_dimension_mismatch():
    with pytest.raises(ValueError, match="dimension"):
        module("retrieval").cosine_similarity([1, 0], [1, 0, 0])


def test_cosine_handles_zero_and_opposite_vectors():
    cosine = module("retrieval").cosine_similarity
    assert cosine([1, 0], [1, 0]) == 1
    assert cosine([1, 0], [-1, 0]) == -1
    with pytest.raises(ValueError, match="zero"):
        cosine([0, 0], [1, 0])
    with pytest.raises(ValueError, match="finite"):
        cosine([math.nan], [1])


def test_rank_fusion_rewards_agreement_without_double_counting():
    fuse = module("retrieval").reciprocal_rank_fusion
    assert fuse([["a", "b"], ["b", "c"]])[0] == "b"
    assert fuse([["a", "a", "b"], ["b"]])[0] == "b"


def test_missing_evidence_abstains_without_citations():
    answer = module("generation").answer_question("What is my order status?", [])
    assert answer["status"] == "insufficient_evidence"
    assert answer["citations"] == []
    assert "enough evidence" in answer["answer"]


def test_answer_cites_only_supplied_chunks(document):
    chunks = module("documents").chunk_document(document)
    answer = module("generation").answer_question("one", chunks)
    assert answer["citations"] == ["warranty:1:0"]
    assert "one two three four five six [warranty:1:0]" in answer["answer"]
    assert module("generation").citation_ids("x [warranty:1:0] y [warranty:1:0]") == ["warranty:1:0"]


def test_rejects_unknown_or_missing_citations(document):
    validate = module("generation").validate_citations
    chunks = module("documents").chunk_document(document)
    assert validate("Claim [warranty:1:0]", chunks) == ["warranty:1:0"]
    with pytest.raises(ValueError, match="citation"):
        validate("Claim [invented:1:0]", chunks)
    with pytest.raises(ValueError, match="citation"):
        validate("Uncited claim", chunks)


def test_cross_tenant_and_missing_acl_fail_closed():
    access = module("retrieval").can_access
    assert access({"tenant": "a", "roles": ["support"]}, "b", {"support"}) is False
    assert access({"tenant": "a", "roles": ["support"]}, "a", {"support"}) is True
    assert access({"tenant": "a"}, "a", {"support"}) is False
    assert access({"tenant": "a", "roles": ["admin"]}, "a", {"support"}) is False


def test_retrieval_filters_before_limit_and_ignores_empty_queries(document):
    retrieve = module("retrieval").retrieve
    chunk = module("documents").chunk_document(document)[0]
    denied = {**chunk, "id": "private:1:0", "tenant": "b", "text": "one one one"}
    for mode in ("keyword", "dense", "hybrid"):
        result = retrieve("one", [denied, chunk], tenant="a", roles={"support"}, mode=mode, top_k=1)
        assert [c["id"] for c in result] == ["warranty:1:0"]
    assert retrieve("", [chunk], tenant="a", roles={"support"}) == []
    assert retrieve("zzzzunknown", [chunk], tenant="a", roles={"support"}) == []


def test_lexical_reranker_rewards_term_coverage():
    rerank = module("retrieval").rerank
    chunks = [{"id": "a", "text": "charging charging charging"},
              {"id": "b", "text": "E17 charging error reset"}]
    assert rerank("E17 charging error", chunks)[0]["id"] == "b"


def test_evidence_recall_deduplicates_and_marks_unanswerable_not_applicable():
    recall = module("evaluation").evidence_recall
    assert recall({"warranty", "charging"}, ["warranty", "warranty"]) == 0.5
    assert recall({"warranty"}, []) == 0.0
    assert recall(set(), []) is None


def test_billion_vector_payload_and_invalid_sizes():
    size = module("scale").vector_bytes
    assert size(1_000_000_000, 768) == 3_072_000_000_000
    assert size(10, 8, 1) == 80
    with pytest.raises(ValueError):
        size(-1, 768)


def test_shard_demo_full_fanout_matches_exact():
    result = module("scale").shard_demo()
    assert result["full_fanout_recall"] == 1.0
    assert result["partial_fanout_recall"] < 1.0
    assert result["simulation"] is True
