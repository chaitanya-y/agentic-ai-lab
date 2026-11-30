"""Explicit optional model calls. Clients are lazy; the offline path imports none."""

import os


def require_paid_opt_in():
    if os.getenv("ALLOW_PAID_API_CALLS", "false").lower() != "true":
        raise ValueError("Hosted calls require ALLOW_PAID_API_CALLS=true; these may incur charges")
    if not os.getenv("OPENAI_API_KEY"):
        raise ValueError("Set OPENAI_API_KEY before requesting hosted calls")


def model_name(setting):
    name = os.getenv(setting)
    if not name:
        raise ValueError(f"Set {setting} explicitly; generation, embedding, and evaluation models are separate")
    return name


def embed_texts(texts, provider):
    if not 1 <= len(texts) <= 32 or any(not text.strip() or len(text) > 4000 for text in texts):
        raise ValueError("Embed 1..32 nonempty texts, each at most 4000 characters")
    if provider == "openai":
        require_paid_opt_in()
        from langchain_openai import OpenAIEmbeddings
        model = OpenAIEmbeddings(model=model_name("EMBEDDING_MODEL"), request_timeout=30, max_retries=1, chunk_size=32)
    elif provider == "ollama":
        name = model_name("EMBEDDING_MODEL")
        from langchain_ollama import OllamaEmbeddings
        model = OllamaEmbeddings(model=name, base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
                                 client_kwargs={"timeout": 30})
    else:
        raise ValueError("Embedding provider must be openai or ollama")
    try:
        return model.embed_documents(texts)
    except Exception as error:
        raise RuntimeError(f"{provider} embeddings failed ({type(error).__name__}); check model, endpoint, and access") from None


def generate_text(prompt, provider):
    if not prompt.strip() or len(prompt) > 16000:
        raise ValueError("Generation prompt must contain 1..16000 characters")
    if provider == "openai":
        require_paid_opt_in()
        from langchain_openai import ChatOpenAI
        model = ChatOpenAI(model=model_name("GENERATION_MODEL"),
                           max_tokens=500, timeout=30, max_retries=1)
    elif provider == "ollama":
        name = model_name("GENERATION_MODEL")
        from langchain_ollama import ChatOllama
        model = ChatOllama(model=name, base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
                           temperature=0, reasoning=False, num_predict=500, client_kwargs={"timeout": 30})
    else:
        raise ValueError("Generation provider must be openai or ollama")
    try:
        content = model.invoke(prompt).content
        if not isinstance(content, str):
            raise ValueError("Expected a text response")
        return content
    except Exception as error:
        raise RuntimeError(f"{provider} generation failed ({type(error).__name__}); check model, endpoint, and access") from None


def cross_encoder_rerank(query, chunks):
    """Real query/passage cross-encoder; this explicit option may download a model."""
    if len(chunks) > 20 or len(query) > 4000:
        raise ValueError("Cross-encoder limit: 20 candidates and a 4000-character query")
    if not chunks:
        return []
    from sentence_transformers import CrossEncoder
    model = CrossEncoder(os.getenv("RERANK_MODEL", "cross-encoder/ms-marco-MiniLM-L6-v2"), max_length=512)
    scores = model.predict([(query, chunk["text"][:4000]) for chunk in chunks], batch_size=8, show_progress_bar=False)
    return [chunk for _, chunk in sorted(zip(scores, chunks), key=lambda pair: -float(pair[0]))]
