from argparse import Namespace

import pytest

from support_rag import cli


def test_missing_judge_configuration_stops_before_generation(monkeypatch, tmp_path):
    monkeypatch.setenv("ALLOW_PAID_API_CALLS", "true")
    monkeypatch.setenv("OPENAI_API_KEY", "test-not-a-real-key")
    monkeypatch.delenv("EVALUATION_MODEL", raising=False)

    def unexpected_call(*args, **kwargs):
        pytest.fail("Generation must not run before evaluator configuration is valid")

    monkeypatch.setattr(cli, "ask", unexpected_call)
    args = Namespace(split="dev", limit=2, ragas=True, output=str(tmp_path / "results.jsonl"))
    with pytest.raises(ValueError, match="EVALUATION_MODEL"):
        cli.evaluate(args)
