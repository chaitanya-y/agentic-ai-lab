import type { LessonCodeExample } from "../lessonCodeExamples";

const labFolder = "labs/03-retrieval-augmented-generation/customer-support-rag";
const slugs = [
  "what-is-retrieval-augmented-generation", "document-ingestion-and-chunking",
  "embeddings-and-vector-databases", "answer-generation-and-citations",
  "rag-evaluation-and-grounded-answers", "hybrid-search-and-reranking",
  "ingestion-pipelines-and-index-management", "enterprise-rag-and-access-control",
  "large-scale-retrieval-architecture"
];

export const phase3CodeExamples: Record<string, Record<string, LessonCodeExample[]>> =
  Object.fromEntries(slugs.map((slug, index) => {
    const number = index + 1;
    return [slug, {
      "rag-practice": [
        {
          title: "Clone only if you do not already have the project",
          file: "Terminal", intent: "practice", afterParagraph: 0,
          code: "git clone https://github.com/chaitanya-y/agentic-ai-lab.git\ncd agentic-ai-lab"
        },
        {
          title: "Set up the Phase 3 project",
          file: "Terminal at the repository root", intent: "practice", afterParagraph: 1,
          code: `cd ${labFolder}\nuv sync`
        }
      ],
      [`rag-exercise-${number}`]: [
        {
          title: `Run your exercise ${number}`,
          file: "Terminal in customer-support-rag", intent: "practice", afterParagraph: 2,
          code: `uv run python practice/starter.py --exercise ${number}`
        },
        {
          title: "Compare the worked answer",
          file: "Terminal in customer-support-rag", intent: "practice", afterResult: true,
          description: "This runs the reference answer for this exercise only. It leaves your starter unchanged. Compare its output after you have attempted the exercise.",
          code: `uv run python practice/answers.py --exercise ${number}`
        },
        {
          title: "Run the focused reference tests",
          file: "Terminal in customer-support-rag", intent: "practice", afterResult: true,
          description: "These tests check the supplied reference behavior for this concept. Passing them does not mean your starter is complete. Use the starter command above to check your own function.",
          code: `uv run pytest tests/test_exercises.py -k exercise_${String(number).padStart(2, "0")}`
        }
      ]
    }];
  }));

const walkthroughCommands = [
  [
    [0, 'uv run support-rag ask "What is the warranty period?"'],
    [1, 'uv run support-rag ask "Pension contributions"']
  ],
  [[0, "uv run support-rag chunks"]],
  [
    [0, "uv sync --extra postgres\ndocker compose up -d --wait"],
    [1, "uv run --extra postgres support-rag pgvector-demo"],
    [2, 'uv run --env-file .env --extra postgres --extra models support-rag pgvector-demo --embeddings ollama --query "What is the warranty period?"']
  ],
  [
    [1, 'ollama pull qwen3:14b\nuv run --env-file .env --extra models support-rag ask "What is the warranty period?" --generation ollama'],
    [2, 'uv run --env-file .env --extra models support-rag ask "What is the warranty period?" --generation openai']
  ],
  [
    [0, "uv run support-rag evaluate --split dev --output output/baseline.jsonl"],
    [2, "uv run --env-file .env --extra eval --extra models support-rag evaluate --split dev --ragas --generation openai --limit 2 --output output/ragas.jsonl"]
  ],
  [
    [0, 'uv run support-rag ask "What is the E17 charging error?" --retrieval keyword'],
    [1, 'uv run --env-file .env --extra models support-rag ask "What is the E17 charging error?" --retrieval dense --embeddings ollama\nuv run --env-file .env --extra models support-rag ask "What is the E17 charging error?" --retrieval hybrid --embeddings ollama'],
    [2, 'uv run --env-file .env --extra models --extra rerank support-rag ask "What is the E17 charging error?" --retrieval hybrid --embeddings ollama --rerank cross-encoder']
  ],
  [[0, "uv run support-rag ingest-demo"]],
  [
    [0, 'uv run support-rag ask "What is the warranty period?" --tenant acme --roles support\nuv run support-rag ask "What is the warranty period?" --tenant beta --roles support'],
    [1, 'uv run support-rag ask "What is the warranty period?" --tenant acme --roles visitor']
  ],
  [[0, "uv run support-rag scale --vectors 1000000000 --dimensions 768 --shards 16 --replicas 2"]]
] satisfies [number, string][][];

for (const [index, commands] of walkthroughCommands.entries()) {
  phase3CodeExamples[slugs[index]]["rag-walkthrough"] = commands.map(([afterParagraph, code], commandIndex) => ({
    title: `Run step ${commandIndex + 1}`,
    file: "Terminal in customer-support-rag",
    intent: "practice", afterParagraph, code
  }));
}
