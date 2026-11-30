import type { CurriculumPhase } from "./curriculum";

// Preserve the existing public outline until Phase 3 is released.
const publicRagOutline: CurriculumPhase = {
  id: "retrieval-augmented-generation", number: "03",
  title: "Retrieval-Augmented Generation (RAG)", shortTitle: "RAG",
  time: "13 hours", hours: 13, accent: "coral",
  summary: "Retrieve relevant, current information before an LLM writes an answer.",
  prerequisite: "LLM Fundamentals and practical familiarity with files, APIs, and data structures.",
  outcome: "You can design, inspect, and evaluate a RAG feature that uses the right evidence for a response.",
  lessons: [
    ["what-is-retrieval-augmented-generation", "What Is Retrieval-Augmented Generation?", "1 hour", "Understand the RAG pattern, its two stages, and when it is the right source of information for an AI feature."],
    ["document-ingestion-and-chunking", "Document Ingestion and Chunking", "3 hours", "Prepare source documents as searchable records that retain the structure and metadata needed for safe retrieval."],
    ["embeddings-and-vector-databases", "Embeddings and Vector Databases", "3 hours", "Learn how semantic search represents meaning and why similarity is only one part of evidence selection."],
    ["hybrid-search-and-reranking", "Hybrid Search and Reranking", "3 hours", "Improve retrieval by combining exact-term search, semantic search, filtering, and a second-stage ranking step."],
    ["rag-evaluation-and-grounded-answers", "RAG Evaluation and Grounded Answers", "3 hours", "Evaluate retrieval separately from generation and define how the application behaves when the evidence is missing or unsuitable."]
  ].map(([slug, title, time, summary]) => ({ slug, title, time, summary, format: "Concept", content: [], concepts: [] }))
};

export function getRoadmapPhases(phases: CurriculumPhase[], phase3Available: boolean) {
  return phases.map((phase) => phase.id === publicRagOutline.id && !phase3Available ? publicRagOutline : phase);
}
