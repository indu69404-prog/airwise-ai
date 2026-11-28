import logging
from fastapi import APIRouter, HTTPException, status
from app.models.schemas import IndoorAnalysisRequest, IndoorAnalysisResponse
from app.services.indoor_service import generate_indoor_recommendations

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indoor", tags=["Indoor Air Quality Assistant"])


@router.post("/recommendations", response_model=IndoorAnalysisResponse)
async def get_indoor_recommendations(req: IndoorAnalysisRequest):
    """
    Generate contextual, interactive indoor air quality recommendations,
    ventilation decisions conditioned on outdoor air telemetry, source evaluations,
    filtration/CADR sizing, dust reduction, and practical low-cost improvements.
    """
    try:
        analysis = await generate_indoor_recommendations(req)
        return analysis
    except Exception as e:
        logger.error(f"Error generating indoor air recommendations: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while generating indoor air recommendations. Please try again."
        )
