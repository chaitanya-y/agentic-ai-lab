import json
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace

import pytest

ROOT = Path(__file__).resolve().parents[1]


def cli(*args):
    return subprocess.run([sys.executable, "-m", "support_rag.cli", *args], cwd=ROOT,
                          capture_output=True, text=True, timeout=20)


def test_ask_offline_cites_warranty():
    result = cli("ask", "What is the warranty period?")
    assert result.returncode == 0, result.stderr
    record = json.loads(result.stdout)
    assert "two-year" in record["answer"]
    assert "warranty:1:0" in record["citations"]
    assert record["retrieval"] == "keyword"
    assert record["generation"] == "offline"
    assert record["configured_models"] == {"generation": None, "embeddings": None}
    assert set(record["latency_ms"]) == {"retrieval", "reranking", "generation", "total"}
    assert all(value >= 0 for value in record["latency_ms"].values())


def test_ask_denied_tenant_does_not_print_private_source():
    result = cli("ask", "exception refund manager approval", "--tenant", "acme", "--roles", "support")
    assert result.returncode == 0, result.stderr
    assert "exception-credit" not in result.stdout


@pytest.mark.parametrize("scope", [{"tenant": ""}, {"roles": set()}])
def test_explicit_empty_identity_scope_never_uses_defaults(scope):
    from support_rag.cli import ask
    args = SimpleNamespace(tenant="acme", roles="support", embeddings="offline",
                           generation="offline", retrieval="keyword", rerank="none")
    result = ask("What is the warranty period?", args, **scope)
    assert result["status"] == "insufficient_evidence"
    assert result["citations"] == []


def test_offline_evaluate_uses_curated_split_not_fake_ragas_scores():
    result = cli("evaluate", "--split", "dev")
    assert result.returncode == 0, result.stderr
    report = json.loads(result.stdout)
    assert report["cases"] == 30
    assert report["metric"] == "source_id_recall"
    assert "faithfulness" not in report


def test_scale_reports_payload_and_replication_separately():
    result = cli("scale", "--vectors", "1000000000", "--dimensions", "768", "--replicas", "2")
    assert result.returncode == 0, result.stderr
    report = json.loads(result.stdout)
    assert report["raw_vector_bytes"] == 3_072_000_000_000
    assert report["replicated_vector_bytes"] == 6_144_000_000_000
    assert report["simulation"] is True


@pytest.mark.parametrize("number", range(1, 10))
def test_exercise_answer_cli_only_runs_selected(number):
    result = subprocess.run([sys.executable, "practice/answers.py", "--exercise", str(number)],
                            cwd=ROOT, capture_output=True, text=True, timeout=10)
    assert result.returncode == 0, result.stderr
    record = json.loads(result.stdout)
    assert record["exercise"] == number
    assert record["passed"] is True


@pytest.mark.parametrize("number", range(1, 10))
def test_exercise_runner_reports_selected_todo(number, monkeypatch, capsys):
    from practice.checks import NAMES, main

    def unfinished(*args, **kwargs):
        raise NotImplementedError("Complete this function")

    # Test the runner without assuming the learner's editable file stays unfinished.
    monkeypatch.setattr(sys, "argv", ["starter.py", "--exercise", str(number)])
    with pytest.raises(SystemExit) as error:
        main({NAMES[number - 1]: unfinished})
    assert error.value.code == 1
    output = capsys.readouterr()
    assert f"Exercise {number}" in output.err
    assert "Traceback" not in output.err


def test_completed_exercise_does_not_run_other_unfinished_functions(monkeypatch, capsys):
    from practice.checks import NAMES, main

    def unfinished(*args, **kwargs):
        pytest.fail("An unrelated unfinished exercise was called")

    functions = {name: unfinished for name in NAMES}
    functions["has_evidence"] = bool
    monkeypatch.setattr(sys, "argv", ["starter.py", "--exercise", "1"])
    main(functions)
    assert json.loads(capsys.readouterr().out)["passed"] is True
