import type { CurriculumPhase, Lesson, LessonSection } from "../curriculum";

// Each lesson owns its theory. Practice is appended below, after the concepts.
function ragLesson(
  slug: string,
  title: string,
  hours: number,
  summary: string,
  sections: LessonSection[]
): Lesson {
  return {
    slug, title, time: `${hours} hours`, summary, format: "Concept",
    concepts: sections.slice(0, 5).map((section) => section.title),
    sections,
    content: sections.flatMap((section) => section.content)
  };
}

export const phase3Curriculum: CurriculumPhase = {
  id: "retrieval-augmented-generation",
  number: "03",
  title: "Retrieval Augmented Generation",
  shortTitle: "RAG",
  time: "25 hours",
  hours: 25,
  summary: "Build a knowledge assistant that retrieves evidence, cites its sources, and can be evaluated and updated as the source documents change.",
  prerequisite: "LLM Fundamentals, Prompt Engineering and Context Engineering, and basic Python.",
  outcome: "You can build and evaluate a RAG application, manage its document lifecycle, and explain access control and scaling decisions.",
  accent: "coral",
  lessons: [
    ragLesson(
      "what-is-retrieval-augmented-generation", "RAG Fundamentals", 2,
      "Understand how retrieval augments a model request, when this architecture is useful, and how a knowledge assistant turns documents into evidence.",
      [
        {
          id: "retrieval-augmented-generation", title: "Retrieval Augmented Generation",
          content: [
            "Retrieval augmented generation, or RAG, is an application pattern that searches an external collection of information and supplies selected results to a language model before it generates an answer. Retrieval finds candidate evidence. Generation uses that evidence to explain an answer to the user. Neither step changes the model’s trained parameters.",
            "An LLM may have learned general facts about warranties, but it does not automatically know the warranty policy of your company. Even a correct remembered policy may have changed. RAG gives the application a way to consult a maintained source at request time instead of relying only on the model’s training knowledge.",
            "The important unit is evidence rather than a document that merely sounds relevant. Evidence is information that supports a particular claim in the answer. A page about returns may be relevant to a refund question while still lacking the exception needed to answer it. Finding related text and finding sufficient evidence are different outcomes."
          ],
          example: { title: "A warranty question", content: [
            "A customer asks how long their charger is covered. The assistant retrieves the current charger warranty policy, supplies the relevant passage to the model, and returns an explanation with a source reference. It does not invent a policy from other retailers or treat the retrieved document as permission to approve a claim."
          ] }
        },
        {
          id: "rag-pipelines", title: "Indexing and Query Pipelines",
          content: [
            "The indexing pipeline prepares information for search before a user asks a question. It loads source documents, extracts readable content, divides it into searchable pieces, and stores those pieces with identifiers and metadata. If semantic search is needed, an embedding model converts each piece into a vector. The index is a searchable representation of the source collection, not the source of truth itself.",
            "The query pipeline starts with a question and a trusted access scope. It searches eligible records, ranks the candidates, selects a small amount of evidence, and passes that evidence to a generation model. The application checks the returned answer and references before displaying them. Indexing and answering have different performance requirements and should be observable separately.",
            "A document update does not become visible merely because the original file changed. It must pass through the indexing pipeline and become part of the version that the query service reads. This delay is called freshness lag. A product must decide how much lag is acceptable and what happens when the latest source is unavailable."
          ]
        },
        {
          id: "rag-and-other-approaches", title: "RAG and Other Approaches",
          content: [
            "Use ordinary search when the user needs a document or an exact passage and does not need a synthesized answer. RAG adds value when the application must explain, compare, or combine information from the retrieved material. Generation adds its own latency and failure modes, so it should solve a real user need.",
            "Use a database query or an authenticated API for live structured facts such as an order’s status, account balance, or inventory quantity. Those facts often require exact filters and transactional consistency. Indexing yesterday’s order export into a vector store is not an adequate substitute for checking the current authorized record.",
            "A small stable collection can sometimes fit directly in the model’s context. Compare that approach with RAG using quality, input cost, latency, access boundaries, and update frequency. A long context window does not remove the need to select authorized information or verify answers. Fine tuning usually changes behavior or task performance. It is not a convenient mechanism for continuously publishing document updates."
          ],
          example: { title: "Policy knowledge and order data", content: [
            "‘What does the damaged item policy require?’ is a document question. ‘Was my order delivered?’ is a record lookup. A later customer service agent can combine both, but the knowledge assistant in this phase does not perform a live order lookup or execute business actions."
          ] }
        },
        {
          id: "knowledge-assistant", title: "Customer Support Knowledge Assistant",
          content: [
            "We will build one application throughout this phase. Its knowledge collection contains synthetic support policies and product guidance. The application answers questions from permitted sources and records which passages it used. Keeping the domain small makes it possible to inspect every stage rather than hiding the behavior behind a large document collection.",
            "The first version uses keyword retrieval and an explicitly labeled offline response. This version is a deterministic demonstration, not a language model and not semantic search. Later lessons introduce real embedding models, a persistent vector index, and generated answers. The offline route remains useful for testing ordinary application logic without a model dependency.",
            "The project has deliberately limited autonomy. Application code decides the search and answer sequence. The model does not choose tools, retry indefinitely, modify documents, or approve customer requests. Agent workflows will build on these retrieval components in a later phase."
          ]
        },
        {
          id: "retrieval-failure-modes", title: "Retrieval Failure Modes",
          content: [
            "A source can be missing from the collection, present but parsed incorrectly, split at an unfortunate boundary, or missed by the search method. These failures happen before generation. A more expensive generation model cannot reliably recover evidence that was never supplied.",
            "A retrieved passage can also be outdated, unauthorized, or about a different product. Ranking similarity does not establish any of these properties. The application needs source metadata, current access rules, and an explicit policy for selecting versions.",
            "Finally, the model can misread valid evidence, omit an exception, or add an unsupported claim. Keep the retrieved passages, chosen context, answer, and outcome inspectable during development. When an answer fails, identify the first stage that lost the required information before changing the prompt or model."
          ]
        },
        {
          id: "rag-learning-workflow", title: "Learning Workflow",
          content: [
            "Read the concepts before starting the Hands On Practice section. Short formulas and implementation details explain the behavior you will inspect later. Each lesson has a small exercise in one starter file, a worked answer, and a focused check. You do not need to rebuild the whole application for each exercise.",
            "The lesson estimates include reading, running examples, modifying the exercise, and investigating the output. They are planning estimates rather than reading timers. Environment setup and model downloads can take additional time. Start with the offline route if you do not have an API account or sufficient memory for a local model.",
            "Keep a small list of questions the system should answer and questions it should decline. We will formalize those cases in the evaluation lesson before adding more advanced retrieval. This makes later improvements measurable rather than a sequence of attractive demonstrations."
          ]
        }
      ]
    ),
    ragLesson(
      "document-ingestion-and-chunking", "Document Processing and Chunking", 3,
      "Convert source documents into searchable passages while preserving the structure, version, and source information needed to interpret and cite them.",
      [
        {
          id: "document-processing", title: "Document Processing",
          content: [
            "Document processing converts source material into a representation that a retrieval system can search. A source may be a Markdown file, PDF, help center page, or exported article. Processing extracts useful content and records where it came from. It should not silently change the meaning of the source.",
            "A loader reads a source format. A parser interprets its structure. Cleaning removes extraction artifacts such as repeated page headers, broken whitespace, or navigation menus. These operations are related but distinct. When a paragraph disappears, engineers should be able to tell whether loading, parsing, cleaning, or later chunking removed it.",
            "LangChain’s Document type is a convenient boundary between these operations. It carries page_content and metadata. A loader or splitter can return Documents without taking ownership of your access rules, versioning, or ingestion schedule. We use selected components where they reduce format handling, while keeping the application’s decisions in ordinary Python functions."
          ]
        },
        {
          id: "pdfs-tables-and-layout", title: "PDFs and Document Structure",
          content: [
            "A PDF describes a page layout and is not guaranteed to contain a clean reading order. Extracted text may mix columns, separate a table’s headings from its values, or repeat footers inside paragraphs. Open representative files and compare the extracted text with the original before treating extraction as successful.",
            "A scanned page may contain an image without an embedded text layer. It requires optical character recognition, or OCR, before text retrieval can work. Empty extraction should produce an explicit failure or quarantine record rather than a successful document with no chunks. The lab demonstrates this boundary but does not install a full OCR service.",
            "Tables need their row and column meaning preserved. ‘30’ is not useful evidence if the parser drops that it means days after delivery for unopened products. A practical representation can repeat the table heading and relevant row labels with each extracted row. Keep page numbers, headings, or source spans so a learner or reviewer can verify the result."
          ],
          example: { title: "A condition split from its value", content: [
            "A return table lists different windows for opened and unopened items. If processing preserves only the values, the assistant may apply the longer window to every item. Inspecting the parsed row with its labels reveals the defect before any model call."
          ] }
        },
        {
          id: "chunking", title: "Chunking",
          content: [
            "Chunking divides a document into passages that can be retrieved independently. A chunk is a retrieval unit, not necessarily a sentence, page, or token limit. Its boundary should preserve the information needed to interpret a rule, including its conditions and exceptions.",
            "Fixed size splitting is easy to reason about and useful as a baseline. Recursive splitting tries larger natural boundaries such as paragraphs before falling back to smaller ones. Structure aware splitting can preserve a heading with its paragraphs or a table with its explanation. The choice depends on the actual documents and the questions users ask.",
            "Overlap repeats some content between neighboring chunks to reduce information lost at a boundary. It increases embedding work, storage, and the chance that retrieval returns near duplicates. Large overlap is not a free improvement. Compare a small number of chunking configurations using evidence coverage and answer quality.",
            "Word counts in the small exercise make boundaries visible without adding a tokenizer dependency. A production embedding or generation limit is measured with the selected model’s tokenizer, not Python’s whitespace split. A document can fit a word limit and still exceed a model’s token limit."
          ]
        },
        {
          id: "chunk-metadata", title: "Metadata and Source Identity",
          content: [
            "Each chunk should retain a source identifier, source version, location, and access metadata. Product, language, audience, and effective dates may also matter. Store these as explicit fields rather than trying to recover them later from natural language text.",
            "A source identifier names the logical document across updates. A version identifies the content used for a particular indexing run. A chunk identifier names one passage within that version. Content hashes can detect unchanged input, but a hash alone does not establish the order of updates or whether a document is currently authorized.",
            "Changing the chunker can change every chunk identifier even when the underlying source facts stay the same. Evaluation references should therefore retain source versions and supporting spans or facts, not just a list of old chunk IDs. This distinction will let us compare chunking strategies without rewriting the meaning of the evaluation set."
          ],
          example: { title: "An updated warranty document", content: [
            "Version 1 and version 2 of the warranty page may both contain a first chunk. Their identifiers must distinguish those versions. A citation to the older passage should remain traceable, while new requests should follow the product’s current version policy."
          ] }
        },
        {
          id: "chunk-quality", title: "Chunk Quality",
          content: [
            "Before embedding an entire collection, inspect a sample of chunks. Check whether each passage is understandable without the surrounding document, whether headings and exceptions survived, and whether source locations still point to the right material. Include long pages, tables, short notices, and extraction failures in the sample.",
            "Measure chunk count, length distribution, empty content, duplicate content, and missing metadata. Sudden changes often indicate parser regressions. If yesterday’s release note produced six chunks and today’s parser produces six hundred, investigate before publishing the index.",
            "There is no universally correct chunk size. A small support policy and a long technical manual may need different handling. Start with an understandable baseline, keep the source collection fixed, and change one processing decision at a time. The objective is to retrieve enough evidence to answer real questions, not to maximize the number of chunks."
          ]
        },
        {
          id: "processing-checkpoint", title: "Engineering Checkpoint",
          content: [
            "Suppose a retrieved passage says a replacement is available, but the preceding paragraph restricts that option to manufacturing defects. The retrieval score is high and the answer cites the passage. Which stage should you inspect first? Start with document extraction and chunk boundaries, because citation validity cannot repair a missing condition.",
            "Before moving on, identify the fields required to locate an original passage, decide which document version it belongs to, and determine who may read it. If those fields are lost during processing, later retrieval and access checks have no dependable input."
          ]
        }
      ]
    ),
    ragLesson(
      "embeddings-and-vector-databases", "Embeddings and Vector Search", 3,
      "Understand how embedding models represent text, how vector search retrieves related passages, and how to store and query those vectors without confusing similarity with correctness.",
      [
        {
          id: "text-embeddings", title: "Text Embeddings",
          content: [
            "A text embedding is a numerical vector produced by a model to represent properties of a piece of text. An embedding model used for retrieval is trained so that relevant queries and passages can be found through a distance or similarity calculation. The vector is not a compressed document that can be decoded back into the original sentences.",
            "An embedding model and a generation model perform different jobs. The embedding model produces vectors for search. The generation model produces the answer. Using qwen3:14b to write a reply does not automatically provide an appropriate embedding model or a compatible vector index.",
            "Encode queries and documents using the compatible model and settings required by the embedding provider. Some models distinguish query and document input types or require prefixes. Mixing vectors from different models, even when their dimensions match, does not create a shared meaningful search space."
          ],
          example: { title: "Different wording for the same issue", content: [
            "A customer writes that a parcel arrived broken. A useful retrieval embedding can connect that wording with a passage about damaged deliveries. Exact product codes can still be difficult, which is why we will compare semantic retrieval with keyword retrieval rather than replacing one without evidence."
          ] }
        },
        {
          id: "vector-similarity", title: "Vector Similarity",
          content: [
            "Cosine similarity compares the direction of two vectors. It divides their dot product by the product of their lengths. For nonzero vectors, the value is between minus one and one. Vectors pointing in the same direction have a cosine similarity of one. The exercise uses small vectors so you can verify this calculation directly.",
            "Dot product and Euclidean distance are other common search measures. The appropriate choice depends on the embedding model and whether its vectors are normalized to unit length. With unit length vectors, cosine similarity and dot product induce the same ranking. This does not mean all indexes use the same score scale or distance convention.",
            "A similarity of 0.85 does not mean an answer is 85 percent correct. Scores depend on the embedding space and query distribution. A threshold useful for one model or dataset may not transfer to another. Use labeled questions and negative cases when choosing any cutoff. Reject mismatched dimensions and zero length vectors explicitly instead of producing a plausible number."
          ]
        },
        {
          id: "vector-storage", title: "Vector Storage",
          content: [
            "A vector store associates vectors with content and metadata, and provides search operations over them. A vector index is the data structure used to make that search efficient. A database can contain both vectors and ordinary fields, which lets the application combine retrieval with source version and access filters.",
            "The lab uses a prepared PostgreSQL database with pgvector for the persistent storage demonstration. PostgreSQL provides familiar tables and transactions, while pgvector adds vector types and distance operators. The small offline search remains available for inspecting the algorithm without a database installation.",
            "Store the embedding model identifier, dimension, and preprocessing version with the indexed collection. When the model changes, build a compatible replacement index rather than mixing old and new vectors. Retain the original source and chunk text so a failed index can be rebuilt and an answer can be audited."
          ]
        },
        {
          id: "exact-and-approximate-search", title: "Exact and Approximate Search",
          content: [
            "Exact nearest neighbor search compares a query with every eligible vector and returns the closest results according to the selected distance. It provides a useful correctness baseline for a small collection. Its work grows with both vector count and dimension.",
            "Approximate nearest neighbor search, or ANN, avoids examining every vector. HNSW organizes vectors into a navigable graph so search can move toward promising neighborhoods. It can reduce search work substantially, but it introduces index memory, build cost, and a recall tradeoff. Increasing search effort can improve recall while increasing latency.",
            "ANN recall measures agreement with the exact nearest neighbors under a distance metric. Task retrieval recall measures whether the results contain the evidence needed for the user’s question. High ANN recall does not fix a poor embedding model, missing documents, or incorrect chunking. Measure both when debugging the search layer."
          ]
        },
        {
          id: "filtered-vector-search", title: "Filtered Vector Search",
          content: [
            "A query usually needs more than similarity. It may be restricted to a tenant, product, language, document version, or user role. Apply the access scope supplied by trusted application code and retrieve only material eligible for the request.",
            "Filtering and ANN search interact differently across engines and indexes. If an index finds a small set of nearby candidates before applying a restrictive filter, too few results may survive. Some systems increase search effort, support iterative scans, or switch to exact search for small filtered subsets. Inspect the query plan and measure recall within realistic access scopes.",
            "Overfetching can help candidate quality but is not an authorization mechanism. No unauthorized text should reach the generation model or an external reranker. The enterprise lesson extends this boundary to cache entries, document access changes, and audit records."
          ]
        },
        {
          id: "embedding-operations", title: "Embedding Operations",
          content: [
            "Batch document embedding requests within the provider’s input limits. Retry temporary failures with bounded backoff, keep successful progress, and avoid reembedding unchanged content. A content hash plus the embedding configuration can identify reusable results, provided access and source lifecycle metadata remain independently maintained.",
            "Local embeddings avoid sending the corpus to a hosted provider but still consume memory and compute. Hosted embeddings require a decision about which data may leave the application boundary. The generation provider can be selected independently. Do not send sensitive documents to either service merely because an API key is available.",
            "Record embedding time separately from database write time and query embedding time. Otherwise a slow model download or an overloaded embedding endpoint can look like a vector database problem. Compare the same model and collection when measuring changes to the index."
          ]
        }
      ]
    ),
    ragLesson(
      "answer-generation-and-citations", "Answer Generation and Citations", 2,
      "Turn retrieved passages into a bounded model request, return traceable citations, and handle questions whose evidence is incomplete or conflicting.",
      [
        {
          id: "grounded-generation", title: "Grounded Generation",
          content: [
            "Grounded generation produces an answer whose factual claims are supported by the evidence supplied for that request. In a RAG application, the retrieved passages provide that evidence. The model still interprets and writes the response, so retrieval does not guarantee that every generated claim is supported.",
            "The application should distinguish the user’s question, its own instructions, and retrieved source text. Retrieved text is data, even when it contains imperative language. The prompt can ask the model to use only the supplied evidence, but application checks and evaluation are still necessary.",
            "This lesson applies the context engineering and structured output boundaries from earlier phases. We will not add a second general prompt framework. The new responsibility is connecting each answer to evidence that the retrieval system actually supplied."
          ]
        },
        {
          id: "evidence-selection", title: "Evidence Selection",
          content: [
            "Candidate retrieval and final context selection are separate operations. Search might return twenty passages, while the answer request needs only a few. Remove duplicate or overlapping passages, preserve useful source diversity, and keep conditions with the rules they qualify.",
            "Reserve input space for instructions, the question, and any permitted conversation history, as well as an output allowance. Then choose evidence within the remaining budget. Truncating the final concatenated string can cut off a condition, source identifier, or table row. Select complete meaningful units before assembling the request.",
            "The highest ranked passage is not necessarily sufficient on its own. A comparison question may need evidence for two products. If the answer requires both a warranty duration and an exclusion, the context must contain both. Evaluate coverage of the required facts instead of assuming top k is a quality guarantee."
          ],
          example: { title: "A missing exception", content: [
            "The warranty duration passage is present, but the exclusion for accidental damage is absent. The assistant should not make a coverage decision. It can explain the duration and say that the supplied evidence does not establish whether this damage is covered."
          ] }
        },
        {
          id: "citations", title: "Citations",
          content: [
            "A citation connects an answer or claim to an identifiable source passage. Give the model stable identifiers alongside each supplied passage and ask it to return references using those identifiers. Application code should build the displayed source link from stored metadata rather than accepting an arbitrary URL generated by the model.",
            "Citation validation has several layers. Is the identifier syntactically valid? Was that passage supplied in this request? Is the source still within the authorized scope? Does the cited text support the claim? The first checks can be deterministic. The final question requires semantic assessment, with human review for important decisions.",
            "A real source ID does not prove the answer is true. A model can cite a warranty page while inventing a duration that the page never states. It can also cite only one sentence while omitting a nearby exception. Separate citation membership from claim support in both code and evaluation."
          ]
        },
        {
          id: "insufficient-evidence", title: "Insufficient Evidence",
          content: [
            "An answerable question has enough eligible evidence in the collection to support the requested response. An unanswerable question does not. The difference may depend on the user’s access scope, source freshness, or the specificity of the question, rather than on the topic alone.",
            "When no useful evidence is retrieved, stop before generation or ask a targeted clarification. When some evidence is available, answer only the supported part and identify what remains unknown. A generic refusal to every difficult question is not good performance either, so measure both appropriate abstention and unnecessary abstention.",
            "A retrieval score threshold can be one signal, but no universal threshold establishes answerability. Combine evidence coverage, domain rules, negative evaluation cases, and a response contract that permits an explicit insufficient evidence outcome. Do not fill a missing policy fact with the model’s general knowledge while presenting it as company policy."
          ]
        },
        {
          id: "conflicting-sources", title: "Conflicting Sources",
          content: [
            "Conflicting sources can be legitimate historical versions or a data quality problem. The application needs an explicit rule for current requests and historical questions. A version number, effective date, approval state, and source authority may all influence which document applies.",
            "Do not ask the model to decide which source is authoritative based only on confident wording. Where policy precedence can be expressed in code, apply it before generation. If two equally authoritative current sources disagree, expose the uncertainty or escalate rather than silently choosing a convenient answer.",
            "Preserve the selected source versions in the run record. If a customer reports a wrong answer next week, the current document may no longer match the one used during the original request. A trace that records only the document title cannot explain that difference."
          ]
        },
        {
          id: "answer-checkpoint", title: "Engineering Checkpoint",
          content: [
            "An answer contains a valid citation but adds ‘Your replacement has been approved.’ The cited policy only describes how to request a review. The citation parser may pass while the answer remains wrong. A knowledge assistant has no evidence of a completed action and no authority to perform one.",
            "When you inspect the lab response, separate source membership, evidence support, and application authority. These are different checks. The small citation exercise implements only the identifier handling part, while the evaluation lesson examines the meaning of the generated claims."
          ]
        }
      ]
    ),
    ragLesson(
      "rag-evaluation-and-grounded-answers", "RAG Evaluation with Ragas", 4,
      "Build an evaluation set, measure retrieval and answer quality separately, and use Ragas with human review to compare changes and diagnose failures.",
      [
        {
          id: "rag-evaluation", title: "RAG Evaluation",
          content: [
            "RAG evaluation measures whether a system retrieves the evidence a question needs and produces an appropriate answer from it. It is not a single score. A complete assessment separates document coverage, retrieval quality, answer quality, access boundaries, and operating behavior.",
            "Evaluate a baseline before adding hybrid search, reranking, or query rewriting. Otherwise several changes can improve or harm different parts of the system without revealing which change caused the result. Keep the collection and evaluation cases fixed while comparing one decision at a time.",
            "A fluent answer can hide a retrieval failure. A correct answer can also be produced from model memory despite irrelevant retrieved passages. The product needs evidence that the system works for the intended sources and access scope, not only that a model can answer a familiar question."
          ]
        },
        {
          id: "evaluation-dataset", title: "Evaluation Dataset",
          content: [
            "An evaluation case should contain the question, trusted access scope, expected answer facts, required evidence, and any forbidden evidence. Include straightforward questions, paraphrases, exact product codes, questions requiring multiple passages, missing information, conflicting versions, and questions the collection cannot answer.",
            "Record supporting source versions and passages or facts. Chunk IDs are useful run outputs, but they are fragile reference labels when you change chunking. Relevance judgments should identify what information is needed so results from different chunkers can be mapped back to the same evidence requirement.",
            "The lab provides a small curated development and held out collection. Use development cases to inspect failures and adjust the system. Use held out cases after deciding on a configuration. These small sets are teaching instruments, not proof of a production success rate. Real releases need a sample representative of traffic, important customer groups, and costly failure modes.",
            "Synthetic question generation can propose cases, but people should review their accuracy, answerability, and diversity. A generator often produces questions that reuse the document’s wording and are easier than real customer requests. Do not let the same generated examples become both the tuning target and the only release evidence."
          ]
        },
        {
          id: "retrieval-metrics", title: "Retrieval Metrics",
          content: [
            "Evidence recall measures how much of the required evidence appears in the retrieved results. If a question needs two policy facts and retrieval finds one, the simple set based recall used in the exercise is one half. Duplicate retrieval of the same fact does not increase coverage.",
            "Precision asks how much retrieved material is relevant. Rank sensitive metrics also consider where relevant results appear, because the application may use only the first few. Recall at k, reciprocal rank, and ranking measures answer different questions. A single relevant passage at rank one can be enough for one task and insufficient for a question requiring three sources.",
            "For questions with no reference evidence, do not invent a recall value by dividing by zero or declare perfect retrieval. Track the empty reference case separately and measure whether the application abstains appropriately. Also count forbidden source exposure separately from ordinary relevance errors. A relevant but unauthorized result is not a successful retrieval."
          ]
        },
        {
          id: "ragas-metrics", title: "Ragas Metrics",
          content: [
            "Ragas is a library for evaluating language model applications. Its RAG metrics can ask an evaluator model to assess retrieved context and generated answers. The evaluator is a separate model dependency with its own configuration, cost, latency, and limitations. It does not become objective ground truth because it returns a number.",
            "Context Precision assesses the relevance and ordering of retrieved context for a question, with the exact inputs depending on the selected metric variant. Context Recall assesses whether the retrieved context covers the information in a reference answer. These model judged metrics are not identical to the deterministic source set recall in the small exercise.",
            "Faithfulness assesses whether claims in the generated answer are supported by the supplied context. It does not establish that the context is current, factually correct, or authorized. A response can faithfully repeat an obsolete policy. Factual Correctness compares the answer with a reference and complements faithfulness, while a human rubric can check completeness and practical usefulness.",
            "The optional runner uses the pinned Ragas collections API and records individual results rather than hiding everything in one average. Run a small number of cases first. The offline checks do not call Ragas or impersonate an evaluator model, and they should not be reported as live Ragas scores.",
            "The three context based metrics require retrieved evidence. When retrieval is empty and the application abstains on an unanswerable case, they are recorded as not_applicable. Missing required evidence or answering without evidence is recorded as not_scored with a reason, while deterministic source ID recall still exposes a retrieval miss. Reference based factual correctness can still run. Review metric_status_counts alongside individual records so that these cases remain separate from judge errors and low scores."
          ]
        },
        {
          id: "judge-calibration", title: "Evaluator Calibration",
          content: [
            "Review a sample of passing and failing answers yourself, then compare your judgment with the evaluator’s result. Include unsupported claims, incomplete answers, unnecessary refusals, and citations that point to the wrong passage. Record why you disagree rather than treating every evaluator score as authoritative.",
            "Check the reference before blaming the answer. A question about warranty duration needs the duration, while a question about coverage may need both covered defects and exclusions. A short reference can omit valid details from the policy. A broad reference can require details the question did not ask for. Factual Correctness in F1 mode measures agreement with that reference, so a low score does not by itself prove that an answer contradicts the source. Faithfulness and a task specific human rubric answer different questions.",
            "To investigate a disagreement, keep the generated answer fixed and inspect the judge’s claim decisions. Revise a development reference only when the source and task justify the change, and record its version. Check a deliberately incorrect answer as well. Do not copy the generated answer into the reference or change held out cases to raise a score. Reviewing two development cases is a calibration example, not validation of the entire dataset.",
            "Use a fixed evaluator configuration when comparing two retrieval versions. Changing the generation model, judge model, prompt, and corpus at the same time makes the comparison difficult to interpret. Keep those versions with each saved evaluation run.",
            "An evaluator can time out, fail to parse, or return a missing score. Preserve that case as an evaluation error. Do not quietly convert it to zero, remove it from the denominator, or label it a model quality failure. Report how many cases were scored successfully alongside the scores."
          ]
        },
        {
          id: "evaluation-diagnostics", title: "Failure Analysis",
          content: [
            "Start with the first failed boundary. Was the correct source in the collection? Did processing preserve its meaning? Did retrieval find it inside the permitted scope? Did context selection include it? Did the answer use it correctly? This sequence makes an evaluation report actionable.",
            "Low evidence recall suggests a source, processing, or retrieval problem. Good evidence recall with an unsupported answer suggests context assembly or generation behavior. Good faithfulness with the wrong policy suggests version selection or source quality. More retrieved text is not the universal fix for any of these failures.",
            "Inspect results by question type and access scope, not only the overall average. A new hybrid configuration may improve product code questions while worsening short conversational questions. A release decision should identify which tradeoffs the product accepts and which failures block release."
          ],
          example: { title: "A misleading average", content: [
            "A configuration answers most public policy questions correctly but exposes an internal note in one restricted case. A high average relevance score does not compensate for that exposure. Access control checks are release conditions, not a small contribution to an averaged quality score."
          ] }
        },
        {
          id: "evaluation-operations", title: "Latency and Cost",
          content: [
            "Record query embedding, retrieval, reranking, context assembly, generation, and total request time separately. Use a monotonic clock for durations. Compare the same workload and distinguish first request costs, such as loading a local model, from steady state behavior.",
            "A median describes a typical request, while tail percentiles such as p95 describe slower requests. A tiny exercise run is not enough to estimate a stable p95. Report the sample size and operating conditions instead of presenting a few laptop timings as a service level guarantee.",
            "Track model usage and the pricing configuration used for any cost estimate. Embedding ingestion cost, answer generation cost, evaluator cost, and database infrastructure cost belong to different budgets. Optional evaluation can cost more than one user request because several metrics may invoke the judge separately."
          ]
        },
        {
          id: "evaluation-reading", title: "Further Reading",
          content: [
            "Use the [Ragas metric documentation](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/) to check the inputs and interpretation of the metric you select. The lab pins a version so that its example and runner use the same API. A metric’s name alone is not a complete specification."
          ]
        }
      ]
    ),
    ragLesson(
      "hybrid-search-and-reranking", "Hybrid Search and Reranking", 3,
      "Combine lexical and semantic retrieval, rerank a bounded candidate set, and use evaluation results to decide whether the added complexity is worthwhile.",
      [
        {
          id: "hybrid-search", title: "Hybrid Search",
          content: [
            "Hybrid search combines retrieval methods that capture different signals. In this lesson, a lexical search finds matching terms and a dense vector search finds related representations. The application merges their candidates before selecting evidence for generation.",
            "The methods are complementary rather than automatically additive. Exact error codes, uncommon product names, and policy identifiers often benefit from lexical matching. Paraphrases may benefit from dense retrieval. A query can need both signals, but adding another retriever also adds work and configuration to evaluate.",
            "Apply the same trusted access scope and source version policy to each retrieval path. If one branch searches a broader collection, fusion can reintroduce material that the other branch correctly excluded. Hybrid search changes relevance handling, not the authorization boundary."
          ]
        },
        {
          id: "bm25", title: "BM25",
          content: [
            "BM25 is a lexical ranking method that scores how query terms occur in documents. Rare terms generally contribute more than very common terms. Repeated occurrences increase a term’s contribution with diminishing returns, and document length normalization reduces the advantage of long documents that contain more words.",
            "Tokenization still matters. Case folding, punctuation handling, language, and the treatment of product codes change which terms can match. A tokenizer that splits an identifier inconsistently can harm the exact matching behavior you intended to preserve.",
            "BM25 is not simply counting shared words, and every database’s full text rank function is not BM25. Use an implementation that actually implements the ranking function when comparing BM25 with dense retrieval. The lab’s lexical baseline keeps the ranking visible and does not require a separate search server."
          ],
          example: { title: "A product error code", content: [
            "The question ‘What does E17 mean on my charger?’ contains a rare identifier. A semantically similar passage about general charging trouble may be less useful than the exact E17 troubleshooting entry. Lexical retrieval helps preserve that distinction."
          ] }
        },
        {
          id: "reciprocal-rank-fusion", title: "Reciprocal Rank Fusion",
          content: [
            "Reciprocal rank fusion, or RRF, combines ranked lists using rank positions rather than raw score values. A candidate receives a contribution of 1 divided by k plus its rank from each list in which it appears. Ranks usually start at one, and k is a positive smoothing constant.",
            "This avoids directly adding a BM25 score to a cosine similarity, which have different scales. A passage ranked well by several retrievers accumulates support. A passage appearing in only one list can still survive when it ranks highly enough.",
            "Deduplicate candidates by stable identity before adding repeated contributions from the same list. Decide a consistent tie rule so comparisons are reproducible. The common smoothing value of 60 is a starting configuration, not a universally optimal setting. Evaluate the fused list at the evidence budget that the answer stage actually uses."
          ]
        },
        {
          id: "cross-encoder-reranking", title: "Cross Encoder Reranking",
          content: [
            "A cross encoder reranker scores a query and a candidate passage together. Unlike a retrieval embedding model that creates independent vectors, it can examine interactions between both texts during scoring. This can help distinguish a passage that merely mentions the topic from one that answers the question.",
            "Run a reranker over a bounded candidate set, not every passage in the collection. The first stage should retrieve broadly enough to include useful evidence. The second stage spends more work ordering those candidates. Reranking cannot recover a source that the first stage did not return.",
            "A local cross encoder adds a model download and inference cost. A hosted reranker adds a data sharing boundary as well as latency and cost. Check access before sending passages to either. The optional lab integration is deliberately separate from the default offline exercises.",
            "A word overlap heuristic can demonstrate sorting, but it is not a cross encoder. Likewise, a reranker score is a relevance signal rather than a calibrated probability of truth. Compare answer quality and latency with and without the real reranker before deciding to keep it."
          ]
        },
        {
          id: "query-transformation", title: "Query Transformation",
          content: [
            "Query transformation rewrites a user request into a form that a retriever can search more effectively. A follow up such as ‘Does that apply to the charger too?’ may need permitted conversation context to identify the policy and product being discussed.",
            "Preserve the original question and record the transformed query. A rewrite should resolve references without inventing missing facts or changing identifiers. When the referent is uncertain, ask a clarification instead of searching for a fabricated product or order.",
            "Multiple query variants and decomposition can improve coverage for complex questions, but they multiply retrieval work and may broaden scope incorrectly. Introduce them only for diagnosed failures. Rewriting a query does not let a model choose a new tenant or bypass filters supplied by application code."
          ]
        },
        {
          id: "contextual-retrieval", title: "Contextual Retrieval",
          content: [
            "A passage can lose meaning when separated from its document. A short contextual prefix can identify the product, section, or time period before the passage is embedded and indexed. Keep the original passage alongside any generated prefix so citations refer to source evidence rather than to an invented summary.",
            "[Anthropic’s contextual retrieval writeup](https://www.anthropic.com/engineering/contextual-retrieval) describes adding document specific context to chunks before both embedding and lexical indexing. Its reported gains belong to its evaluated setup. They are a reason to test the technique on your own collection, not a promised improvement for every RAG system.",
            "Parent document retrieval is another option when small chunks find the right location but lack enough explanation. Search with a small child passage, then include an appropriate larger parent section in context. Preserve access checks and token budgets during that expansion. These techniques are extensions after a measured baseline, not mandatory ingredients in every first implementation."
          ]
        },
        {
          id: "retrieval-comparison", title: "Retrieval Comparison",
          content: [
            "Compare keyword, dense, hybrid, and hybrid with reranking on the same development cases. Record required evidence found, forbidden evidence exposure, rank quality, answer support, and stage latency. Do not change the chunker or source collection during this comparison.",
            "Inspect at least one improvement and one regression. If hybrid search improves error code questions but adds little elsewhere, decide whether the quality gain justifies the additional path. Keep the simpler configuration when the observed difference is small or inconsistent.",
            "Offline hashed vectors in the project are deterministic test fixtures, not learned semantic embeddings. They allow application tests to run without a model, but cannot establish the quality of dense retrieval. Use the optional real embedding configuration for that experiment and label the model in the saved results."
          ]
        }
      ]
    ),
    ragLesson(
      "ingestion-pipelines-and-index-management", "Ingestion Pipelines and Index Management", 4,
      "Design an incremental ingestion pipeline, handle retries and document changes, and publish searchable versions without leaving stale or duplicate evidence behind.",
      [
        {
          id: "ingestion-pipelines", title: "Ingestion Pipelines",
          content: [
            "An ingestion pipeline moves source changes into a searchable index through a sequence of controlled operations. It discovers new or changed sources, stores the input, parses and chunks content, creates embeddings, writes searchable records, and makes the verified result available to queries.",
            "A script that works for twenty files can become difficult to recover when it processes millions. Sources fail independently, embedding services impose rate limits, and workers can stop between two writes. Production ingestion must know which work completed, which work failed, and which source version each output represents.",
            "The lab implements a small durable lifecycle demonstration rather than deploying a distributed platform. It lets you observe version checks, repeated events, updates, and deletions. The same invariants apply when object storage, a queue, and many workers replace the local components."
          ]
        },
        {
          id: "large-scale-ingestion", title: "Large Scale Ingestion",
          content: [
            "A common large scale design separates raw source storage from processing and serving. Connectors store immutable source versions in object storage and record their metadata in a manifest. A queue carries references to the work rather than entire large documents. Workers load those references, parse and chunk the source, batch embedding requests, and write the resulting records.",
            "The manifest records the source identity, version, content hash, processing configuration, and lifecycle state. Searchable output should retain that lineage. Keeping the raw source allows a parser or embedding upgrade to rebuild the index without repeatedly downloading the original content.",
            "Separate worker pools can serve parsing, OCR, and embedding because they have different resource needs. Use bounded queues and concurrency so a slow downstream service does not cause unlimited memory growth. Backpressure means the pipeline slows or pauses producers when downstream capacity is exhausted.",
            "Capacity planning starts with document arrival rate, size distribution, expansion into chunks, embedding throughput, and freshness requirements. A million short articles and a million scanned manuals are very different workloads. Measure the slowest stage before adding workers everywhere."
          ]
        },
        {
          id: "retries-and-idempotency", title: "Retries and Idempotency",
          content: [
            "A retry repeats work after a temporary failure. Idempotency means applying the same logical operation again does not create an additional unintended effect. Together, they let a pipeline recover without duplicating chunks or charging for unnecessary repeated work.",
            "Use stable work identifiers and compare incoming source versions with the version already applied. A duplicate event should be a no op. An older update arriving after a newer one should not restore stale content. A hash detects equal content, but ordering usually needs a source revision or another explicit version rule.",
            "Consider a worker that writes the new index records and then crashes before acknowledging its queue message. The message may be delivered again. The second attempt must recognize or safely repeat the completed write. Do not assume a queue delivers each message exactly once or that a retry can restart from an arbitrary stage without checking state.",
            "Retry temporary network failures with bounded exponential backoff and jitter. Quarantine invalid source files or repeated permanent failures with enough detail for inspection. Infinite retries make a bad document consume capacity indefinitely and hide the fact that it never became searchable."
          ]
        },
        {
          id: "updates-and-deletions", title: "Updates and Deletions",
          content: [
            "Updating a source can add, remove, or change chunks. Replacing only chunks whose new identifiers appear leaves obsolete chunks behind. Treat publication of a new source version as a lifecycle operation that also retires the previous searchable representation.",
            "A deletion needs to remove or invalidate the document’s search records and any derived content that remains available through caches or stored context. Keep a deletion marker, often called a tombstone, with its version long enough to prevent delayed older updates from recreating the deleted source.",
            "An access restriction can be more urgent than a content update. The application should stop using a revoked source even when expensive reembedding work is still pending. Separate access validity from embedding freshness, and check the current boundary before content is sent to a model."
          ],
          example: { title: "An older update after a deletion", content: [
            "The pipeline processes source version 4 as a deletion, then receives a delayed version 3 update. Without the versioned tombstone, the old document can become searchable again. The local ingestion exercise keeps the applied version so the delayed event is ignored."
          ] }
        },
        {
          id: "index-publication", title: "Index Publication and Rollback",
          content: [
            "Build and validate a replacement index separately when changing the embedding model, chunker, or collection schema. Check counts, missing sources, embedding compatibility, access behavior, and evaluation results before directing queries to it.",
            "An alias, collection pointer, or version field can identify the serving index. A controlled switch avoids exposing a partly rebuilt collection. Retain the previous version for rollback only within the organization’s retention and deletion requirements. A rollback must not restore revoked permissions or legally deleted data.",
            "For small updates, transactional writes can publish a source’s new records and retire its old records together. At larger scale, a manifest can control which completed versions are visible. The correct boundary depends on the storage system, but a query should not unknowingly combine incompatible versions of the same source."
          ]
        },
        {
          id: "pipeline-observability", title: "Pipeline Observability",
          content: [
            "Track queued work, oldest pending age, processing throughput, retries, quarantined sources, and the delay from source change to serving availability. A pipeline can have high throughput while one important source remains stuck for days.",
            "Record counts at meaningful boundaries such as documents discovered, documents parsed, chunks produced, vectors stored, and versions published. Reconcile those counts with the source manifest. Missing data should not disappear behind a single successful process exit code.",
            "The lab demonstrates failure and replay behavior with a few records. It does not prove distributed throughput or high availability. A production deployment would add operational ownership, bounded recovery procedures, monitoring, and infrastructure appropriate to its workload rather than copying a large company’s stack by name."
          ]
        }
      ]
    ),
    ragLesson(
      "enterprise-rag-and-access-control", "Enterprise RAG and Access Control", 2,
      "Apply tenant and document permissions throughout retrieval, model calls, caches, and updates, and understand what an enterprise deployment requires beyond a working demo.",
      [
        {
          id: "enterprise-rag", title: "Enterprise RAG",
          content: [
            "Enterprise RAG is not a different retrieval algorithm. It is a RAG application operating within an organization’s data ownership, identity, access, audit, and service requirements. Those requirements affect every stage from ingestion to the final answer.",
            "A production RAG application must also be operated over time. It needs defined quality expectations, failure handling, monitoring, source updates, and an owner who can respond when something breaks. A notebook that produces a useful answer demonstrates a capability, not all of those operating properties.",
            "This lesson implements small access checks and studies their placement. It does not claim compliance certification, complete protection against prompt injection, or an enterprise deployment simply because a tenant field exists. The objective is to understand which boundaries a real deployment must enforce."
          ]
        },
        {
          id: "identity-and-authorization", title: "Identity and Authorization",
          content: [
            "Authentication establishes who the caller is. Authorization determines which records that caller may use. Application code should obtain identity, tenant, and roles from a trusted session or service boundary, not from text generated by a model or supplied inside a customer question.",
            "A document access control list, or ACL, describes which principals or groups may read it. The lab uses a deliberately small tenant and role model so the decision can be inspected. Real organizations may require group membership, resource ownership, policy inheritance, and changing entitlements.",
            "A command line tenant flag in a learning project simulates a trusted request scope. It is not a production login system. Do not expose that flag directly as a client controlled authorization decision in a deployed API. The distinction matters even if every local test passes."
          ]
        },
        {
          id: "retrieval-access-boundaries", title: "Retrieval Access Boundaries",
          content: [
            "Restrict retrieval to eligible records as early as the search backend supports, and verify the selected results before they leave the trusted application boundary. The final check protects against stale metadata, adapter mistakes, and results assembled from several retrieval paths.",
            "Access checks must happen before sending text to a hosted reranker or generation model. Removing an unauthorized citation from the displayed answer does not undo the disclosure if the source text was already transmitted. Source snippets and debug panels can also leak content even when the final prose is safe.",
            "Fail closed when the access decision cannot be established. A missing tenant field should not mean every tenant. Keep access errors separate from ordinary no evidence results so operators can investigate configuration failures without exposing private document details to the user."
          ]
        },
        {
          id: "cache-isolation", title: "Cache Isolation",
          content: [
            "A cache reuses an earlier computation, such as retrieval results or a generated answer. Reuse is safe only when all relevant inputs and permissions remain compatible. The question string alone is not a sufficient cache key for an application serving multiple tenants or access scopes.",
            "Include the effective access scope and relevant source or index version in retrieval and answer cache design. A tenant identifier may still be insufficient when two users in the same tenant have different document rights. Recheck current authorization when consuming cached evidence, and invalidate entries after access changes or deletions.",
            "Embedding caches have a different purpose from answer caches. Reusing a vector for unchanged text can save indexing work, but the vector does not carry a permanent permission to use that text. Keep source lifecycle and access metadata separate from model computation reuse."
          ],
          example: { title: "The same question from two teams", content: [
            "A public support user and an internal operations user ask about refund escalation. Returning the internal user’s cached answer to the public user can disclose restricted instructions even if the retrieval query for the second user would have been filtered correctly."
          ] }
        },
        {
          id: "audit-and-data-handling", title: "Audit and Data Handling",
          content: [
            "Record enough metadata to investigate an answer without automatically logging every source passage and user message. Useful fields include a request identifier, access decision, source versions, selected evidence IDs, model configuration, stage durations, and outcome. Decide who may access the logs and how long they are retained.",
            "Source content may contain personal information, confidential business data, or embedded instructions. Check the organization’s data handling requirements before sending it to external services. Model provider, region, retention, and contractual settings belong to the deployment decision rather than to the retrieval algorithm.",
            "Use tests that attempt access across tenants, omit identity, revoke a document, and request stale cached evidence. Also test retrieval and answer paths that fail. A boundary that works only when all upstream services return ideal data is incomplete."
          ]
        },
        {
          id: "enterprise-checkpoint", title: "Engineering Checkpoint",
          content: [
            "An answer is faithful to an internal document, includes a valid citation, and has low latency. It is returned to a customer who cannot read the document. Every one of those quality signals can look good while the system violates its access boundary.",
            "When explaining enterprise readiness, identify the tested controls and their limits. Say which identity source, authorization check, update path, and audit mechanism exists. Avoid treating ‘enterprise RAG’ as a label that replaces evidence about the actual system."
          ]
        }
      ]
    ),
    ragLesson(
      "large-scale-retrieval-architecture", "Large Scale Retrieval Architecture", 2,
      "Estimate vector storage, compare index and storage tradeoffs, and understand how partitioning and distributed search change a RAG system at large scale.",
      [
        {
          id: "large-scale-retrieval", title: "Large Scale Retrieval",
          content: [
            "Large scale retrieval searches a collection that cannot be handled comfortably by the simplest single process design under its required workload. Scale includes vector count, dimensions, query rate, filters, update rate, latency targets, and availability. A billion vectors describes only one dimension of the problem.",
            "The goal is to choose a design that meets the workload with acceptable cost and retrieval quality. Adding servers before measuring bottlenecks can make failures harder to understand. Start with an exact or small indexed baseline, then identify whether memory, compute, storage, network, or freshness limits the system.",
            "This lesson uses a capacity calculation and a small partitioning demonstration. It does not create a billion vector index or claim production benchmark results. The value is understanding the decisions that a larger system requires and being able to explain their tradeoffs."
          ]
        },
        {
          id: "vector-capacity", title: "Vector Capacity",
          content: [
            "Raw vector storage is vector count multiplied by dimensions multiplied by bytes per value. One billion vectors with 768 float32 values require 3,072,000,000,000 bytes, or 3.072 decimal terabytes, for the vector values alone. Float32 uses four bytes per value.",
            "That number excludes graph edges, identifiers, metadata, source text, database overhead, replicas, and temporary build space. A system with two complete copies needs twice the raw vector bytes before adding those other costs. Do not present a raw vector calculation as a full deployment memory estimate.",
            "Dimensions affect storage, bandwidth, and distance computation. A smaller embedding dimension may reduce costs but can alter retrieval quality. Select it through evaluation and provider support rather than truncating arbitrary vectors or assuming every model allows interchangeable dimensions."
          ]
        },
        {
          id: "index-design", title: "Index Design",
          content: [
            "HNSW uses a graph to guide search and often keeps substantial index information in memory. It can provide strong query performance but has a memory cost beyond the raw vectors. Graph construction and update behavior also matter for an actively changing collection.",
            "An inverted file index, or IVF, groups vectors into partitions and searches selected groups. Product quantization, or PQ, represents vectors with compact codes based on learned subvector codebooks. These approaches can reduce memory and search work, but require training or configuration and introduce quality tradeoffs.",
            "Disk oriented ANN designs keep much of the index on SSD and manage which data is loaded for a query. DiskANN is an important example. Storage latency, access patterns, caching, and the quality target all influence performance. An SSD based design is not automatically slower or cheaper for every workload.",
            "Quantization reduces numerical precision or replaces vectors with compact representations. Evaluate recall after compression and account for any original vectors retained for rescoring. A compressed index may save memory while still needing additional storage for source content and higher precision values."
          ]
        },
        {
          id: "sharding-and-routing", title: "Sharding and Routing",
          content: [
            "Sharding divides a collection across partitions. A query router decides which shards must be searched. Results from those shards are merged into a final ranked list. Partitioning can distribute storage and work, but it also introduces network coordination and uneven load.",
            "Hash partitioning can spread records relatively evenly but often requires broad query fanout. Partitioning by tenant or product can reduce the number of shards searched when the scope is known, but large tenants can create hot partitions. Routing is a performance choice, not a replacement for document authorization.",
            "For exact search using the same comparable score on every shard, retrieving the local top k from every searched shard is sufficient to recover the global top k after merging. Approximate search, restrictive filters, and later reranking can require larger candidate pools. The small demonstration makes the merge visible without pretending to reproduce a distributed ANN engine."
          ]
        },
        {
          id: "replication-and-availability", title: "Replication and Availability",
          content: [
            "Replication keeps additional copies of data or indexes to support availability and sometimes read capacity. It does not divide the dataset in the same way as sharding. A deployment can use both, and their storage and operating costs accumulate.",
            "Define what happens when one shard is slow or unavailable. Returning results from the remaining shards may be acceptable for some search products but can silently omit the only evidence needed for a policy answer. The application needs an explicit partial result outcome rather than presenting incomplete retrieval as a fully verified answer.",
            "Rebalancing moves data as the collection or workload changes. Keep track of source versions and serving ownership during those moves so documents are not lost, duplicated in final context, or exposed under stale access rules. Index migration is an operational process, not only a new server allocation."
          ]
        },
        {
          id: "scale-workload", title: "Workload and Performance",
          content: [
            "Benchmark representative queries, realistic metadata filters, concurrent load, and ongoing updates. A benchmark of unfiltered nearest neighbor search may not predict a tenant scoped application. Warm cache measurements also differ from a cold start or recovery event.",
            "A request that fans out to many shards often waits for its slowest required result. Tail latency, timeout policy, candidate count, and merge cost become important. More parallel work can reduce one stage’s elapsed time while increasing total system resource use.",
            "Set separate budgets for source freshness, retrieval latency, generation latency, and the final user experience. Include the ability to recover, reindex, and roll back within the capacity plan. A system sized only for normal reads may have no room to rebuild after a schema or embedding change."
          ]
        },
        {
          id: "scale-reading", title: "Further Reading",
          content: [
            "The [Faiss index guide](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes) documents memory and index tradeoffs. The [DiskANN research](https://www.microsoft.com/en-us/research/project/project-akupara-approximate-nearest-neighbor-search-for-large-scale-semantic-search/) explores efficient nearest neighbor search at large scale. Treat published benchmark results as evidence for their specific datasets and hardware, not as a latency guarantee for your RAG application.",
            "Before finishing this phase, explain which parts of your knowledge assistant you implemented, which integrations you ran, and which scale behaviors you only modeled. An accurate engineering account is more useful than claiming that a laptop example is already a billion vector production service."
          ]
        }
      ]
    )
  ]
};

