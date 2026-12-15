"""
Recognition Service Orchestrator & Explainable AI Engine.
Glues Preprocessing, Segmentation, CNN Inference, Grad-CAM Feature Attribution,
Confidence Analysis, Voice String Generation, and Database Persistence.
"""

import time
import logging
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.preprocessing.pipeline import PreprocessingPipeline
from app.preprocessing.segmentation import draw_digit_boxes
from app.preprocessing.image_loader import image_to_base64
from app.models.cnn_model import get_digit_model
from app.database.models import PredictionRecord
from app.schemas.prediction import PredictResponse, DigitResult

logger = logging.getLogger("app.services.recognition_service")

# Human-readable morphological feature explanations for each digit class
DIGIT_EXPLANATIONS = {
    0: "Activations concentrated around the continuous closed oval perimeter and central hollow.",
    1: "Activations concentrated along the dominant vertical stem and top ascender stroke.",
    2: "Activations concentrated on the top curved loop, diagonal spine, and horizontal base.",
    3: "Activations concentrated on the upper arc, central cusp/junction, and lower curved basin.",
    4: "Activations concentrated at the intersection of the vertical upright, horizontal bar, and downstroke.",
    5: "Activations concentrated on the top horizontal flag, vertical drop, and bottom rounded loop.",
    6: "Activations concentrated on the continuous descending spine and enclosed lower circular loop.",
    7: "Activations concentrated on the top horizontal stroke and sharp diagonal downstroke.",
    8: "Activations concentrated at the central crossing node and dual upper/lower symmetric loops.",
    9: "Activations concentrated on the upper closed circular loop and descending vertical/curved stem."
}

class RecognitionService:
    def __init__(self):
        self.pipeline = PreprocessingPipeline()
        self.model = get_digit_model()

    def process_and_predict(
        self,
        image_input: Any,
        input_type: str = "DRAWING",
        db: Optional[Session] = None
    ) -> PredictResponse:
        """
        Executes end-to-end recognition pipeline with per-digit Grad-CAM explainability.
        """
        start_time = time.perf_counter()
        input_type_upper = input_type.upper()

        # 1. Run Preprocessing and Multi-digit Segmentation
        prep_results = self.pipeline.process_image(image_input, input_type=input_type_upper)
        tensors = prep_results["segmented_tensors"]
        digit_count = prep_results["digit_count"]
        bboxes = prep_results["bounding_boxes"]
        previews = prep_results["digit_previews"]
        original_crops = prep_results.get("original_crops", [])
        debug_visuals = prep_results["debug_visuals"]
        segmented_digits = prep_results.get("segmented_digits", [])
        image_bgr = prep_results.get("image_bgr")

        # Handle empty/blank cases gracefully
        if digit_count == 0:
            elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)
            return PredictResponse(
                recognized_number="",
                digit_count=0,
                digits=[],
                average_confidence=0.0,
                has_low_confidence=True,
                input_type=input_type_upper,
                processing_time_ms=elapsed_ms,
                debug_visuals=debug_visuals,
                voice_text="No handwritten digit was detected in the input."
            )

        # Sanity check for implausible noise flood (> 25 fragmented components)
        if digit_count > 25:
            elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)
            return PredictResponse(
                recognized_number="",
                digit_count=0,
                digits=[],
                average_confidence=0.0,
                has_low_confidence=True,
                input_type=input_type_upper,
                processing_time_ms=elapsed_ms,
                debug_visuals=debug_visuals,
                voice_text="Unable to isolate the handwritten number. Please reposition the paper steadily inside the guide box."
            )

        # 2. Run CNN Model Inference on segmented digit tensors
        raw_predictions = self.model.predict_digit_batch(tensors)

        # 3. Assemble Multi-Digit String & Per-Digit Explainability
        digit_results = []
        recognized_chars = []
        total_confidence = 0.0
        has_uncertain_digit = False

        for i, pred in enumerate(raw_predictions):
            digit_val = pred["digit"]
            conf = pred["confidence"]
            probs = pred["probabilities"]
            is_uncertain = pred["is_uncertain"]

            if is_uncertain:
                has_uncertain_digit = True

            recognized_chars.append(str(digit_val))
            total_confidence += conf

            # Compute Grad-CAM for this individual digit tensor
            gradcam_heatmap_b64 = None
            gradcam_overlay_b64 = None
            explanation_text = DIGIT_EXPLANATIONS.get(digit_val, "Salient stroke features match trained digit representations.")

            try:
                tensor_i = tensors[i]
                cam_res = self.model.generate_gradcam(tensor_i, class_idx=digit_val)
                gradcam_heatmap_b64 = image_to_base64(cam_res["heatmap"])
                gradcam_overlay_b64 = image_to_base64(cam_res["overlay"])
            except Exception as cam_err:
                logger.warning(f"Grad-CAM generation failed for digit #{i+1}: {cam_err}")

            digit_results.append(DigitResult(
                digit=digit_val,
                confidence=conf,
                probabilities=probs,
                bounding_box=list(bboxes[i]) if i < len(bboxes) else None,
                preview=previews[i] if i < len(previews) else None,
                original_crop=original_crops[i] if i < len(original_crops) else None,
                gradcam_heatmap=gradcam_heatmap_b64,
                gradcam_overlay=gradcam_overlay_b64,
                explanation=explanation_text,
                is_uncertain=is_uncertain
            ))

        recognized_number = "".join(recognized_chars)
        avg_confidence = round(total_confidence / float(digit_count), 4)
        elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)

        # 4. Generate Voice Synthesis Text
        spoken_number = recognized_number.lstrip("0") or "0"
        if digit_count == 1:
            voice_text = f"The recognized digit is {spoken_number}."
        else:
            voice_text = f"The recognized number is {spoken_number}."

        # 5. Update Annotated Visual with Predicted Labels (e.g. "BOX #1 (1)")
        if image_bgr is not None and segmented_digits:
            annotated_with_labels = draw_digit_boxes(image_bgr, segmented_digits, predicted_labels=recognized_chars)
            debug_visuals["annotated"] = image_to_base64(annotated_with_labels)

        # 6. Save Record into SQLite Database if session provided
        if db is not None:
            try:
                record = PredictionRecord(
                    input_type=input_type.upper(),
                    recognized_number=recognized_number,
                    digit_count=digit_count,
                    average_confidence=avg_confidence,
                    per_digit_data=[d.model_dump() for d in digit_results],
                    has_low_confidence=1 if has_uncertain_digit else 0,
                    processing_time_ms=elapsed_ms,
                    image_preview=debug_visuals.get("annotated")
                )
                db.add(record)
                db.commit()
            except Exception as e:
                logger.error(f"Failed to persist prediction in SQLite: {e}")
                db.rollback()

        return PredictResponse(
            recognized_number=recognized_number,
            digit_count=digit_count,
            digits=digit_results,
            average_confidence=avg_confidence,
            has_low_confidence=has_uncertain_digit,
            input_type=input_type.upper(),
            processing_time_ms=elapsed_ms,
            debug_visuals=debug_visuals,
            voice_text=voice_text
        )

_recognition_service = None

def get_recognition_service() -> RecognitionService:
    global _recognition_service
    if _recognition_service is None:
        _recognition_service = RecognitionService()
    return _recognition_service
