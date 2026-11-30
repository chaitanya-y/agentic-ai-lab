"""Pinned Ragas collections metrics. Errors are records, never invented scores."""

import asyncio
from datetime import datetime, timezone
from importlib import import_module
import json
import math
import os
from pathlib import Path

from support_rag.providers import model_name, require_paid_opt_in


def validate_ragas_config():
    """Reject missing judge setup before any generation requests can incur cost."""
    require_paid_opt_in()
    judge_model = model_name("EVALUATION_MODEL")
    os.environ.setdefault("RAGAS_DO_NOT_TRACK", "true")
    import_module("ragas.llms")
    import_module("ragas.metrics.collections")
    return judge_model


async def score_record(record, metrics):
    inputs = {"user_input": record["question"], "reference": record["reference"],
              "response": record["response"], "retrieved_contexts": record["retrieved_contexts"]}
    fields = {"context_precision": ("user_input", "reference", "retrieved_contexts"),
              "context_recall": ("user_input", "reference", "retrieved_contexts"),
              "faithfulness": ("user_input", "response", "retrieved_contexts"),
              "factual_correctness": ("response", "reference")}
    scores = {}
    for name, metric in metrics.items():
        if inputs["retrieved_contexts"] == [] and "retrieved_contexts" in fields[name]:
            # Ragas rejects empty context. Keep retrieval failures visible without
            # inventing judge scores or mistaking an expected abstention for an error.
            status, reason = "not_scored", "empty_retrieved_contexts"
            if record.get("status") == "answered":
                reason = "answer_without_evidence"
            elif record.get("evidence_ids"):
                reason = "missing_required_evidence"
            elif record.get("evidence_ids") == [] and record.get("status") == "insufficient_evidence":
                status, reason = "not_applicable", "unanswerable_abstention"
            scores[name] = {"status": status, "value": None, "reason": reason}
            continue
        try:
            result = await asyncio.wait_for(metric.ascore(**{key: inputs[key] for key in fields[name]}), timeout=90)
            value = float(result.value)
            if not math.isfinite(value) or not 0 <= value <= 1:
                raise ValueError("Metric produced a nonfinite or out-of-range score")
            scores[name] = {"status": "ok", "value": value}
        except Exception as error:
            # Do not log provider exception text: it may include request content or credentials.
            scores[name] = {"status": "error", "value": None, "error_type": type(error).__name__}
    return scores


def run_ragas(records, output):
    judge_model = validate_ragas_config()
    if not 1 <= len(records) <= 10 or not output:
        raise ValueError("Ragas requires 1..10 records and an output path")
    from openai import AsyncOpenAI
    from ragas.llms import llm_factory
    from ragas.metrics.collections import ContextPrecision, ContextRecall, Faithfulness, FactualCorrectness

    async def run():
        async with AsyncOpenAI(timeout=30, max_retries=0) as client:
            judge = llm_factory(judge_model, client=client, max_tokens=1200, max_retries=1)
            metrics = {"context_precision": ContextPrecision(llm=judge),
                       "context_recall": ContextRecall(llm=judge), "faithfulness": Faithfulness(llm=judge),
                       "factual_correctness": FactualCorrectness(llm=judge, mode="f1")}
            path = Path(output)
            path.parent.mkdir(parents=True, exist_ok=True)
            status_counts = {"ok": 0, "error": 0, "not_applicable": 0, "not_scored": 0}
            # Append each case immediately so a later failed call does not discard earlier work.
            with path.open("a") as handle:
                for record in records:
                    scores = await score_record(record, metrics)
                    for metric in scores.values():
                        status_counts[metric["status"]] += 1
                    handle.write(json.dumps({**record, "ragas_version": "0.4.3", "evaluation_model": judge_model,
                                             "evaluated_at": datetime.now(timezone.utc).isoformat(), "metrics": scores}) + "\n")
                    handle.flush()
            return {"cases": len(records), "metric_errors": status_counts["error"],
                    "metric_status_counts": status_counts, "output": str(path),
                    "evaluation_model": judge_model,
                    "note": "Inspect errors, unscored cases, and abstentions separately from low scores; calibrate the judge with human review."}
    return asyncio.run(run())
