import asyncio
import importlib
import json
from types import SimpleNamespace

import pytest


def api():
    try:
        return importlib.import_module("support_rag.ragas_eval")
    except ModuleNotFoundError:
        pytest.fail("Implement real Ragas metric result handling")


class Metric:
    """Stand-in for the external judge result, not a replacement Ragas score."""
    def __init__(self, value):
        self.value = value

    async def ascore(self, **fields):
        if self.value == "error":
            raise TimeoutError("Judge unavailable")
        return SimpleNamespace(value=self.value)


def test_failed_metrics_remain_errors_not_zero_scores():
    record = {"question": "warranty?", "reference": "two years", "response": "two years",
              "retrieved_contexts": ["Warranty lasts two years."]}
    metrics = {"context_precision": Metric(0.0), "context_recall": Metric("error"),
               "faithfulness": Metric(float("nan")), "factual_correctness": Metric(0.5)}
    result = asyncio.run(api().score_record(record, metrics))
    assert result["context_precision"] == {"status": "ok", "value": 0.0}
    assert result["context_recall"]["status"] == "error"
    assert result["context_recall"]["value"] is None
    assert result["faithfulness"]["status"] == "error"
    assert result["factual_correctness"]["value"] == 0.5


def test_live_evaluation_requires_opt_in(monkeypatch, tmp_path):
    monkeypatch.delenv("ALLOW_PAID_API_CALLS", raising=False)
    with pytest.raises(ValueError, match="ALLOW_PAID_API_CALLS"):
        api().run_ragas([], tmp_path / "never-created.jsonl")
    assert not (tmp_path / "never-created.jsonl").exists()


@pytest.mark.parametrize("metadata, status, reason", [
    ({"evidence_ids": [], "status": "insufficient_evidence"},
     "not_applicable", "unanswerable_abstention"),
    ({"evidence_ids": ["warranty"], "status": "insufficient_evidence"},
     "not_scored", "missing_required_evidence"),
    ({"evidence_ids": [], "status": "answered"},
     "not_scored", "answer_without_evidence"),
    ({"evidence_ids": ["warranty"], "status": "answered"},
     "not_scored", "answer_without_evidence"),
    ({}, "not_scored", "empty_retrieved_contexts"),
])
def test_empty_contexts_are_classified_without_inventing_judge_scores(metadata, status, reason):
    record = {"question": "warranty?", "reference": "two years", "response": "No evidence",
              "retrieved_contexts": [], **metadata}
    # These judge calls must not run with inputs that Ragas rejects.
    metrics = {name: Metric("error") for name in
               ("context_precision", "context_recall", "faithfulness")}
    metrics["factual_correctness"] = Metric(0.25)
    result = asyncio.run(api().score_record(record, metrics))
    for name in ("context_precision", "context_recall", "faithfulness"):
        assert result[name] == {"status": status, "value": None, "reason": reason}
    # Reference comparison is independent of retrieval and still gets scored.
    assert result["factual_correctness"] == {"status": "ok", "value": 0.25}


def test_empty_contexts_do_not_hide_a_reference_judge_failure():
    record = {"question": "warranty?", "reference": "two years", "response": "No evidence",
              "retrieved_contexts": [], "evidence_ids": [], "status": "insufficient_evidence"}
    result = asyncio.run(api().score_record(record, {"factual_correctness": Metric("error")}))
    assert result["factual_correctness"] == {"status": "error", "value": None,
                                             "error_type": "TimeoutError"}


def test_run_reports_unscored_metrics_and_preserves_each_record(monkeypatch, tmp_path):
    openai = pytest.importorskip("openai")
    llms = pytest.importorskip("ragas.llms")
    collections = pytest.importorskip("ragas.metrics.collections")

    class LocalClient:
        def __init__(self, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

    # Only the external judge boundary is replaced. Classification, counting,
    # and JSONL output all run through the real evaluation implementation.
    monkeypatch.setattr(api(), "validate_ragas_config", lambda: "test-judge")
    monkeypatch.setattr(openai, "AsyncOpenAI", LocalClient)
    monkeypatch.setattr(llms, "llm_factory", lambda *args, **kwargs: object())
    for name in ("ContextPrecision", "ContextRecall", "Faithfulness"):
        monkeypatch.setattr(collections, name, lambda **kwargs: Metric("error"))
    monkeypatch.setattr(collections, "FactualCorrectness", lambda **kwargs: Metric(0.5))
    base = {"question": "warranty?", "reference": "two years", "response": "No evidence",
            "retrieved_contexts": [], "status": "insufficient_evidence"}
    records = [{**base, "evidence_ids": []}, {**base, "evidence_ids": ["warranty"]},
               {**base, "retrieved_contexts": ["two years"], "evidence_ids": ["warranty"]}]
    output = tmp_path / "scores.jsonl"
    summary = api().run_ragas(records, output)
    assert summary["metric_status_counts"] == {
        "ok": 3, "error": 3, "not_applicable": 3, "not_scored": 3,
    }
    assert summary["metric_errors"] == 3
    saved = [json.loads(line) for line in output.read_text().splitlines()]
    assert len(saved) == 3
    assert saved[0]["metrics"]["context_recall"]["reason"] == "unanswerable_abstention"
    assert saved[1]["metrics"]["context_recall"]["reason"] == "missing_required_evidence"
    assert saved[2]["metrics"]["context_recall"]["error_type"] == "TimeoutError"
