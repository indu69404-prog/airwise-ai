import logging
from fastapi import APIRouter, HTTPException, status
from app.models.schemas import GreenMobilityRequest, GreenMobilityResponse
from app.services.mobility_service import generate_green_mobility_advice

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/mobility", tags=["Green Mobility Advisor"])


@router.post("/recommendations", response_model=GreenMobilityResponse)
async def get_mobility_recommendations(req: GreenMobilityRequest):
    """
    Generate contextual, evidence-grounded green mobility suggestions,
    transit comparisons, carbon footprint vs personal exposure modeling,
    active travel safety criteria, and practical carpooling/transit advice.
    """
    try:
        advice = await generate_green_mobility_advice(req)
        return advice
    except Exception as e:
        logger.error(f"Error generating green mobility advice: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while generating green mobility recommendations. Please try again."
        )
