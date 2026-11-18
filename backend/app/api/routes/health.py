from fastapi import APIRouter
from app.core.config import settings
from app.models.schemas import HealthResponse, SystemStatusResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def check_health():
    return HealthResponse(
        status="healthy",
        version=settings.VERSION,
        project=settings.PROJECT_NAME,
        environment=settings.ENVIRONMENT,
        gemini_configured=bool(settings.GEMINI_API_KEY)
    )


@router.get("/status", response_model=SystemStatusResponse)
async def get_system_status():
    return SystemStatusResponse(
        status="operational",
        service="AirWise AI Core Engine",
        features=[
            "Live Air Quality Monitoring (US & European AQI)",
            "Personalized AI Health Guidance",
            "Smart Daily Routine Scheduling",
            "Indoor Air Quality Diagnostics",
            "Eco-Transit Impact Analysis",
            "Real-time Gemini AI Conversational Assistant"
        ],
        apis={
            "air_quality": "Open-Meteo Air Quality API",
            "geocoding": "Open-Meteo Geocoding API",
            "generative_ai": f"Google Gemini ({settings.GEMINI_MODEL})"
        }
    )
