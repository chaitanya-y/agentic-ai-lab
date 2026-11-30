"""Load the synthetic corpus and retain provenance through chunking."""

import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "data"


def load_documents(path=DATA / "documents.json"):
    return json.loads(Path(path).read_text())


def chunk_document(document, max_words=80, overlap=12):
    """Split on word boundaries; production parsers should preserve sections too."""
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
    return chunks


def load_chunks():
    return [chunk for doc in load_documents() for chunk in chunk_document(doc)]


def load_pdf(path, metadata):
    """Optional text extraction only: an image-only PDF requires a separate OCR step."""
    from pypdf import PdfReader
    reader = PdfReader(path)
    if len(reader.pages) > 100:
        raise ValueError("Lab PDF limit is 100 pages")
    text = "\n\n".join(page.extract_text() or "" for page in reader.pages)
    if not text.strip():
        raise ValueError("Quarantine empty PDF extraction: OCR or manual transcription is required")
    return {**metadata, "text": text, "source": str(path)}
