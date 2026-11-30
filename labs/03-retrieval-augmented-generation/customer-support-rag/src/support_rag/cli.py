"""Command-line walkthroughs. No model client is created by default."""

import argparse
import json
import math
import os
from pathlib import Path
import sys
from time import perf_counter

from support_rag.documents import DATA, load_chunks
from support_rag.evaluation import evidence_recall
from support_rag.generation import answer_question
from support_rag.retrieval import rerank, retrieve
from support_rag.scale import shard_demo, vector_bytes


def ask(question, args, *, tenant=None, roles=None):
    started = perf_counter()
    embed = generate = None
    if args.embeddings != "offline":
        from support_rag.providers import embed_texts
        embed = lambda texts: embed_texts(texts, args.embeddings)
    if args.generation != "offline":
        from support_rag.providers import generate_text
        generate = lambda prompt: generate_text(prompt, args.generation)
    hits = retrieve(question, load_chunks(), tenant=args.tenant if tenant is None else tenant,
                    roles=set(args.roles.split(",")) if roles is None else roles, mode=args.retrieval,
                    top_k=10 if args.rerank != "none" else 3, embed=embed)
    retrieved = perf_counter()
    if args.rerank == "lexical":
        hits = rerank(question, hits)[:3]
    elif args.rerank == "cross-encoder":
        from support_rag.providers import cross_encoder_rerank
        hits = cross_encoder_rerank(question, hits)[:3]
    reranked = perf_counter()
    result = answer_question(question, hits, generate)
    finished = perf_counter()
    return {**result, "retrieval": args.retrieval, "embeddings": args.embeddings,
            "generation": args.generation,
            "configured_models": {
                "generation": os.getenv("GENERATION_MODEL") if args.generation != "offline" else None,
                "embeddings": os.getenv("EMBEDDING_MODEL") if args.embeddings != "offline" else None},
            "latency_ms": {"retrieval": round((retrieved - started) * 1000, 2),
                           "reranking": round((reranked - retrieved) * 1000, 2),
                           "generation": round((finished - reranked) * 1000, 2),
                           "total": round((finished - started) * 1000, 2)},
            "reranker": args.rerank, "source_ids": [c["document_id"] for c in hits],
            "retrieved_contexts": [c["text"] for c in hits],
            "note": "Offline generation returns source excerpts, not an LLM answer. Offline dense uses hashed lexical fixtures, not semantic embeddings."}


def evaluate(args):
    if args.ragas:
        from support_rag.ragas_eval import validate_ragas_config
        validate_ragas_config()
    cases = [case for case in json.loads((DATA / "evaluation_cases.json").read_text()) if case["split"] == args.split]
    if args.limit:
        cases = cases[:args.limit]
    records = []
    for case in cases:
        result = ask(case["question"], args, tenant=case["tenant"], roles=set(case["roles"]))
        records.append({**case, **result, "response": result["answer"],
                        "source_id_recall": evidence_recall(case["evidence_ids"], result["source_ids"])})
    if args.ragas:
        from support_rag.ragas_eval import run_ragas
        return run_ragas(records, args.output)
    if args.output:
        path = Path(args.output)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("".join(json.dumps(record) + "\n" for record in records))
    applicable = [r["source_id_recall"] for r in records if r["source_id_recall"] is not None]
    negatives = [r for r in records if not r["evidence_ids"]]
    return {"split": args.split, "cases": len(records), "metric": "source_id_recall",
            "mean_source_id_recall": sum(applicable) / len(applicable) if applicable else None,
            "unanswerable_cases": len(negatives),
            "unanswerable_abstentions": sum(r["status"] == "insufficient_evidence" for r in negatives),
            "human_review": "References are author-curated; human calibration is pending.",
            "records": args.output, "note": "Source-ID overlap is not Ragas ContextRecall or answer correctness."}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("ask", "evaluate"):
        command = commands.add_parser(name)
        command.add_argument("--tenant", default="acme")
        command.add_argument("--roles", default="support")
        command.add_argument("--retrieval", choices=["keyword", "dense", "hybrid"], default="keyword")
        command.add_argument("--embeddings", choices=["offline", "openai", "ollama"], default="offline")
        command.add_argument("--generation", choices=["offline", "openai", "ollama"], default="offline")
        command.add_argument("--rerank", choices=["none", "lexical", "cross-encoder"], default="none")
        if name == "ask":
            command.add_argument("question")
        else:
            command.add_argument("--split", choices=["dev", "heldout"], default="dev")
            command.add_argument("--limit", type=int)
            command.add_argument("--ragas", action="store_true")
            command.add_argument("--output")
    commands.add_parser("chunks")
    ingest = commands.add_parser("ingest-demo")
    ingest.add_argument("--db", default="output/ingestion.sqlite")
    scale = commands.add_parser("scale")
    scale.add_argument("--vectors", type=int, default=1_000_000_000)
    scale.add_argument("--dimensions", type=int, default=768)
    scale.add_argument("--shards", type=int, default=16)
    scale.add_argument("--replicas", type=int, default=2)
    postgres = commands.add_parser("pgvector-demo")
    postgres.add_argument("--embeddings", choices=["offline", "openai", "ollama"], default="offline")
    postgres.add_argument("--query", default="What is the warranty period?")
    args = parser.parse_args()
    try:
        if args.command == "ask":
            result = ask(args.question, args)
        elif args.command == "chunks":
            result = load_chunks()
        elif args.command == "evaluate":
            if args.limit is not None and not 1 <= args.limit <= 40:
                raise ValueError("--limit must be between 1 and 40")
            if args.ragas and (not args.limit or args.limit > 10 or not args.output):
                raise ValueError("Ragas requires --limit 1..10 and --output to bound and save the run")
            result = evaluate(args)
        elif args.command == "ingest-demo":
            from support_rag.ingestion import ingestion_demo
            result = ingestion_demo(args.db)
        elif args.command == "pgvector-demo":
            from support_rag.postgres import pgvector_demo
            result = pgvector_demo(args.embeddings, args.query)
        else:
            if args.shards < 1 or args.replicas < 1:
                raise ValueError("shards and replicas must be positive")
            raw = vector_bytes(args.vectors, args.dimensions)
            result = {**shard_demo(), "raw_vector_bytes": raw, "replicated_vector_bytes": raw * args.replicas,
                      "raw_bytes_per_shard": math.ceil(args.vectors / args.shards) * args.dimensions * 4,
                      "excludes": "index graph, row overhead, metadata, working space, backups"}
    except (ValueError, RuntimeError, ImportError, OSError) as error:
        print(f"Error: {error}", file=sys.stderr)
        raise SystemExit(1)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
