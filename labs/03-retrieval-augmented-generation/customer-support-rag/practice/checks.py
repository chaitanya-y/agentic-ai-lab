"""Tiny learner checks, shared by starter and answer entrypoints."""

import argparse
import json
import sys

NAMES = ["has_evidence", "chunk_document", "cosine_similarity", "citation_ids", "evidence_recall",
         "reciprocal_rank_fusion", "should_apply", "can_access", "vector_bytes"]


def check(exercise, functions):
    function = functions[NAMES[exercise - 1]]
    if exercise == 1:
        result = [function([]), function([{"id": "warranty:1:0"}])]
        assert result == [False, True], "Expected empty/nonempty evidence -> [False, True]"
    elif exercise == 2:
        doc = {"id": "warranty", "version": 1, "text": "one two three four five six",
               "tenant": "acme", "roles": ["support"], "source": "synthetic://warranty"}
        result = function(doc, max_words=4, overlap=1)
        assert [c["text"] for c in result] == ["one two three four", "four five six"], "Check overlap and final chunk"
        assert [c["id"] for c in result] == ["warranty:1:0", "warranty:1:1"], "Use document:version:chunk IDs"
        assert all(c["source"] == doc["source"] and c["tenant"] == "acme" and c["roles"] == ["support"] for c in result), "Preserve source and ACL"
    elif exercise == 3:
        result = function([1, 0], [1, 0])
        assert result == 1.0, "Aligned vectors have cosine 1"
        for left, right in [([1], [1, 0]), ([0, 0], [1, 0])]:
            try:
                function(left, right)
            except ValueError:
                continue
            raise AssertionError("Reject dimension mismatch and zero vectors")
    elif exercise == 4:
        result = function("Covered [warranty:1:0]. Again [warranty:1:0].")
        assert result == ["warranty:1:0"], "Return each bracketed ID once"
    elif exercise == 5:
        result = function({"warranty", "charging"}, ["warranty", "warranty"])
        assert result == 0.5, "One of two required sources is 0.5"
        assert function(set(), []) is None, "Empty reference evidence is not applicable"
    elif exercise == 6:
        result = function([["a", "b"], ["b", "c"]])
        assert result == ["b", "a", "c"], "Agreement makes b rank first"
    elif exercise == 7:
        result = [function(2, 1), function(2, 2), function(2, 3)]
        assert result == [False, False, True], "Only version 3 is newer than version 2"
    elif exercise == 8:
        acl = {"tenant": "a", "roles": ["support"]}
        result = [function(acl, "b", {"support"}), function(acl, "a", {"support"})]
        assert result == [False, True], "Tenant and role must both authorize access"
        assert function({}, "a", {"support"}) is False, "Missing ACL must deny"
    else:
        result = function(1_000_000_000, 768)
        assert result == 3_072_000_000_000, "float32 uses 4 bytes per dimension"
    return result


def main(functions):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--exercise", required=True, type=int, choices=range(1, 10))
    number = parser.parse_args().exercise
    try:
        result = check(number, functions)
    except (NotImplementedError, AssertionError, ValueError, TypeError, KeyError) as error:
        print(f"Exercise {number}: {error}", file=sys.stderr)
        raise SystemExit(1)
    print(json.dumps({"exercise": number, "function": NAMES[number - 1], "passed": True, "result": result}, indent=2))
