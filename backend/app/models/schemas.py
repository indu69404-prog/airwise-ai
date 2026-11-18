from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


class HealthResponse(BaseModel):
    status: str
    version: str
    project: str
    environment: str
    gemini_configured: bool


class SystemStatusResponse(BaseModel):
    status: str
    service: str
    features: List[str]
    apis: Dict[str, str]
