"""
CNN Model Inference Service & Explainable AI (XAI) Engine.
Loads the trained TensorFlow/Keras model and performs forward-pass inference.
Extracts genuine probability distributions across all 10 digit classes and
computes Grad-CAM convolutional activation heatmaps per digit.
"""

import os
import logging
import cv2
import numpy as np
import tensorflow as tf
from tensorflow import keras
from typing import List, Dict, Any, Tuple, Optional
from app.core.config import settings

logger = logging.getLogger("app.models.cnn_model")

class DigitCNNModel:
    _instance: Optional["DigitCNNModel"] = None
    _model: Optional[keras.Model] = None

    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path or settings.MODEL_PATH
        self.is_loaded = False
        self.load_model()

    @classmethod
    def get_instance(cls) -> "DigitCNNModel":
        if cls._instance is None:
            cls._instance = DigitCNNModel()
        return cls._instance

    def load_model(self) -> bool:
        """
        Loads the pre-trained .keras model from disk into memory.
        """
        if os.path.isfile(self.model_path):
            try:
                self._model = keras.models.load_model(self.model_path)
                self.is_loaded = True
                logger.info(f"Successfully loaded CNN model from: {self.model_path}")
                return True
            except Exception as e:
                logger.error(f"Failed to load CNN model from {self.model_path}: {e}")
                self.is_loaded = False
                return False
        else:
            logger.warning(f"CNN model file not found at {self.model_path}")
            self.is_loaded = False
            return False

    def predict_digit_batch(self, images: np.ndarray) -> List[Dict[str, Any]]:
        """
        Runs batch prediction on preprocessed normalized 28x28x1 image tensors.

        Args:
            images: np.ndarray of shape (N, 28, 28, 1) with values in range [0.0, 1.0]

        Returns:
            List of dicts containing:
                - digit: int (0-9)
                - confidence: float (0.0 to 1.0)
                - probabilities: List[float] (10 softmax probabilities)
                - is_uncertain: bool (if confidence < threshold)
        """
        if not self.is_loaded or self._model is None:
            if not self.load_model():
                raise RuntimeError("CNN model is not loaded. Please train the model first.")

        # Ensure correct shape
        if images.ndim == 3:
            images = np.expand_dims(images, -1)
        if images.ndim == 2:
            images = np.expand_dims(np.expand_dims(images, 0), -1)

        # Batch forward pass
        raw_predictions = self._model.predict(images, verbose=0)

        results = []
        for probs in raw_predictions:
            digit = int(np.argmax(probs))
            conf = float(probs[digit])
            prob_list = [float(p) for p in probs]
            
            results.append({
                "digit": digit,
                "confidence": round(conf, 4),
                "probabilities": [round(p, 4) for p in prob_list],
                "is_uncertain": bool(conf < 0.70)
            })

        return results

    def generate_gradcam(self, tensor_28x28x1: np.ndarray, class_idx: Optional[int] = None) -> Dict[str, np.ndarray]:
        """
        Computes Grad-CAM convolutional feature map activations for a single 28x28x1 digit.
        """
        if not self.is_loaded or self._model is None:
            self.load_model()

        last_conv = None
        for layer in reversed(self._model.layers):
            if isinstance(layer, keras.layers.Conv2D) or "conv" in layer.name.lower():
                last_conv = layer.name
                break

        if tensor_28x28x1.ndim == 3:
            input_tensor = tf.convert_to_tensor(np.expand_dims(tensor_28x28x1, axis=0), dtype=tf.float32)
        elif tensor_28x28x1.ndim == 2:
            input_tensor = tf.convert_to_tensor(np.expand_dims(np.expand_dims(tensor_28x28x1, axis=0), axis=-1), dtype=tf.float32)
        else:
            input_tensor = tf.convert_to_tensor(tensor_28x28x1, dtype=tf.float32)

        with tf.GradientTape() as tape:
            x = input_tensor
            conv_output = None
            for layer in self._model.layers:
                x = layer(x)
                if layer.name == last_conv:
                    conv_output = x
                    tape.watch(conv_output)
            preds = x
            if class_idx is None:
                class_idx = int(tf.argmax(preds[0]))
            loss = preds[:, class_idx]

        grads = tape.gradient(loss, conv_output)
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        conv_output_0 = conv_output[0]
        heatmap = conv_output_0 @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)

        # Normalize heatmap
        heatmap = tf.maximum(heatmap, 0)
        max_val = tf.math.reduce_max(heatmap)
        if max_val > 0:
            heatmap = heatmap / max_val
        heatmap_np = heatmap.numpy()

        # Resize to 28x28 and colorize
        heatmap_resized = cv2.resize(heatmap_np, (28, 28))
        heatmap_uint8 = np.uint8(255 * heatmap_resized)
        color_heatmap = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)

        # Base grayscale image as 3-channel
        gray_28 = np.uint8(tensor_28x28x1.squeeze() * 255)
        gray_bgr = cv2.cvtColor(gray_28, cv2.COLOR_GRAY2BGR)

        # Superimposed overlay
        overlay = cv2.addWeighted(gray_bgr, 0.55, color_heatmap, 0.45, 0)

        return {
            "heatmap": color_heatmap,
            "overlay": overlay,
            "class_idx": class_idx
        }

    def predict_single(self, image: np.ndarray) -> Dict[str, Any]:
        """
        Convenience method for predicting a single 28x28 preprocessed digit.
        """
        batch = np.expand_dims(image, 0)
        return self.predict_digit_batch(batch)[0]

# Singleton accessor
def get_digit_model() -> DigitCNNModel:
    return DigitCNNModel.get_instance()
