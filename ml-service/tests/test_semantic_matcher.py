"""Regression tests for semantic matching edge cases."""

import math
from unittest.mock import patch

from app.models.semantic_matcher import calculate_semantic_similarity


def test_blank_and_whitespace_inputs_return_zeros():
    for resume, jd in [("", "python developer"), ("resume text", "   "), ("", "")]:
        result = calculate_semantic_similarity(resume, jd, ["FastAPI"])
        assert result == {
            "semantic_match_pct": 0.0,
            "exact_match_pct": 0.0,
            "hidden_skills": [],
            "alternative_skills": {},
        }


def test_unrelated_text_returns_zero_without_inflated_boost():
    with patch("app.models.semantic_matcher.is_llm_available", return_value=False):
        result = calculate_semantic_similarity(
            "orchid gardening greenhouse soil watering",
            "kubernetes distributed consensus terraform",
            ["gardening"],
        )
    assert result["exact_match_pct"] == 0.0
    assert result["semantic_match_pct"] == 0.0
    assert result["alternative_skills"] == {}


def test_supported_synonym_mapping_is_bounded_and_finite():
    with patch("app.models.semantic_matcher.is_llm_available", return_value=False):
        result = calculate_semantic_similarity(
            "Built scalable services using FastAPI and Docker",
            "Experience with REST APIs and containerization required",
            ["FastAPI", "Docker"],
        )
    assert math.isfinite(result["exact_match_pct"])
    assert math.isfinite(result["semantic_match_pct"])
    assert 0.0 <= result["exact_match_pct"] <= 100.0
    assert 0.0 <= result["semantic_match_pct"] <= 100.0
    assert result["alternative_skills"].get("rest apis") == "fastapi"
    assert result["alternative_skills"].get("containerization") == "docker"


def test_internal_exception_falls_back_to_zero_scores():
    with patch("app.models.semantic_matcher.TfidfVectorizer", side_effect=ValueError("empty vocabulary")):
        result = calculate_semantic_similarity("some text", "other text", [])
    assert result == {
        "semantic_match_pct": 0.0,
        "exact_match_pct": 0.0,
        "hidden_skills": [],
        "alternative_skills": {},
    }
