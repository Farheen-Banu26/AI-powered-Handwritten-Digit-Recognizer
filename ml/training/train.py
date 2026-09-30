"""
CNN Model Training Script for Handwritten Digit Recognition.
Trains a high-accuracy Convolutional Neural Network on the MNIST benchmark dataset
with real-time data augmentation to generalize to custom handwriting styles.
"""

import os
import json
import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from sklearn.metrics import classification_report, confusion_matrix

def build_model(input_shape=(28, 28, 1), num_classes=10):
    """
    Builds a robust, regularized CNN architecture for digit recognition.
    """
    model = keras.Sequential([
        # Block 1
        layers.Input(shape=input_shape),
        layers.Conv2D(32, kernel_size=(3, 3), padding='same', activation='relu'),
        layers.BatchNormalization(),
        layers.Conv2D(32, kernel_size=(3, 3), padding='same', activation='relu'),
        layers.BatchNormalization(),
        layers.MaxPooling2D(pool_size=(2, 2)),
        layers.Dropout(0.25),

        # Block 2
        layers.Conv2D(64, kernel_size=(3, 3), padding='same', activation='relu'),
        layers.BatchNormalization(),
        layers.Conv2D(64, kernel_size=(3, 3), padding='same', activation='relu'),
        layers.BatchNormalization(),
        layers.MaxPooling2D(pool_size=(2, 2)),
        layers.Dropout(0.25),

        # Fully Connected Head
        layers.Flatten(),
        layers.Dense(128, activation='relu'),
        layers.BatchNormalization(),
        layers.Dropout(0.4),
        layers.Dense(num_classes, activation='softmax', name='digit_probabilities')
    ])
    return model

def load_and_preprocess_data():
    """
    Loads MNIST, scales to [0, 1], reshapes to (28, 28, 1), and splits test into val/test.
    """
    print("[1/5] Loading MNIST dataset...")
    (x_train, y_train), (x_test_raw, y_test_raw) = keras.datasets.mnist.load_data()

    # Normalize to [0.0, 1.0]
    x_train = x_train.astype("float32") / 255.0
    x_test_raw = x_test_raw.astype("float32") / 255.0

    # Expand dimensions for channel
    x_train = np.expand_dims(x_train, -1)
    x_test_raw = np.expand_dims(x_test_raw, -1)

    # Split test set into Validation (5,000) and Test (5,000) to prevent data leakage
    x_val = x_test_raw[:5000]
    y_val = y_test_raw[:5000]
    x_test = x_test_raw[5000:]
    y_test = y_test_raw[5000:]

    # One-hot encode targets
    y_train_cat = keras.utils.to_categorical(y_train, 10)
    y_val_cat = keras.utils.to_categorical(y_val, 10)
    y_test_cat = keras.utils.to_categorical(y_test, 10)

    print(f"Data ready: Train={x_train.shape[0]}, Val={x_val.shape[0]}, Test={x_test.shape[0]}")
    return (x_train, y_train, y_train_cat), (x_val, y_val, y_val_cat), (x_test, y_test, y_test_cat)

def train_digit_model(epochs=12, batch_size=64):
    """
    Orchestrates training with data augmentation, early stopping, and metric exports.
    """
    (x_train, _, y_train_cat), (x_val, _, y_val_cat), (x_test, y_test, y_test_cat) = load_and_preprocess_data()

    print("[2/5] Setting up Data Augmentation generator...")
    datagen = keras.preprocessing.image.ImageDataGenerator(
        rotation_range=12,
        width_shift_range=0.1,
        height_shift_range=0.1,
        zoom_range=0.1,
        shear_range=0.1,
        fill_mode='nearest'
    )
    datagen.fit(x_train)

    print("[3/5] Compiling CNN Architecture...")
    model = build_model()
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=0.001),
        loss="categorical_crossentropy",
        metrics=["accuracy"]
    )
    model.summary()

    callbacks = [
        keras.callbacks.EarlyStopping(monitor='val_loss', patience=4, restore_best_weights=True, verbose=1),
        keras.callbacks.ReduceLROnPlateau(monitor='val_loss', factor=0.5, patience=2, min_lr=1e-5, verbose=1)
    ]

    print(f"[4/5] Training for {epochs} epochs...")
    train_flow = datagen.flow(x_train, y_train_cat, batch_size=batch_size)
    history = model.fit(
        train_flow,
        epochs=epochs,
        validation_data=(x_val, y_val_cat),
        callbacks=callbacks,
        verbose=1
    )

    print("[5/5] Evaluating model on unseen test set...")
    test_loss, test_acc = model.evaluate(x_test, y_test_cat, verbose=0)
    print(f"\n==========================================")
    print(f"   Final Test Accuracy: {test_acc * 100:.2f}%")
    print(f"   Final Test Loss:     {test_loss:.4f}")
    print(f"==========================================\n")

    # Generate predictions for classification report
    y_pred_probs = model.predict(x_test)
    y_pred = np.argmax(y_pred_probs, axis=1)

    cls_report = classification_report(y_test, y_pred, digits=4, output_dict=True)
    conf_matrix = confusion_matrix(y_test, y_pred).tolist()

    # Paths
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    models_dir = os.path.join(base_dir, "models")
    eval_dir = os.path.join(base_dir, "evaluation")
    os.makedirs(models_dir, exist_ok=True)
    os.makedirs(eval_dir, exist_ok=True)

    model_path = os.path.join(models_dir, "digit_cnn_model.keras")
    model.save(model_path)
    print(f"Saved trained model to: {model_path}")

    # Save metrics JSON
    metrics_path = os.path.join(eval_dir, "evaluation_metrics.json")
    with open(metrics_path, "w") as f:
        json.dump({
            "test_accuracy": float(test_acc),
            "test_loss": float(test_loss),
            "classification_report": cls_report,
            "confusion_matrix": conf_matrix
        }, f, indent=2)
    print(f"Saved evaluation metrics to: {metrics_path}")

    return model, test_acc

if __name__ == "__main__":
    train_digit_model()
