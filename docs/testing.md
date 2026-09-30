# Testing & Quality Assurance Strategy

## 🧪 Test Suite Structure

Automated testing covers the entire stack using `pytest` for backend/ML and component checks for frontend.

### 1. Backend & API Tests
- `tests/test_health.py`: Verifies `/api/health` status, response schema, and latency.
- `tests/test_preprocessing.py`: Validates grayscale conversion, inversion, thresholding, and padding shapes.
- `tests/test_segmentation.py`: Tests single-digit, multi-digit contour extraction, overlapping boxes, and left-to-right sorting.
- `tests/test_inference.py`: Evaluates CNN model output shapes, range $[0.0, 1.0]$, and argmax sanity on sample digits.
- `tests/test_api_endpoints.py`: Tests `/api/predict`, upload validation, bad image inputs, and SQLite history persistence.

### 2. Manual Test Matrix
- Single digits: `0`, `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9`
- Multi-digit sequences: `12`, `23`, `45`, `123`, `23679`, `90817`, `10000`, `11111`
- Edge cases: Blank canvas, high noise webcam background, extreme stroke widths, rotated handwriting.
