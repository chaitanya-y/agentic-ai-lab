"""Payload arithmetic and a tiny routing experiment, never a scale benchmark."""


def vector_bytes(count, dimensions, bytes_per_value=4):
    if count < 0 or dimensions < 1 or bytes_per_value < 1:
        raise ValueError("count must be nonnegative; dimensions and bytes_per_value positive")
    return count * dimensions * bytes_per_value


def shard_demo():
    """Merge top-2 from three toy shards; omitted shards can hide the best match."""
    shards = [[("a", 0.8), ("b", 0.2)], [("c", 0.99), ("d", 0.1)], [("e", 0.9), ("f", 0.3)]]
    merge = lambda parts: [key for key, _ in sorted(
        [item for shard in parts for item in shard], key=lambda item: -item[1])[:2]]
    exact = merge(shards)
    full = merge([sorted(shard, key=lambda item: -item[1])[:2] for shard in shards])
    partial = merge(shards[:1])
    return {"simulation": True, "exact_top_ids": exact, "full_fanout_top_ids": full,
            "partial_fanout_top_ids": partial, "full_fanout_recall": len(set(full) & set(exact)) / 2,
            "partial_fanout_recall": len(set(partial) & set(exact)) / 2}