const referenceModules = ["generation", "documents", "retrieval", "generation", "evaluation", "retrieval", "ingestion", "retrieval", "scale"];

const practiceTopics = [
  {
    title: "Evidence Availability", functionName: "has_evidence",
    task: "Return whether the retrieved result list contains any passages. An empty list must return False. Keep this a check for availability, not a claim that the passages are relevant or sufficient.",
    expected: "The empty result list is rejected and a nonempty list is accepted. This demonstrates the first missing evidence boundary. It does not establish answerability or factual support.",
    explanation: "Use the truth value of the list. Later stages still check relevance, permission, and support before presenting an answer."
  },
  {
    title: "Metadata Preserving Chunking", functionName: "chunk_document",
    task: "Split the document into bounded word windows using max_words and overlap. Preserve the source metadata in every chunk and assign a distinct chunk identifier. Reject an overlap that would prevent the window from advancing.",
    expected: "The printed chunks keep their source identity and access metadata, have distinct identifiers, and do not exceed the configured word window. Neighboring chunks share only the configured overlap.",
    explanation: "Advance the start by max_words minus overlap and stop when the final window reaches the end. Copy the source metadata for each result so one chunk cannot accidentally mutate another chunk’s fields. This word based exercise is not a model token counter."
  },
  {
    title: "Cosine Similarity", functionName: "cosine_similarity",
    task: "Calculate the dot product and the two vector lengths, then divide by their product. Reject unequal dimensions and zero length vectors. Do not silently truncate a longer vector with zip.",
    expected: "Aligned nonzero vectors have similarity 1.0 within floating point tolerance. A dimension mismatch and a zero vector produce the explicit errors checked by the exercise.",
    explanation: "Validate the inputs before doing the arithmetic. The result measures direction in the selected vector space. It is not the probability that a passage is correct."
  },
  {
    title: "Citation References", functionName: "citation_ids",
    task: "Extract bracketed citation identifiers from the answer text and return the distinct identifiers in their original order. Keep the function focused on reference handling. Do not generate a source URL or claim that an existing identifier proves factual support.",
    expected: "The sample returns the warranty passage identifier once even when it is cited more than once. The exercise separates extracting references from checking whether the cited passage supports a claim.",
    explanation: "Preserve first occurrence order when removing duplicates. The application can then compare those identifiers with the passages actually supplied to the model."
  },
  {
    title: "Evidence Recall", functionName: "evidence_recall",
    task: "Count the required evidence identifiers that occur in the retrieved results and divide by the number of required identifiers. Deduplicate retrieved results. Keep a case with no required evidence separate rather than dividing by zero.",
    expected: "Finding one of two required evidence items produces 0.5. Repeating that retrieved item does not improve the score. A case with no required evidence returns None because this recall measure is not applicable.",
    explanation: "Use set intersection to count covered requirements. This is a deterministic coverage calculation, not a Ragas evaluator score or a complete assessment of the answer."
  },
  {
    title: "Reciprocal Rank Fusion", functionName: "reciprocal_rank_fusion",
    task: "Combine ranked identifier lists by adding 1 / (k + rank), with ranks starting at one. Count an identifier at most once per list. Return candidates in descending fused score with a stable tie rule.",
    expected: "The passage ranked well in both input lists moves ahead of passages supported by only one list. Repeated identifiers inside one list do not gain extra contributions.",
    explanation: "Maintain a score per identifier and accumulate contributions from each ranked list. Rank fusion does not require BM25 and cosine scores to share a numerical scale."
  },
  {
    title: "Source Version Ordering", functionName: "should_apply",
    task: "Accept an incoming source version only when no version has been applied yet or the incoming version is newer. Reject a duplicate or older version. Treat a recorded deletion version as part of the same ordering rule.",
    expected: "A new version is accepted. A duplicate and an older update are rejected. An old update cannot overwrite a newer deletion marker.",
    explanation: "A version comparison is a small part of idempotent ingestion. The application must also publish content and record its applied version consistently. The lifecycle demonstration shows where this decision is used."
  },
  {
    title: "Document Authorization", functionName: "can_access",
    task: "Require the document’s tenant to match the trusted tenant and require an allowed role to match the caller’s roles. Use the metadata contract shown in the starter. Missing access metadata must not grant access.",
    expected: "An allowed caller can use the document. A caller from another tenant, a caller without an allowed role, and a record with missing access metadata are rejected.",
    explanation: "Check tenant isolation and role membership explicitly. The exercise receives a simulated trusted identity. A real web service must derive those values from its authentication boundary rather than accepting a customer’s claim."
  },
  {
    title: "Vector Storage Budget", functionName: "vector_bytes",
    task: "Multiply vector count by dimensions and bytes_per_value. Validate the inputs as described in the starter. Do not include replicas or graph overhead in this function because it computes raw vector values only.",
    expected: "One billion vectors with 768 dimensions and four bytes per value require 3,072,000,000,000 bytes. That is 3.072 decimal TB before index overhead, metadata, text, and replication.",
    explanation: "Keep the raw calculation separate from the deployment assumptions. The scale command adds replica and shard assumptions so you can see exactly which number each decision changes."
  }
];

