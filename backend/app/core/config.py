import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "Advanced Handwritten Number Recognition"
    API_V1_STR: str = "/api"
    VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    # CORS
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "*"
    ]
    
    # Directories
    # __file__ is in backend/app/core/config.py -> base_dir is project root (3 levels up)
    ROOT_DIR: str = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    BASE_DIR: str = ROOT_DIR
    UPLOAD_DIR: str = os.path.join(ROOT_DIR, "uploads")
    RESULTS_DIR: str = os.path.join(ROOT_DIR, "results")
    MODEL_PATH: str = os.path.join(ROOT_DIR, "ml", "models", "digit_cnn_model.keras")
    
    # SQLite Database
    DB_FILE_PATH: str = os.path.join(ROOT_DIR, "backend", "history.db").replace("\\", "/")
    DATABASE_URL: str = f"sqlite:///{DB_FILE_PATH}"

    # Inference & Confidence Settings
    CONFIDENCE_THRESHOLD: float = 0.70
    MIN_CONTOUR_AREA: int = 45
    TOUCHING_DIGIT_ASPECT_RATIO_THRESHOLD: float = 1.30

    model_config = SettingsConfigDict(case_sensitive=True)

settings = Settings()
