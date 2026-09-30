# Advanced Handwritten Number Recognition System

An end-to-end, production-grade AI/Computer Vision system for recognizing single and multi-digit handwritten numbers (e.g., `8`, `23679`) from digital canvas drawings, uploaded images, and live webcam captures with per-digit confidence analysis and voice synthesis.

---

## 🌟 Key Features

- **Multi-Digit & Single-Digit Recognition**: Real-time left-to-right contour-based digit segmentation and spatial sorting.
- **Three Input Modes**:
  - 🎨 **Digital Drawing Canvas**: Responsive drawing pad with touch and stroke controls.
  - 📁 **Image Upload**: Upload and preprocess PNG, JPG, JPEG, and WEBP handwritten images.
  - 📷 **Live Webcam Capture**: Real-time camera feed with guide overlay and one-click capture.
- **Deep Learning Inference**: Custom CNN architecture trained for high-accuracy digit classification with softmax probability distribution.
- **Confidence & Uncertainty Handling**: Per-digit confidence scoring and low-confidence warnings.
- **Speech Synthesis**: Web Speech API integration for audible recognition feedback.
- **History & Logging**: SQLite database persistence of recognition history, processing latencies, and metadata.
- **Modern Dashboard UI**: Clean React + Vite dashboard with responsive design and Recharts analytics.

---

## 🏗️ System Architecture

```
Frontend (React + Vite + Tailwind/CSS)
   │
   │ REST API (JSON / Multipart)
   ▼
FastAPI Backend
   ├── Image Preprocessing (Grayscale, Denoising, Adaptive/Otsu Thresholding)
   ├── Digit Segmentation (Contour Detection, Spatial Sorting L→R)
   ├── CNN Inference (TensorFlow/Keras Probabilities)
   ├── Confidence & Result Assembly
   └── SQLite Database History
```

---

## 📂 Project Structure

```
handwritten_digit_recognition/
├── backend/                  # FastAPI REST API
│   ├── app/
│   │   ├── api/              # API endpoints & route handlers
│   │   ├── core/             # Configuration & logging
│   │   ├── database/         # SQLite models & session
│   │   ├── models/           # CNN loader & inference wrappers
│   │   ├── preprocessing/    # OpenCV filtering, segmentation, normalization
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/         # Business logic & recognition orchestration
│   │   └── main.py           # Application entry point
│   ├── tests/                # Pytest test suite
│   ├── requirements.txt
│   └── README.md
├── frontend/                 # React + Vite Frontend
│   ├── src/
│   │   ├── components/       # Canvas, Webcam, History, Chart components
│   │   ├── pages/            # Dashboard and Recognition views
│   │   ├── services/         # Axios API client
│   │   ├── hooks/            # Speech, camera, canvas hooks
│   │   └── App.jsx
│   ├── package.json
│   └── README.md
├── ml/                       # Machine Learning training & evaluation
│   ├── data/                 # Datasets (MNIST, custom sets)
│   ├── training/             # Training scripts & hyperparameter configs
│   ├── models/               # Saved trained model artifacts (.keras / .h5)
│   ├── evaluation/           # Evaluation metrics, confusion matrix scripts
│   └── README.md
├── docs/                     # Comprehensive architecture and technical specs
│   ├── implementation-plan.md
│   ├── architecture.md
│   ├── ml_pipeline.md
│   └── testing.md
├── uploads/                  # Temporary image storage
├── results/                  # Processed debug visuals
└── README.md
```

---

## 🚀 Quick Start

### 1. Backend Setup
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 📜 License
MIT License. Built for Final-Year Project Demonstration.