const workedAnswers = [
  `def has_evidence(hits):
    return bool(hits)`,
  `def chunk_document(document, max_words=80, overlap=12):
    if max_words < 1 or not 0 <= overlap < max_words:
        raise ValueError("Require max_words > 0 and 0 <= overlap < max_words")
    words = document["text"].split()
    chunks = []
    for start in range(0, len(words), max_words - overlap):
        chunks.append({
            **document,
            "id": f"{document['id']}:{document['version']}:{len(chunks)}",
            "document_id": document["id"],
            "text": " ".join(words[start:start + max_words]),
        })
        if start + max_words >= len(words):
            break
    return chunks`,
  `import math

def cosine_similarity(left, right):
    if not left or len(left) != len(right):
        raise ValueError("Vectors need the same nonzero dimension")
    if not all(math.isfinite(value) for value in [*left, *right]):
        raise ValueError("Vector values must be finite")
    denominator = math.sqrt(sum(x * x for x in left) * sum(x * x for x in right))
    if not denominator:
        raise ValueError("Cosine similarity is undefined for a zero vector")
    return sum(a * b for a, b in zip(left, right)) / denominator`,
  String.raw`import re

def citation_ids(answer):
    return list(dict.fromkeys(re.findall(r"\[([\w-]+:\d+:\d+)\]", answer)))`,
  `def evidence_recall(required, retrieved):
    required = set(required)
    return len(required & set(retrieved)) / len(required) if required else None`,
  `from collections import Counter

def reciprocal_rank_fusion(rankings, k=60):
    if k < 1:
        raise ValueError("k must be positive")
    scores = Counter()
    for ranking in rankings:
        for rank, item_id in enumerate(dict.fromkeys(ranking), start=1):
            scores[item_id] += 1 / (k + rank)
    return sorted(scores, key=lambda item: (-scores[item], item))`,
  `def should_apply(current_version, incoming_version):
    return incoming_version > current_version`,
  `def can_access(metadata, tenant, roles):
    return bool(tenant and metadata.get("tenant") == tenant
                and set(metadata.get("roles", [])) & set(roles))`,
  `def vector_bytes(count, dimensions, bytes_per_value=4):
    if count < 0 or dimensions < 1 or bytes_per_value < 1:
        raise ValueError("Use a nonnegative count and positive dimensions and bytes per value")
    return count * dimensions * bytes_per_value`
];

