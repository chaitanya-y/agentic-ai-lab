import importlib
from types import SimpleNamespace

import pytest


def api():
    try:
        return importlib.import_module("support_rag.providers")
    except ModuleNotFoundError:
        pytest.fail("Implement explicit, bounded optional providers")


def test_hosted_calls_require_opt_in_before_client_creation(monkeypatch):
    monkeypatch.delenv("ALLOW_PAID_API_CALLS", raising=False)
    with pytest.raises(ValueError, match="ALLOW_PAID_API_CALLS"):
        api().generate_text("hello", "openai")
    with pytest.raises(ValueError, match="ALLOW_PAID_API_CALLS"):
        api().embed_texts(["hello"], "openai")


def test_embedding_batches_are_bounded_before_network():
    with pytest.raises(ValueError, match="32"):
        api().embed_texts(["hello"] * 33, "ollama")


def test_generation_prompt_is_bounded_before_network():
    with pytest.raises(ValueError, match="16000"):
        api().generate_text("x" * 16001, "ollama")


def test_cross_encoder_candidates_are_bounded_before_model_download():
    with pytest.raises(ValueError, match="20"):
        api().cross_encoder_rerank("query", [{"text": "x"}] * 21)


def test_missing_model_configuration_fails_clearly(monkeypatch):
    monkeypatch.delenv("GENERATION_MODEL", raising=False)
    with pytest.raises(ValueError, match="GENERATION_MODEL"):
        api().generate_text("hello", "ollama")


def test_ollama_disables_reasoning_for_small_generation_budget(monkeypatch):
    provider = pytest.importorskip("langchain_ollama")
    monkeypatch.setenv("GENERATION_MODEL", "qwen3:8b")

    class Chat:
        def __init__(self, **settings):
            assert settings.get("reasoning") is False, "The 500-token answer budget must not be consumed by thinking"

        def invoke(self, prompt):
            return SimpleNamespace(content="A grounded answer")

    monkeypatch.setattr(provider, "ChatOllama", Chat)
    assert api().generate_text("question with evidence", "ollama") == "A grounded answer"


def test_openai_does_not_force_unsupported_temperature(monkeypatch):
    provider = pytest.importorskip("langchain_openai")
    monkeypatch.setenv("ALLOW_PAID_API_CALLS", "true")
    monkeypatch.setenv("OPENAI_API_KEY", "not-a-real-key")
    monkeypatch.setenv("GENERATION_MODEL", "configured-reasoning-model")

    class Chat:
        def __init__(self, **settings):
            assert "temperature" not in settings, "Let the configured model use a compatible default"

        def invoke(self, prompt):
            return SimpleNamespace(content="A grounded answer")

    monkeypatch.setattr(provider, "ChatOpenAI", Chat)
    assert api().generate_text("question with evidence", "openai") == "A grounded answer"


def test_pdf_empty_extraction_is_quarantined(tmp_path):
    pypdf = pytest.importorskip("pypdf")
    path = tmp_path / "image-only.pdf"
    writer = pypdf.PdfWriter()
    writer.add_blank_page(width=100, height=100)
    writer.write(path)
    documents = importlib.import_module("support_rag.documents")
    assert hasattr(documents, "load_pdf"), "Implement load_pdf with an empty-extraction guard"
    with pytest.raises(ValueError, match="OCR"):
        documents.load_pdf(path, {"id": "scan", "version": 1})
