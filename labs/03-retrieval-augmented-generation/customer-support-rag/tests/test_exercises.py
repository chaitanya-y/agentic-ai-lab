"""Reference checks. The starter command checks the learner's selected function."""

import importlib

import pytest

from practice.checks import check


@pytest.mark.parametrize("number", range(1, 10), ids=[f"exercise_{n:02}" for n in range(1, 10)])
def test_reference_exercise(number):
    answers = importlib.import_module("practice.answers")
    check(number, vars(answers))
