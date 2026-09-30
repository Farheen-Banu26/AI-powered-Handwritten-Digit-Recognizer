# Machine Learning Pipeline & Computer Vision Strategy

## 🧠 Model Architecture

The deep learning engine employs a Convolutional Neural Network (CNN) specifically optimized for handwritten numeral classification under diverse writing styles, thicknesses, and slant variations:

- **Input Layer**: `(28, 28, 1)` Grayscale image normalized to $[0.0, 1.0]$.
- **Conv Block 1**: `Conv2D(32, (3, 3), activation='relu')` + `BatchNormalization()` + `Conv2D(32, (3, 3), activation='relu')` + `MaxPooling2D((2, 2))` + `Dropout(0.25)`
- **Conv Block 2**: `Conv2D(64, (3, 3), activation='relu')` + `BatchNormalization()` + `Conv2D(64, (3, 3), activation='relu')` + `MaxPooling2D((2, 2))` + `Dropout(0.25)`
- **Dense Layers**: `Flatten()` + `Dense(128, activation='relu')` + `BatchNormalization()` + `Dropout(0.5)` + `Dense(10, activation='softmax')`

## 🔄 Segmentation & Preprocessing Pipeline

```
Raw Image (RGB/RGBA)
        │
        ▼
Grayscale Conversion + Gaussian Blur / Bilateral Filter
        │
        ▼
Binarization (Otsu Thresholding + Dynamic Inversion)
        │
        ▼
Morphological Dilation/Closing (Connecting broken strokes)
        │
        ▼
Contour Detection (`cv2.findContours`)
        │
        ▼
Noise Filtering (Min Area, Aspect Ratio validation)
        │
        ▼
Bounding Box Extraction & Horizontal Left-to-Right Sort ($X_{min}$)
        │
        ▼
Individual Digit Extraction + Aspect Ratio Normalization (Padded to 20x20 inside 28x28 box centered by Mass)
        │
        ▼
CNN Inference Batch -> Probability Array [P0..P9]
        │
        ▼
Number Reconstruction (e.g. ['2', '3', '6', '7', '9'] -> "23679")
```
