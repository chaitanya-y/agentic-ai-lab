"""Worked answers are the reference functions; inspect their named source files."""

from support_rag.documents import chunk_document
from support_rag.evaluation import evidence_recall
from support_rag.generation import citation_ids, has_evidence
from support_rag.ingestion import should_apply
from support_rag.retrieval import can_access, cosine_similarity, reciprocal_rank_fusion
from support_rag.scale import vector_bytes

if __name__ == "__main__":
    from checks import main
    main(globals())
