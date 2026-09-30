# System Architecture

## 🏛️ High-Level Overview

The **Advanced Handwritten Number Recognition System** is structured into a modern full-stack decoupled architecture designed for high throughput, sub-second latency, and maximum modularity.

```
+-------------------------------------------------------------+
|                      React + Vite UI                        |
|                                                             |
|  [ Drawing Canvas ]   [ Upload Box ]   [ Live Webcam Feed ] |
|            │                 │                  │           |
|            └─────────────────┼──────────────────┘           |
|                              ▼                              |
|                   Axios API Service Client                  |
+──────────────────────────────┬──────────────────────────────+
                               │ HTTP REST (JSON / Multipart)
                               ▼
+─────────────────────────────────────────────────────────────+
|                       FastAPI Backend                       |
|                                                             |
| 1. API Routing Layer (/api/health, /api/predict, /history)  |
| 2. CV Preprocessing Engine                                  |
|    - Illumination & Noise Filtering                         |
|    - Otsu / Adaptive Thresholding                           |
|    - Contour & Connected Component Digit Segmentation       |
|    - Spatial Sorting (Left-to-Right by Bounding Box X)      |
|    - Aspect-Ratio Preserving Normalization (28x28)          |
| 3. CNN Inference Engine                                     |
|    - TensorFlow / Keras Softmax Probability Extraction      |
|    - Per-digit Confidence & Uncertainty Marking (<70%)       |
| 4. Multi-digit Number Assembly & Metadata Calculation       |
| 5. SQLite Persistence Engine (Predictions & History)        |
+──────────────────────────────┬──────────────────────────────+
                               │
                               ▼
+─────────────────────────────────────────────────────────────+
|                    SQLite Database Store                    |
| (Records: ID, Timestamp, Input Type, Recognized Number,     |
|  Probabilities, Latency, Image References)                  |
+-------------------------------------------------------------+
```

## 🔌 API Contract Summary

- `GET /api/health`: Health status, version, and hardware accelerator check.
- `POST /api/predict`: Core prediction endpoint accepting Base64 image payload or multipart form data.
- `POST /api/predict/upload`: Upload file endpoint for raw image files (PNG/JPG/WEBP).
- `POST /api/predict/webcam`: Optimized webcam frame endpoint.
- `GET /api/history`: Fetch historic recognition entries with pagination.
- `DELETE /api/history/{id}`: Purge individual history entry.
- `DELETE /api/history`: Clear all history records.
