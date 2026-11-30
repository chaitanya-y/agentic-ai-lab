"""BM25, exact cosine search, rank fusion, and authorization before ranking."""

from collections import Counter
import hashlib
import math
import re

STOPWORDS = set("a an the is are was were what how do does i my to of for and in on it can with me please".split())


def tokens(text):
    return [word for word in re.findall(r"[a-z0-9]+", text.lower()) if word not in STOPWORDS]


def can_access(metadata, tenant, roles):
    """Roles are any-of grants. Missing identity or ACL denies access."""
    return bool(tenant and metadata.get("tenant") == tenant
                and set(metadata.get("roles", [])) & set(roles))


def cosine_similarity(left, right):
    if not left or len(left) != len(right):
        raise ValueError("Vectors need the same nonzero dimension; do not mix embedding models")
    if not all(math.isfinite(value) for value in [*left, *right]):
        raise ValueError("Vector values must be finite")
    denominator = math.sqrt(sum(x * x for x in left) * sum(x * x for x in right))
    if not denominator:
        raise ValueError("Cosine similarity is undefined for a zero vector")
    return sum(a * b for a, b in zip(left, right)) / denominator


def fixture_embeddings(texts, dimensions=256):
    """Deterministic hashed word counts: a test fixture, NOT semantic embeddings."""
    vectors = []
    for text in texts:
        vector = [0.0] * dimensions
        for word in tokens(text):
            index = int.from_bytes(hashlib.sha256(word.encode()).digest()[:4], "big") % dimensions
            vector[index] += 1
        vectors.append(vector)
    return vectors


def bm25_scores(query, chunks, k1=1.5, b=0.75):
    """A readable BM25 baseline; constants are examples, not universal settings."""
    documents = [Counter(tokens(chunk["text"])) for chunk in chunks]
    average = sum(sum(doc.values()) for doc in documents) / (len(documents) or 1)
    scores = []
    for doc in documents:
        score = 0.0
        for term in set(tokens(query)):
            frequency = doc[term]
            document_frequency = sum(term in other for other in documents)
            idf = math.log(1 + (len(documents) - document_frequency + 0.5) / (document_frequency + 0.5))
            norm = k1 * (1 - b + b * sum(doc.values()) / (average or 1))
            score += idf * frequency * (k1 + 1) / (frequency + norm)
        scores.append(score)
    return scores


def reciprocal_rank_fusion(rankings, k=60):
    """Fuse ranks, not incompatible raw BM25 and cosine scores."""
    if k < 1:
        raise ValueError("k must be positive")
    scores = Counter()
    for ranking in rankings:
        for rank, item_id in enumerate(dict.fromkeys(ranking), start=1):
            scores[item_id] += 1 / (k + rank)
    return sorted(scores, key=lambda item: (-scores[item], item))


def rerank(query, chunks):
    """Offline query-term coverage demo, NOT a neural cross-encoder."""
    wanted = set(tokens(query))
    return sorted(chunks, key=lambda chunk: -len(wanted & set(tokens(chunk["text"]))))


def retrieve(query, chunks, *, tenant="acme", roles=frozenset({"support"}),
             mode="keyword", top_k=3, embed=None):
    if mode not in {"keyword", "dense", "hybrid"} or not 1 <= top_k <= 20:
        raise ValueError("Use keyword/dense/hybrid and top_k between 1 and 20")
    if not tokens(query):
        return []
    allowed = [c for c in chunks if can_access(c, tenant, roles)]
    if not allowed:
        return []
    keyword = bm25_scores(query, allowed)
    ranked = lambda scores: [allowed[i]["id"] for i in sorted(
        range(len(allowed)), key=lambda i: (-scores[i], allowed[i]["id"])) if scores[i] > 0]
    lexical_ids = ranked(keyword)
    if mode == "keyword":
        selected = lexical_ids
    else:
        embedder = embed or fixture_embeddings
        vectors = embedder([query, *(chunk["text"] for chunk in allowed)])
        if len(vectors) != len(allowed) + 1:
            raise ValueError("Embedding response count differs from input count")
        scores = [cosine_similarity(vectors[0], vector) if any(vector) else 0.0 for vector in vectors[1:]]
        # Hash collisions must not create evidence in the offline fixture.
        if embed is None:
            scores = [score if lexical > 0 else 0 for score, lexical in zip(scores, keyword)]
        dense_ids = ranked(scores)
        selected = dense_ids if mode == "dense" else reciprocal_rank_fusion([lexical_ids, dense_ids])
    by_id = {chunk["id"]: chunk for chunk in allowed}
    return [by_id[item] for item in selected[:top_k]]