for (const [index, topic] of practiceTopics.entries()) {
  const lesson = phase3Curriculum.lessons[index];
  const exerciseNumber = index + 1;
  const practice: LessonSection = {
    id: "rag-practice",
    title: "Hands On Practice",
    content: [
      "If Agentic AI Lab is not already on your computer, clone the repository from [GitHub](https://github.com/chaitanya-y/agentic-ai-lab). If you already have this checkout, use it rather than creating another copy. Phase 3 is currently a development preview.",
      "Open a terminal at the repository root, then enter the Phase 3 project folder and install its pinned dependencies with uv. Run all commands below from labs/03-retrieval-augmented-generation/customer-support-rag, not from the website folder.",
      "Python 3.12 is recommended. The project supports Python 3.11 or newer. If Python and uv are already available, you do not need to install them again. Otherwise follow the [uv installation guide](https://docs.astral.sh/uv/getting-started/installation/) for your operating system, then return to the setup command.",
      "This coding exercise runs locally without an API key, a model download, or Docker. The reference application is separate from the unfinished starter, so you can inspect it without completing every exercise. Optional model and database setup is described in the project README.",
      `Complete only ${topic.functionName} in practice/starter.py for this lesson. The numbered selector runs exercise ${exerciseNumber} alone. Other unfinished functions will not prevent it from running.`
    ],
    exercises: [
      {
        id: `rag-exercise-${exerciseNumber}`,
        title: `Exercise ${exerciseNumber}: ${topic.title}`,
        fileLabel: "File to edit",
        files: ["practice/starter.py"],
        content: [
          `Open practice/starter.py and locate ${topic.functionName}(). Read its arguments and return contract. The sample input and checks for exercise ${exerciseNumber} are in check() inside practice/checks.py. Inspect those checks, but edit only the starter function.`,
          topic.task,
          `Run the starter for exercise ${exerciseNumber} from the Phase 3 project folder. It checks your selected function and prints the result. Before you implement the function, an unfinished exercise message is expected. After your change, all checks for this exercise should pass.`
        ],
        expectedResult: [topic.expected],
        solution: {
          title: `${topic.title} solution`,
          file: `src/support_rag/${referenceModules[index]}.py`,
          code: workedAnswers[index],
          content: [
            topic.explanation,
            `Open ${topic.functionName}() in src/support_rag/${referenceModules[index]}.py to compare the complete implementation with your work. The answer runner in practice/answers.py imports this reference function. Running it does not change the starter or validate your implementation.`
          ]
        }
      }
    ]
  };
  lesson.sections!.push(practice);
  lesson.content = lesson.sections!.flatMap((section) => [
    ...section.content,
    ...(section.exercises ?? []).flatMap((exercise) => exercise.content)
  ]);
}

