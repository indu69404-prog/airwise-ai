import logging
from fastapi import APIRouter, HTTPException, status
from app.models.schemas import SmartPlannerRequest, SmartPlannerResponse
from app.services.planner_service import generate_smart_routine_plan

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/planner", tags=["Smart Daily Routine Planner"])


@router.post("/generate", response_model=SmartPlannerResponse)
async def generate_routine_plan(req: SmartPlannerRequest):
    """
    Generate personalized daily activity routine, outdoor safety windows,
    indoor air alternatives, and clean transit suggestions grounded in real-time telemetry
    and diurnal atmospheric boundary layer dynamics.
    """
    try:
        plan = await generate_smart_routine_plan(req)
        return plan
    except Exception as e:
        logger.error(f"Error generating daily routine plan: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while generating your daily routine plan. Please try again."
        )
