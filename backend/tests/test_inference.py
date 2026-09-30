import numpy as np
import pytest
from app.models.cnn_model import get_digit_model

def test_inference_engine_output():
    model = get_digit_model()
    assert model.is_loaded is True
    
    # Fake batch of 3 normalized digit tensors (28, 28, 1)
    batch = np.zeros((3, 28, 28, 1), dtype=np.float32)
    # Add simple patterns
    batch[0, 5:23, 13:15, 0] = 1.0  # Vertical bar ~ '1'
    batch[1, 13:15, 5:23, 0] = 1.0  # Horizontal bar
    
    results = model.predict_digit_batch(batch)
    assert len(results) == 3
    for r in results:
        assert "digit" in r
        assert 0 <= r["digit"] <= 9
        assert "confidence" in r
        assert 0.0 <= r["confidence"] <= 1.0
        assert "probabilities" in r
        assert len(r["probabilities"]) == 10
        # Check that probabilities sum to approximately 1.0
        assert 0.99 <= sum(r["probabilities"]) <= 1.01
