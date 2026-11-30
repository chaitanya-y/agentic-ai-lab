# Customer Support Knowledge Assistant

One small project for the nine Phase 3 lessons. Start with searchable policy passages, then examine citations, evaluation, retrieval improvements, ingestion, access controls, and scale decisions. It answers knowledge questions. It does not look up live orders or perform customer actions.

The default commands run offline with synthetic data and no runtime dependencies. Real model calls, PostgreSQL, Ragas, and neural reranking are separate options. You do not need all of them to start the coding exercises.

## Setup

If you already have the repository, use an up to date checkout of the main branch. Otherwise clone [Agentic AI Lab](https://github.com/chaitanya-y/agentic-ai-lab) and enter it.

```sh
git clone https://github.com/chaitanya-y/agentic-ai-lab.git
cd agentic-ai-lab
```

From the repository root, enter the lab. Run every command in this README from this folder unless stated otherwise.

```sh
cd labs/03-retrieval-augmented-generation/customer-support-rag
uv sync
```

Python 3.12 is recommended and selected by `.python-version`. The project supports Python 3.11 or newer. If Python and uv are already installed, you do not need to reinstall them. Otherwise use the [uv installation instructions for Windows or macOS](https://docs.astral.sh/uv/getting-started/installation/). uv can obtain the recommended Python interpreter when required.

## Start without a model

Run a question that the source collection can answer.

```sh
uv run support-rag ask "What is the warranty period?"
```

Expect a passage about a two year limited warranty and the citation `warranty:1:0`. The output says `offline-excerpts`. This route returns retrieved source text, not an LLM generated answer. Citation validation checks the IDs, not whether every claim is true.

Compare it with an unsupported topic.

```sh
uv run support-rag ask "Pension contributions"
```

This should return `insufficient_evidence`. Keyword overlap is only a baseline and does not solve every unanswerable question. Inspect failures rather than assuming that a nonempty search result is sufficient evidence.

## Coding exercises

Edit only the selected function in `practice/starter.py`. The sample inputs and checks are in `check()` in `practice/checks.py`. Each exercise runs independently.

| Lesson | Function to implement | Concept |
| --- | --- | --- |
| 01 | `has_evidence` | Evidence availability |
| 02 | `chunk_document` | Metadata preserving chunking |
| 03 | `cosine_similarity` | Vector similarity |
| 04 | `citation_ids` | Citation references |
| 05 | `evidence_recall` | Evidence recall |
| 06 | `reciprocal_rank_fusion` | Rank fusion |
| 07 | `should_apply` | Source version ordering |
| 08 | `can_access` | Document authorization |
| 09 | `vector_bytes` | Vector storage budget |

For example, after implementing exercise 2, run it from this lab folder.

```sh
uv run python practice/starter.py --exercise 2
```

Before implementation, a short unfinished exercise message is expected. After implementation, the output should include `passed: true` and two chunks that retain their source metadata. Replace `2` with the exercise you are working on. Other unfinished functions are not called.

Compare the supplied answer after attempting the exercise.

```sh
uv run python practice/answers.py --exercise 2
```

This runs only the reference implementation. It does not change or check your starter. The website also includes each answer in an expandable solution.

## Tests

Run the reference tests from this lab folder. These do not contact a model service.

```sh
uv run pytest
```

The two database integration tests skip unless the test database is configured. To focus on one exercise, use its two digit number.

```sh
uv run pytest tests/test_exercises.py -k exercise_02
```

These are reference behavior tests. Use the starter command to check your own implementation.

## Local models with Ollama

Copy `.env.example` to a new file named `.env` in this folder using your editor. Do not overwrite an existing configuration. Keep the local model names in that file. `.env` is ignored by Git and is loaded only when a command includes `--env-file .env`.

Install [Ollama](https://ollama.com/) if needed and start its application. Download the generation model for lesson 4 and the separate embedding model for lessons 3 and 6. Model downloads require disk space and local inference requires suitable memory.

```sh
ollama pull qwen3:14b
ollama pull embeddinggemma
```

First generate an answer while keeping keyword retrieval unchanged.

```sh
uv run --env-file .env --extra models support-rag ask "What is the warranty period?" --generation ollama
```

Then try semantic retrieval with local embeddings. This small in-memory demonstration recomputes document embeddings on each invocation so the data flow is easy to inspect. It is not an efficient production indexing strategy. The PostgreSQL option below stores vectors persistently.

```sh
uv run --env-file .env --extra models support-rag ask "What is the E17 charging error?" --retrieval dense --embeddings ollama
```

Add `--generation ollama` to generate an answer from the selected passages. Without it, the output remains source excerpts. Qwen thinking is disabled for this introductory example so its bounded output budget is used for the answer. Do not use the generation model as the embedding model. See [Ollama embeddings](https://docs.ollama.com/capabilities/embeddings).

## OpenAI alternative

You can complete the model walkthroughs with OpenAI instead of a local model. In `.env`, set your API key, set `ALLOW_PAID_API_CALLS=true`, and change the model values to an available hosted model. The example uses [gpt-4.1-mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini) for generation and [text-embedding-3-small](https://developers.openai.com/api/docs/models/text-embedding-3-small) for embeddings. They are examples, not a requirement to use the same models forever.

```dotenv
ALLOW_PAID_API_CALLS=true
GENERATION_MODEL=gpt-4.1-mini
EMBEDDING_MODEL=text-embedding-3-small
```

The following command uses keyword retrieval and one hosted generation request. It can incur charges.

```sh
uv run --env-file .env --extra models support-rag ask "What is the warranty period?" --generation openai
```

Use `--embeddings openai --retrieval dense` for hosted semantic retrieval. Changing providers requires matching model settings in `.env`. Generation, embedding, and evaluation model names are separate settings. The application never silently switches to a different provider after an error.

## Persistent vectors with PostgreSQL

This optional walkthrough needs Docker running. The Compose service binds only to `127.0.0.1:55432`, uses the dedicated `support_rag_lab` database, and keeps its data in a named volume. Its example password is for local development only.

```sh
docker compose up -d --wait
uv run --extra postgres support-rag pgvector-demo
```

Expect fixture mode, three dimensions, persistent rows, and exact and approximate result IDs. The tiny corpus should give ANN recall of 1.0. This checks the adapter, not semantic quality or production performance. Fixture mode deliberately ignores the question wording.

After configuring Ollama embeddings above, run the real document route.

```sh
uv run --env-file .env --extra postgres --extra models support-rag pgvector-demo --embeddings ollama --query "What is the warranty period?"
```

The command embeds the permitted sample passages and query, writes them to a model specific collection, and compares exact and HNSW search. Repeated demo runs refresh those stored passages. A model or dimension mismatch within a collection is rejected. This is a storage walkthrough separate from the `ask` command, not a hidden change to its retrieval backend.

To run the real database tests, set `SUPPORT_RAG_TEST_DSN` in your lab `.env` to the following local value, then run the test file. Each test creates and removes only its own temporary schema.

```dotenv
SUPPORT_RAG_TEST_DSN=postgresql://support_rag:local-lab-only@localhost:55432/support_rag_lab
```

```sh
uv run --env-file .env --extra postgres pytest tests/test_postgres.py
```

When finished, stop only this lab service. Its data remains available for the next run.

```sh
docker compose stop
```

## Evaluation with Ragas

Start with the offline development set and save the individual cases.

```sh
uv run support-rag evaluate --split dev --output output/baseline.jsonl
```

Open `output/baseline.jsonl` in your editor. Compare expected evidence IDs, retrieved sources, and the completion outcome. The summary reports source ID recall and unanswerable abstentions. A perfect source ID score is not proof of good answers. The 40 author curated cases are split into 30 development and 10 held out cases. Human calibration of the reference answers is still required before treating the scores as a release gate.

For the optional [Ragas](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/) run, first complete the OpenAI setup. Set `EVALUATION_MODEL` to the chosen OpenAI judge in `.env`. Start with two cases because generation and evaluation both incur cost.

```sh
uv run --env-file .env --extra eval --extra models support-rag evaluate --split dev --ragas --generation openai --limit 2 --output output/ragas.jsonl
```

The runner measures context precision, context recall, faithfulness, and reference based factual correctness. It records metric errors separately from low scores and appends each evaluated case to the JSONL file. Missing judge configuration is checked before generation starts. Provider or generation failures stop the run explicitly. Inspect a case yourself before trusting its judge score. Repeated runs append records, so use a different output filename when you want a separate comparison.

Factual Correctness uses Ragas's default claim decomposition and F1 mode. It compares answer claims with the reference, not with the source documents. An answer can be faithful to a policy but score poorly when the reference omits valid policy details. Conversely, an unnecessarily broad reference can penalize a concise answer that correctly addresses the question. The first two development references are versioned examples of this calibration. One describes only the requested warranty duration. The other includes coverage and claim conditions from the source policy.

When investigating a disagreement, keep the generated answer fixed, inspect the judge's claim decisions, and check the reference against the source. Change a reference only when the task or source justifies it, record its version, and check a deliberately incorrect answer as well. Do not replace references with model outputs or adjust held out cases to improve a score. F1 remains a reference agreement measure, not a standalone release decision. Human review should distinguish required facts from optional useful details, supported additions, contradictions, and irrelevant information. The small development check does not calibrate the full dataset.

Ragas cannot calculate the three context based metrics from an empty retrieval result. For an unanswerable case where the application abstains, the runner records these metrics as `not_applicable`. A missing required source or an answer given without evidence is recorded as `not_scored` with a reason, not as a successful abstention. The deterministic `source_id_recall` still reports missing required evidence as zero. Reference based factual correctness can still run without retrieved context. Check `metric_status_counts` and the individual records so that skipped metrics and real judge errors do not disappear into an average.

The lab pins Ragas 0.4.3 and its compatible LangChain community dependency. The offline commands do not import Ragas or report simulated Ragas scores. After selecting a configuration using development cases, use `--split heldout` for a final comparison without tuning on those cases.

## Hybrid search and reranking

With local embeddings configured, compare dense retrieval above with hybrid retrieval on the same question.

```sh
uv run --env-file .env --extra models support-rag ask "What is the E17 charging error?" --retrieval hybrid --embeddings ollama
```

For optional neural reranking, the first invocation downloads a cross encoder and installs its machine learning dependencies. This is the heaviest optional setup and is not needed for the rank fusion exercise.

```sh
uv run --env-file .env --extra models --extra rerank support-rag ask "What is the E17 charging error?" --retrieval hybrid --embeddings ollama --rerank cross-encoder
```

`--rerank lexical` is only a word coverage demonstration. Likewise, `--embeddings offline` uses hashed word counts as deterministic vector fixtures, not learned semantic embeddings. Do not use either as a substitute for a semantic quality evaluation.

## Ingestion, access, and scale

Run the ingestion demonstration to inspect durable jobs, replay, stale updates, deletion, and restart persistence.

```sh
uv run support-rag ingest-demo
```

Expect the duplicate to be rejected and the replay, stale update, deletion, and restart checks to succeed. The SQLite store is in `output/ingestion.sqlite`. This is a single worker lifecycle demonstration, separate from the static corpus loaded by `ask`. It does not run a distributed queue or update the PostgreSQL demo automatically.

For optional PDF extraction, inspect `load_pdf()` in `src/support_rag/documents.py`. Run `uv run --extra pdf pytest tests/test_providers.py` to check its empty extraction boundary. Image only PDFs require an OCR step outside this lab. Do not silently index an empty extraction.

Compare simulated access scopes using the same query.

```sh
uv run support-rag ask "What is the warranty period?" --tenant acme --roles support
uv run support-rag ask "What is the warranty period?" --tenant beta --roles support
uv run support-rag ask "What is the warranty period?" --tenant acme --roles visitor
```

The last request should have no authorized evidence. The CLI flags simulate trusted identity for learning, not authentication. A real API must obtain tenant and roles from its authenticated request context. Filtering occurs before text is sent to an embedding provider, reranker, or generation model.

Finally, inspect capacity arithmetic and a tiny partitioned search example.

```sh
uv run support-rag scale --vectors 1000000000 --dimensions 768 --shards 16 --replicas 2
```

This allocates no billion vector index. Expect 3.072 decimal TB of raw vector values and 6.144 TB for two copies, excluding indexes and other overhead. The separate three shard toy search shows what happens when required partitions are omitted. It is not a throughput benchmark.

## Files to inspect

`cli.py` connects the demonstrations. The modules in `src/support_rag` are ordinary functions grouped by concept. Start with `documents.py`, `retrieval.py`, and `generation.py`. Then inspect `evaluation.py`, `ingestion.py`, and `scale.py`. `providers.py`, `postgres.py`, and `ragas_eval.py` are the optional integration boundaries.

The corpus contains only synthetic policies and manuals. Do not put customer secrets in this teaching project. Production use additionally requires secure identity, durable data connectors, operational monitoring, and application specific quality and access reviews.
