from pydantic import BaseModel
from typing import Dict, Any, Optional

class HealthResponse(BaseModel):
    status: str
    project: str
    version: str
    model_loaded: bool
    details: Optional[Dict[str, Any]] = None
