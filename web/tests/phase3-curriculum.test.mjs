import assert from "node:assert/strict";
import test from "node:test";
import { phase3Curriculum } from "../lib/phases/phase3.ts";
import { getRoadmapPhases } from "../lib/roadmapProjection.ts";
import { isPhasePublished } from "../lib/siteStatus.ts";
import { phase3CodeExamples } from "../lib/phases/phase3CodeExamples.ts";

test("the released RAG roadmap exposes all nine lessons", () => {
  const publicPhase = getRoadmapPhases([phase3Curriculum], isPhasePublished(phase3Curriculum.id))[0];
  assert.equal(publicPhase, phase3Curriculum);
  assert.equal(publicPhase.lessons.length, 9);
});

test("RAG commands attach to visible instructions and all exercises have isolated selectors", () => {
  for (const [index, lesson] of phase3Curriculum.lessons.entries()) {
    const sections = new Map(lesson.sections.map((section) => [section.id, section]));
    for (const section of lesson.sections) {
      for (const exercise of section.exercises ?? []) sections.set(exercise.id, exercise);
    }
    for (const [id, examples] of Object.entries(phase3CodeExamples[lesson.slug])) {
      const target = sections.get(id);
      assert.ok(target, `${lesson.slug} has orphaned commands at ${id}`);
      for (const example of examples) {
        if (example.afterParagraph !== undefined) {
          assert.ok(example.afterParagraph >= 0 && example.afterParagraph < target.content.length);
        }
        assert.ok(example.file);
        assert.equal(example.intent, "practice");
      }
    }
    const commands = phase3CodeExamples[lesson.slug][`rag-exercise-${index + 1}`];
    assert.equal(commands[0].code, `uv run python practice/starter.py --exercise ${index + 1}`);
    assert.equal(commands[1].code, `uv run python practice/answers.py --exercise ${index + 1}`);
  }
});

test("the RAG lesson sequence contains all nine agreed stages and their time estimates", () => {
  assert.deepEqual(phase3Curriculum.lessons.map((lesson) => lesson.title), [
    "RAG Fundamentals", "Document Processing and Chunking", "Embeddings and Vector Search",
    "Answer Generation and Citations", "RAG Evaluation with Ragas", "Hybrid Search and Reranking",
    "Ingestion Pipelines and Index Management", "Enterprise RAG and Access Control",
    "Large Scale Retrieval Architecture"
  ]);
  assert.equal(phase3Curriculum.lessons.reduce((sum, lesson) => sum + Number.parseFloat(lesson.time), 0), 25);
  assert.equal(phase3Curriculum.hours, 25);
});

test("every RAG lesson exposes a single practice section with actionable nested exercises", () => {
  const slugs = new Set();
  for (const lesson of phase3Curriculum.lessons) {
    assert.ok(!slugs.has(lesson.slug));
    slugs.add(lesson.slug);
    const sections = lesson.sections;
    assert.ok(sections.length > 0);
    assert.equal(new Set(sections.map((section) => section.id)).size, sections.length);
    const practice = sections.filter((section) => section.title === "Hands On Practice");
    assert.equal(practice.length, 1, lesson.slug);
    assert.ok(practice[0].exercises.length >= 1);
    assert.ok(!sections.some((section) => section.title.startsWith("Exercise ")));
    for (const exercise of practice[0].exercises) {
      assert.ok(exercise.files.length > 0);
      assert.ok(exercise.content.length > 0);
      assert.ok(exercise.expectedResult.length > 0);
      if (exercise.id.startsWith("rag-exercise-")) {
        assert.ok(exercise.solution);
        assert.match(exercise.solution.code, /def \w+\(/, "worked answers include the function learners implement");
      }
    }
  }
});
