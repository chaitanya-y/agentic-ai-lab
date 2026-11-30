export type GlossaryTerm = {
  definition: string;
  term: string;
};

export const glossaryTerms: GlossaryTerm[] = [
  {
    term: "corpus",
    definition: "The collection of documents or passages that a retrieval system can search."
  },
  {
    term: "cosine similarity",
    definition: "A comparison of two nonzero vectors based on their direction. It is the dot product divided by the product of their lengths, not a probability that a retrieved passage is correct."
  },
  {
    term: "BM25",
    definition: "A keyword ranking method that combines query term frequency, term rarity, and document length. Repeating a term gives diminishing additional weight."
  },
  {
    term: "HNSW",
    definition: "Hierarchical Navigable Small World, a graph based index that searches nearby vectors without comparing the query with every stored vector. It trades memory and search effort for speed and recall."
  },
  {
    term: "cross encoder",
    definition: "A model that reads a query and candidate passage together to score their relationship. In retrieval it usually reranks a small candidate list after the initial search."
  },
  {
    term: "backpressure",
    definition: "Slowing or pausing upstream work when downstream processing cannot keep up, so queues and memory do not grow without bounds."
  },
  {
    term: "tombstone",
    definition: "A versioned record that a source was deleted. Keeping it prevents an older delayed update from recreating the deleted source."
  },
  {
    term: "sharding",
    definition: "Dividing a collection across separate partitions. A query may search one or several partitions and merge their results."
  },
  {
    term: "replication",
    definition: "Keeping additional copies of data or indexes for availability or read capacity. It increases storage and is different from dividing data into shards."
  },
  {
    term: "manifest",
    definition: "A record of source identities, versions, processing settings, and lifecycle states that lets an ingestion system track what should be searchable."
  },
  {
    term: "generative AI",
    definition: "A category of artificial intelligence that produces new content such as text, code, images, audio, or video from learned patterns and the input it receives."
  },
  {
    term: "neural network",
    definition: "A mathematical model made of many learned numerical transformations. It changes input data into a prediction by applying its learned parameters."
  },
  {
    term: "parameters",
    definition: "The learned numerical values inside a model. Training adjusts them. Inference uses them without changing them."
  },
  {
    term: "inference",
    definition: "Running a trained model on a new request to produce an output. It is different from training, which changes the model parameters."
  },
  {
    term: "tokenizer",
    definition: "The component that converts text into token IDs before a language model reads it, and converts generated token IDs back into text."
  },
  {
    term: "token",
    definition: "A unit of text a model processes. It can be a word, part of a word, punctuation, whitespace, a number, or a fragment of code."
  },
  {
    term: "sequence",
    definition: "An ordered list of items. For an LLM, it is the ordered token stream in a prompt or response."
  },
  {
    term: "probability distribution",
    definition: "A set of probabilities assigned to all possible outcomes, adding up to 100 percent. For next token prediction, it describes how likely the model considers each possible token to be."
  },
  {
    term: "autoregressive",
    definition: "A generation method that produces one token at a time, using the prompt and all previously generated tokens as context for the next one."
  },
  {
    term: "context",
    definition: "The information available to a model for one request. It can include instructions, the user’s input, conversation history, retrieved documents, tool results, and tokens already generated in the response."
  },
  {
    term: "context window",
    definition: "The maximum number of combined input and output tokens a model can use in one request."
  },
  {
    term: "pretraining",
    definition: "The broad training stage in which a model learns language and code patterns from a very large body of data."
  },
  {
    term: "base model",
    definition: "A model after broad pretraining but before it has been tuned to behave like a helpful assistant. It predicts plausible continuations but may not reliably follow a user's request."
  },
  {
    term: "post training",
    definition: "Training applied after pretraining to make a base model more useful for instructions, conversation, safety policies, tool use, or a particular response style."
  },
  {
    term: "instruction tuning",
    definition: "A form of post-training that uses examples of instructions and desirable answers to teach a model to respond more directly and follow a requested format."
  },
  {
    term: "preference training",
    definition: "Training with comparisons between candidate answers so a model learns which response better meets a quality or policy standard."
  },
  {
    term: "generalization",
    definition: "The ability to apply learned patterns to inputs that were not reproduced exactly in the training data. It does not give a model access to current facts."
  },
  {
    term: "general capability",
    definition: "A model’s reusable ability to work across many language and code tasks rather than being trained for only one narrow product workflow."
  },
  {
    term: "accelerator hours",
    definition: "A measure of training compute. One accelerator used for one hour equals one accelerator hour, so 100 accelerators running for 10 hours consume 1,000 accelerator hours."
  },
  {
    term: "GPU hours",
    definition: "Accelerator hours measured specifically for graphics processing units. The number describes hardware use, but not the full cost of data, experiments, infrastructure, or staff."
  },
  {
    term: "RLHF",
    definition: "Reinforcement Learning from Human Feedback. A family of methods that uses human preference signals to shape a model's responses after pretraining."
  },
  {
    term: "reward model",
    definition: "A learned model that scores candidate responses according to preference data and a review rubric. Its score is not proof that a response is correct."
  },
  {
    term: "PPO",
    definition: "Proximal Policy Optimization. A reinforcement learning algorithm that can update a language model toward responses receiving higher reward while limiting how far each update moves from a reference model."
  },
  {
    term: "DPO",
    definition: "Direct Preference Optimization. A method that learns from preferred and less preferred response pairs without using the same reinforcement learning loop as traditional RLHF."
  },
  {
    term: "fine tuning",
    definition: "Additional training of an existing model on a narrower dataset to change its behavior for a task or response style."
  },
  {
    term: "transformer",
    definition: "The architecture used by most modern LLMs. It uses attention to relate tokens across a sequence."
  },
  {
    term: "attention",
    definition: "A mechanism that assigns weights to information from different token positions and combines that information to build a more useful representation."
  },
  {
    term: "self attention",
    definition: "The transformer operation that lets each token weigh information from other permitted tokens in the same sequence when building its representation."
  },
  {
    term: "masked self attention",
    definition: "Self attention with a causal mask that prevents each token from using information from tokens that appear later in the sequence."
  },
  {
    term: "feed forward network",
    definition: "A neural network inside a transformer block that processes each token separately after attention. It changes which learned features are emphasized so later blocks can recognize more useful patterns."
  },
  {
    term: "feed forward networks",
    definition: "Neural networks inside transformer blocks that process each token separately after attention. They change which learned features are emphasized so later blocks can recognize more useful patterns."
  },
  {
    term: "positional encoding",
    definition: "Information added to token representations so a transformer can distinguish where each token appears in a sequence."
  },
  {
    term: "positional information",
    definition: "Numerical information that represents where a token appears in a sequence, allowing a transformer to distinguish the same tokens arranged in different orders."
  },
  {
    term: "causal mask",
    definition: "A restriction used by a generative language model so a token cannot inspect future tokens while predicting the next one."
  },
  {
    term: "residual connections",
    definition: "Paths in a neural network that carry an earlier representation forward alongside a transformed version, helping deep networks retain useful information and train stably."
  },
  {
    term: "embedding",
    definition: "A vector of numbers that represents a token, phrase, or document in a way a model can process."
  },
  {
    term: "normalization",
    definition: "A numerical technique that keeps values in a stable range so a deep network can train and run predictably."
  },
  {
    term: "Mixture of Experts",
    definition: "A transformer design with several expert feed forward networks and a learned router that selects a limited subset to process each token."
  },
  {
    term: "router",
    definition: "The learned component in a Mixture of Experts model that selects which experts process each token representation."
  },
  {
    term: "active parameters",
    definition: "The subset of a model's parameters used to process a particular token. In a Mixture of Experts model, this includes shared components and the selected experts."
  },
  {
    term: "loss function",
    definition: "A numerical measure of how far a model prediction is from the expected answer. Training tries to reduce it."
  },
  {
    term: "cross entropy",
    definition: "A common loss function for classification and next token prediction. It increases the penalty when the model assigns low probability to the correct token."
  },
  {
    term: "softmax",
    definition: "A mathematical operation that turns a set of raw model scores into probabilities that add up to one."
  },
  {
    term: "prefill",
    definition: "The inference stage in which a model processes the input prompt before it begins generating a response."
  },
  {
    term: "decoding",
    definition: "The inference stage that selects and produces output tokens one at a time after the input has been processed."
  },
  {
    term: "KV cache",
    definition: "Stored attention key and value states from earlier tokens. It avoids recomputing the whole prior sequence for every new generated token."
  },
  {
    term: "prompt caching",
    definition: "A provider optimization that can reuse processing for an identical stable prompt prefix across requests. It is separate from the model's internal KV cache."
  },
  {
    term: "serving system",
    definition: "The runtime software and infrastructure that loads a trained model, schedules requests, manages memory, performs inference, and returns results to applications."
  },
  {
    term: "temperature",
    definition: "A decoding setting that reshapes the next token probability distribution. Lower values usually concentrate probability on likely tokens, while higher values spread it more broadly."
  },
  {
    term: "top p",
    definition: "A sampling control that limits candidate tokens to the smallest set whose combined probability reaches a chosen threshold."
  },
  {
    term: "quantization",
    definition: "Representing model weights or activations with fewer bits to reduce memory use and sometimes improve inference speed, with a possible effect on model quality."
  },
  {
    term: "TTFT",
    definition: "Time to first token. The elapsed time between sending a request and receiving the first generated token."
  },
  {
    term: "ITL",
    definition: "Inter token latency. The time between consecutive generated tokens after a response has started."
  },
  {
    term: "TTLT",
    definition: "Time to last token. The total elapsed time between sending a request and receiving the completed generated response."
  },
  {
    term: "LLM API",
    definition: "A network interface that lets an application send a model request and receive generated output, usage, and operational metadata from a model provider."
  },
  {
    term: "SDK",
    definition: "Software Development Kit. A library maintained by the provider that makes it easier for application code to call that provider's API."
  },
  {
    term: "structured output",
    definition: "Model output constrained to a defined data shape so application code can parse and validate fields instead of interpreting free form text."
  },
  {
    term: "LangChain",
    definition: "An application framework that provides common interfaces for model providers, messages, structured output, tools, retrieval components, and agent workflows."
  },
  {
    term: "tool binding",
    definition: "Supplying tool definitions to a model so it can propose a tool call. Binding exposes the allowed schemas but does not execute the tools."
  },
  {
    term: "authorization",
    definition: "The application check that determines whether the authenticated user or service is permitted to access data or perform an action."
  },
  {
    term: "trace identifier",
    definition: "A unique value attached to one application run so related model calls, tool calls, measurements, and errors can be followed together."
  },
  {
    term: "schema",
    definition: "A formal description of the fields, types, and allowed values in a data structure. It lets application code validate a model's structured result."
  },
  {
    term: "idempotency",
    definition: "A property of an operation where repeating the same approved request does not create an additional side effect."
  },
  {
    term: "provenance",
    definition: "Information about where data came from, how it was produced, and which version or source supplied it."
  },
  {
    term: "deterministic code",
    definition: "Application code that follows rules written by engineers. Given the same input and state, it follows the same defined path instead of asking a model to choose the next step."
  },
  {
    term: "agent",
    definition: "An LLM application in which a model can propose the next action from a bounded set while application code controls permissions, execution, state, and stopping conditions."
  },
  {
    term: "grounding",
    definition: "Basing a model response on trusted, relevant evidence supplied at request time instead of relying only on the model's learned patterns."
  },
  {
    term: "prompt engineering",
    definition: "Designing and testing the instructions and inputs supplied to a model for a specific application task."
  },
  {
    term: "system message",
    definition: "An application controlled message used to establish model behavior and task rules for a request."
  },
  {
    term: "assistant prefill",
    definition: "Provider supported text placed at the beginning of an assistant response so the model continues from that starting text. Support and behavior vary by provider."
  },
  {
    term: "role prompting",
    definition: "Giving a model a functional perspective for a task, such as support request classifier, before defining its concrete responsibilities."
  },
  {
    term: "prompt pattern",
    definition: "A reusable structure for expressing a recurring model task, such as a template, a set of examples, or a decomposition instruction."
  },
  {
    term: "meta prompting",
    definition: "Using a language model to draft, revise, or critique a prompt that will be used for another model task."
  },
  {
    term: "in context learning",
    definition: "A model adapting its behavior from instructions or examples in the current request without changing its trained parameters."
  },
  {
    term: "zero shot",
    definition: "Performing a task from instructions without including a completed example in the model request."
  },
  {
    term: "few shot",
    definition: "Including a small number of completed demonstrations in a model request to show the desired task behavior."
  },
  {
    term: "reasoning model",
    definition: "A model optimized to spend additional inference work on tasks that benefit from planning, comparison, or multiple dependent steps."
  },
  {
    term: "JSON Schema",
    definition: "A standard vocabulary for describing the required fields, types, and constraints of JSON data."
  },
  {
    term: "nullable",
    definition: "A data field that may explicitly contain a null value instead of a value of its normal type."
  },
  {
    term: "Pydantic",
    definition: "A Python library that validates external data against typed models and reports contract errors."
  },
  {
    term: "context engineering",
    definition: "Selecting, organizing, budgeting, and governing the information made available to a model for one operation."
  },
  {
    term: "context budget",
    definition: "An application limit for how many input tokens may be spent across instructions, user input, history, examples, and evidence."
  },
  {
    term: "output reserve",
    definition: "Context window capacity deliberately kept available for the model response before input components are added."
  },
  {
    term: "lost in the middle",
    definition: "An observed tendency for some models to use information near the beginning or end of a long input more effectively than information surrounded by many other items. The effect varies by model and task."
  },
  {
    term: "context compression",
    definition: "Reducing the size of supplied information through selection, deduplication, extraction, truncation, or summarization while attempting to preserve what the task needs."
  },
  {
    term: "conversation history",
    definition: "Earlier user and assistant turns that an application may select and supply again as runtime context for a new request."
  },
  {
    term: "long term memory",
    definition: "Information stored outside a model request so it can be retrieved and supplied during a later session under explicit access and retention rules."
  },
  {
    term: "episodic memory",
    definition: "Stored representations of specific earlier interactions that an application may retrieve when they are relevant to a new request."
  },
  {
    term: "prompt injection",
    definition: "Untrusted text attempting to override the intended task or cause behavior outside the application's instructions and permissions."
  },
  {
    term: "trust boundary",
    definition: "A boundary between components or data sources with different authority, access, or validation requirements."
  },
  {
    term: "least privilege",
    definition: "Giving a component only the data and capabilities required for its current responsibility."
  },
  {
    term: "deterministic grader",
    definition: "Code that scores an observed result with explicit, repeatable checks such as exact values, required evidence, or numeric limits."
  },
  {
    term: "model grader",
    definition: "A separate model call that applies an evaluation rubric to an output when the quality cannot be measured with simple code alone."
  },
  {
    term: "held out",
    definition: "Evaluation cases reserved until choices are fixed so they provide a less biased check of whether a change generalizes."
  },
  {
    term: "test leakage",
    definition: "Using information from reserved evaluation cases during development in a way that makes the reported result less trustworthy."
  }
];
