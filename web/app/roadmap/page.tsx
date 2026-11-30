import { curriculum } from "../../lib/curriculum";
import { getLessonLab } from "../../lib/lessonLabs";
import { isPhaseAvailable } from "../../lib/siteStatus";
import { getRoadmapPhases } from "../../lib/roadmapProjection";
import { RoadmapLessonList } from "../components/RoadmapLessonList";
import { VisitMarker } from "../components/VisitMarker";

export const metadata = {
  title: "Agentic Engineering Roadmap",
  description:
    "A realistic, prerequisite-aware roadmap for software engineers moving into production agentic engineering."
};

export default function RoadmapPage() {
  const phases = getRoadmapPhases(curriculum, isPhaseAvailable("retrieval-augmented-generation"));
  return (
    <main className="inner-page">
      <VisitMarker page="roadmap" />
      <section className="page-hero roadmap-hero">
        <p className="eyebrow">About 100 hours</p>
        <h1>Agentic AI engineering roadmap.</h1>
        <p>
          A focused course of about 100 hours for software engineers preparing to build AI applications. Start with LLM
          fundamentals, then move through retrieval, tools, agentic workflows, and evaluation before completing the
          Customer Service Agent capstone.
        </p>
        <div className="page-meta">
          <span>{phases.length} phases</span>
          <span>About 100 hours</span>
          <span>1 capstone project</span>
        </div>
      </section>

      <section className="roadmap-timeline">
        {phases.map((phase, index) => (
          <article className={`timeline-item accent-${phase.accent}`} key={phase.id}>
            <div className="timeline-marker">
              <span>{phase.number}</span>
              {index < phases.length - 1 ? <i aria-hidden="true" /> : null}
            </div>
            <div className="timeline-card">
              <div className="timeline-top">
                <div>
                  <p>Phase {phase.number}</p>
                  <h2>{phase.title}</h2>
                </div>
                <strong>{phase.time}</strong>
              </div>
              <p>{phase.summary}</p>
              <RoadmapLessonList
                isPublished={isPhaseAvailable(phase.id)}
                lessons={phase.lessons.map(({ slug, time, title }) => ({
                  activityLabel: isPhaseAvailable(phase.id) ? getLessonLab(slug)?.roadmapLabel : undefined,
                  slug,
                  time,
                  title
                }))}
              />
            </div>
          </article>
        ))}
      </section>

      <p className="roadmap-time-note">
        Plan for around 12 to 13 hours each week to complete the course in two months. The estimate includes reading,
        implementation, debugging, evaluation, and capstone work.
      </p>
    </main>
  );
}