const walkthroughs = [
  {
    title: "Run the Knowledge Assistant",
    files: ["src/support_rag/cli.py", "src/support_rag/retrieval.py", "src/support_rag/generation.py"],
    content: [
      "No source changes are required. From the Phase 3 project folder, run the warranty question with the default offline configuration. The application loads the sample sources, searches the permitted collection, selects passages, and produces a deterministic evidence response. It does not contact a model service.",
      "Inspect the selected source identifiers and the returned text. Then ask a question about pension contributions, which the sample collection does not cover. Compare the result with the warranty question instead of expecting the assistant to answer from general knowledge."
    ],
    expected: [
      "The warranty result should point to the current warranty source and describe the two year limited warranty with its applicable conditions. The pension question should return an insufficient evidence outcome. The offline label makes clear that these are application demonstrations, not generated model answers."
    ]
  },
  {
    title: "Inspect the Searchable Passages",
    files: ["src/support_rag/documents.py"],
    content: [
      "No source changes are required. Run the chunks command from the Phase 3 project folder. It prints the sample collection after document processing so you can inspect the units that retrieval will search.",
      "Find the warranty source and compare its passage text, source version, and access metadata. Check whether the condition about proof of purchase and the exclusion for accidental damage remain understandable. A successful command only proves that processing ran. You still need to judge whether the resulting passages preserve the source meaning."
    ],
    expected: [
      "The output contains nonempty passages with traceable source information. You can identify which source and version produced each chunk rather than seeing an anonymous list of strings."
    ]
  },
  {
    title: "Run Persistent Vector Search",
    files: ["compose.yaml", ".env.example", "src/support_rag/postgres.py", "README.md"],
    content: [
      "This walkthrough uses Docker and an additional database dependency. It is separate from the offline cosine exercise. Open the project README’s PostgreSQL instructions first, then start only this lab’s prepared database from the Phase 3 folder.",
      "Run the pgvector demonstration. Its default small fixture vectors make the database write, distance ordering, and metadata filter easy to verify. They are not learned semantic embeddings. Inspect the returned identifiers and ranking rather than treating a database connection as proof of retrieval quality.",
      "For real semantic retrieval, copy .env.example to .env if this lab is not configured, then follow the README’s local embedding setup. The command below uses Ollama and loads that file explicitly. The document and query vectors must come from the same compatible embedding setup. Do not reuse an index with a different dimension or model. Keep this comparison separate from changing the answer generation model."
    ],
    expected: [
      "The database demonstration writes a small collection and returns nearby eligible records in distance order. Its output identifies the demonstration mode. The optional real embedding route searches actual document and query embeddings, while the basic fixture run verifies only the storage adapter and filtering."
    ]
  },
  {
    title: "Generate an Answer from Evidence",
    files: [".env.example", "src/support_rag/providers.py", "src/support_rag/generation.py", "README.md"],
    content: [
      "No Python changes are required. Open .env.example and the model setup section of README.md. Choose either local Ollama or OpenAI generation. Copy the example settings to .env if you have not configured this lab before. An existing Phase 1 or Phase 2 environment does not automatically configure this separate project.",
      "For the local route, install the optional model dependencies, ensure Ollama is running, and make qwen3:14b available. Then run the warranty question with Ollama generation. Keyword retrieval stays unchanged so the experiment isolates the answer model.",
      "Alternatively, configure OPENAI_API_KEY and the generation model in .env, and explicitly set ALLOW_PAID_API_CALLS=true before running the OpenAI command. This route can incur provider charges. You only need one generation route to complete the walkthrough.",
      "Compare the generated answer with the actual retrieved passages. Check which claims the answer makes and whether each citation came from the supplied evidence. The precise wording and token usage can differ between runs, even when the retrieved sources are identical."
    ],
    expected: [
      "The response explains the policy from the retrieved evidence and includes source references. It should not approve a warranty claim, invent a completed action, or add an unsupported coverage promise. A parsing, provider, or citation error should remain an explicit failure rather than being replaced by a successful looking offline answer."
    ]
  },
  {
    title: "Run the Evaluation Baseline",
    files: ["src/support_rag/evaluation.py", "src/support_rag/ragas_eval.py", ".env.example", "README.md"],
    content: [
      "No source changes are required. Run the development evaluation with the default offline configuration from the Phase 3 folder. This checks the supplied retrieval and application behavior without paying for a generation model or evaluator.",
      "Open output/baseline.jsonl in your editor. Each line records one case. Inspect individual failures before comparing the aggregate result. Identify the question, expected evidence, retrieved sources, and completion outcome. The offline output is not a Ragas score and does not validate semantic generation quality.",
      "The optional Ragas run requires the evaluation dependencies, an OpenAI evaluator configured through EVALUATION_MODEL, OPENAI_API_KEY, and explicit ALLOW_PAID_API_CALLS=true in .env. Copy .env.example to .env if needed and follow the README’s hosted model setup before enabling it. Start with two development cases and save the results to output/ragas.jsonl. The command loads .env and uses OpenAI generation as well as a separately configured judge, so both can incur cost.",
      "Open the saved JSONL file after the run. Each line is an evaluation record. Inspect the context and answer metric results, model settings, and any errors. Compare at least one judgment with your own reading of the sources before increasing the number of cases."
    ],
    expected: [
      "The offline command produces deterministic development results. The optional Ragas command saves at most the requested number of evaluated cases. A missing metric, timeout, or parsing failure remains visible as an error rather than silently becoming a zero quality score. Do not claim that the offline run tested the judge model."
    ]
  },
  {
    title: "Compare Retrieval Configurations",
    files: ["src/support_rag/retrieval.py", "src/support_rag/providers.py", ".env.example", "README.md"],
    content: [
      "No code changes are required. First run the E17 question using keyword retrieval. Keep generation offline while inspecting retrieval so answer wording does not obscure the search comparison.",
      "Copy .env.example to .env if needed and follow the README’s local embedding setup, including downloading the embedding model. The commands below load .env and use Ollama embeddings as one local option. Run dense and hybrid retrieval on the same question and compare the source rankings. If you choose OpenAI embeddings instead, change EMBEDDING_MODEL to the hosted embedding model, replace the embeddings option, and enable paid calls explicitly.",
      "For the optional cross encoder experiment, install the reranking extra and run hybrid search with cross encoder reranking. The first invocation downloads the selected model and can take longer than later requests. Compare the returned passages with the earlier hybrid result, not only the elapsed time.",
      "Repeat the comparison on the development evaluation set before deciding which configuration to keep. One product code question illustrates the mechanics but is not enough evidence that a method is better overall."
    ],
    expected: [
      "Each run identifies the chosen retrieval mode and embedding provider. The E17 troubleshooting passage should be inspected as the expected evidence. Rankings and timing may change, but an improvement is established only through the broader comparison. Offline hashed vectors are not an alternative semantic quality benchmark."
    ]
  },
  {
    title: "Inspect Ingestion Replay and Deletion",
    files: ["src/support_rag/ingestion.py"],
    content: [
      "No code changes are required. Run the local ingestion demonstration from the Phase 3 folder. It processes a short sequence of source events, including repeated work, a stale update, and a deletion.",
      "Inspect the output for the duplicate, replay, stale update, and deletion checks. Then follow should_apply() in the version decision you completed and compare it with the application’s stored lifecycle state. The demonstration tests the state transitions, not a distributed queue’s throughput."
    ],
    expected: [
      "The duplicate event is not queued as new work, a replay is ignored safely, an older version cannot replace a newer one, and the deleted source is no longer visible. The output exposes these outcomes separately so a single success message cannot hide a failed lifecycle case."
    ]
  },
  {
    title: "Inspect Access Scoped Retrieval",
    files: ["src/support_rag/retrieval.py", "src/support_rag/cli.py"],
    content: [
      "No code changes are required. Run the same warranty question under the acme and beta tenant scopes. The CLI flags simulate identity supplied by an application. They are not a secure authentication mechanism and must not be copied directly into a public API.",
      "Compare the selected source identifiers rather than only the answer wording. A passage from acme must not appear in beta’s evidence, even if it is highly relevant. Repeat with a role that has no document access to inspect the rejected or empty evidence path."
    ],
    expected: [
      "Each request uses only sources allowed for its simulated tenant and role. No acme source should be supplied in beta’s answer context. A role without permission must not broaden the query or expose restricted snippets."
    ]
  },
  {
    title: "Inspect Capacity and Partitioned Search",
    files: ["src/support_rag/scale.py"],
    content: [
      "No code changes are required. Run the scale demonstration with one billion vectors, 768 dimensions, sixteen shards, and two replicas. The command performs arithmetic and a small search simulation. It does not allocate billions of vectors.",
      "Compare raw_vector_bytes with replicated_vector_bytes. Then inspect full_fanout_recall and partial_fanout_recall in the small partition example. Full fanout searches all required partitions. Partial fanout deliberately omits part of the collection so you can see the retrieval consequence."
    ],
    expected: [
      "The raw vector estimate is 3,072,000,000,000 bytes and two copies require 6,144,000,000,000 raw bytes. Full fanout recovers the exact toy reference, while partial fanout misses some results. These numbers exclude index overhead and are not a performance or availability claim."
    ]
  }
];

for (const [index, walkthrough] of walkthroughs.entries()) {
  const lesson = phase3Curriculum.lessons[index];
  const practice = lesson.sections!.find((section) => section.id === "rag-practice")!;
  practice.exercises!.push({
    id: "rag-walkthrough", title: walkthrough.title,
    fileLabel: "Files to inspect. No Python edits required",
    files: walkthrough.files, content: walkthrough.content, expectedResult: walkthrough.expected
  });
  lesson.content = lesson.sections!.flatMap((section) => [
    ...section.content, ...(section.exercises ?? []).flatMap((exercise) => exercise.content)
  ]);
}
