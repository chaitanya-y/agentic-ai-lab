"""Deterministic source-ID checks, distinct from LLM-judged Ragas metrics."""


def evidence_recall(required, retrieved):
    """Empty gold evidence is not applicable, not a perfect retrieval score."""
    required = set(required)
    return len(required & set(retrieved)) / len(required) if required else None
