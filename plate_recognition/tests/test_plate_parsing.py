import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np


sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from api import _plate_parts, _plate_suggestion, _select_primary_plate
from detect import (
    _layout_consensus_result,
    _normalized_whole_crop_candidate,
    extract_layout_hint,
    read_detection_with_consensus,
)


def _attempt(value: str, confidence: float) -> dict:
    return {
        "variant": "test",
        "text": value,
        "value": value,
        "confidence": confidence,
    }


def _structured_plate(letter_confidence: float = 0.147) -> dict:
    values = {
        "two_digit": ("92", 0.998),
        "letter": ("ه", letter_confidence),
        "three_digit": ("285", 0.8087),
        "city_code": ("40", 0.9601),
    }
    segments = {
        name: {
            "value": value,
            "confidence": confidence,
            "support": 1,
            "reliable": confidence >= 0.30,
            "attempts": [_attempt(value, confidence)],
        }
        for name, (value, confidence) in values.items()
    }
    return {
        "text": "",
        "normalized_text": "",
        "status": "needs_review",
        "is_valid": False,
        "ocr_confidence": 0.5,
        "segments": segments,
    }


class PlateParsingTests(unittest.TestCase):
    def test_extracts_iranian_layout_from_rtl_easyocr_text(self):
        hint = extract_layout_hint({
            "raw": [{"text": "285040 5 92", "confidence": 0.9024}],
        })

        self.assertEqual(
            {
                "two_digit": "92",
                "letter": "ه",
                "three_digit": "285",
                "city_code": "40",
            },
            {key: hint[key] for key in ("two_digit", "letter", "three_digit", "city_code")},
        )

    def test_layout_consensus_rejects_weak_segment_support(self):
        hint = {
            "two_digit": "92",
            "letter": "ه",
            "three_digit": "285",
            "city_code": "40",
            "confidence": 0.90,
        }

        result = _layout_consensus_result(
            _structured_plate(letter_confidence=0.01),
            hint,
            {"raw": []},
        )

        self.assertIsNone(result)

    def test_layout_consensus_aligns_output_and_segments(self):
        hint = {
            "two_digit": "92",
            "letter": "ه",
            "three_digit": "285",
            "city_code": "40",
            "confidence": 0.9024,
        }

        result = _layout_consensus_result(
            _structured_plate(),
            hint,
            {"raw": []},
            min_layout_confidence=0.75,
        )

        self.assertTrue(result["is_valid"])
        self.assertEqual("92ه285-40", result["normalized_text"])
        self.assertEqual("ه", result["segments"]["letter"]["value"])
        self.assertEqual("285", result["segments"]["three_digit"]["value"])

    def test_invalid_result_never_produces_form_parts(self):
        self.assertIsNone(_plate_parts({
            "is_valid": False,
            "normalized_text": "92ه285-40",
        }))


    def test_invalid_complete_result_is_exposed_only_as_suggestion(self):
        suggestion = _plate_suggestion({
            "is_valid": False,
            "normalized_text": "92ب285-40",
            "ocr_confidence": 0.71,
            "validation_reason": "single_crop_without_consensus",
        })

        self.assertIsNotNone(suggestion)
        self.assertFalse(suggestion["can_autofill"])
        self.assertEqual(1.0, suggestion["completeness"])
        self.assertEqual("92", suggestion["fields"]["two_digit"])
        self.assertEqual("ب", suggestion["fields"]["letter"])
        self.assertEqual("285", suggestion["fields"]["three_digit"])
        self.assertEqual("40", suggestion["fields"]["city_code"])

    def test_partial_digits_do_not_create_a_complete_plate(self):
        self.assertEqual("", _normalized_whole_crop_candidate("12 ب 345"))
        self.assertEqual("", _normalized_whole_crop_candidate("12 ب 345 6"))
        self.assertEqual(
            "12ب345-67",
            _normalized_whole_crop_candidate("12 ب 345 67"),
        )

    def test_valid_plate_is_primary_even_when_it_is_not_first(self):
        invalid = {
            "is_valid": False,
            "ocr_confidence": 0.99,
            "detection_confidence": 0.99,
            "suggestion": {"completeness": 1.0},
        }
        valid = {
            "is_valid": True,
            "ocr_confidence": 0.70,
            "detection_confidence": 0.70,
        }

        self.assertIs(valid, _select_primary_plate([invalid, valid]))

    @staticmethod
    def _ocr_result(value: str, confidence: float, is_valid: bool = True) -> dict:
        return {
            "text": value,
            "normalized_text": value,
            "status": "valid" if is_valid else "needs_review",
            "is_valid": is_valid,
            "ocr_confidence": confidence,
        }

    @patch("detect.read_plate")
    def test_two_matching_crops_allow_autofill(self, read_plate_mock):
        read_plate_mock.side_effect = [
            self._ocr_result("92ب285-40", 0.82),
            self._ocr_result("92ب285-40", 0.76),
        ]

        result, _ = read_detection_with_consensus(
            object(),
            np.zeros((120, 240, 3), dtype=np.uint8),
            (40, 40, 180, 75),
        )

        self.assertTrue(result["is_valid"])
        self.assertEqual("multi_crop_consensus", result["validation_reason"])
        self.assertEqual(2, result["crop_consensus_support"])
        self.assertEqual(2, len(result["recognition_attempts"]))

    @patch("detect.read_plate")
    def test_single_crop_result_cannot_autofill(self, read_plate_mock):
        read_plate_mock.side_effect = [
            self._ocr_result("92ب285-40", 0.91),
            self._ocr_result("", 0.10, is_valid=False),
            self._ocr_result("", 0.12, is_valid=False),
            self._ocr_result("", 0.09, is_valid=False),
        ]

        result, _ = read_detection_with_consensus(
            object(),
            np.zeros((120, 240, 3), dtype=np.uint8),
            (40, 40, 180, 75),
        )

        self.assertFalse(result["is_valid"])
        self.assertEqual("needs_review", result["status"])
        self.assertEqual(
            "single_crop_without_consensus",
            result["validation_reason"],
        )


if __name__ == "__main__":
    unittest.main()
