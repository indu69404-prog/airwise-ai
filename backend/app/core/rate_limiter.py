import time
from typing import Dict, List
from fastapi import Request, HTTPException, status
import logging

logger = logging.getLogger(__name__)

class InMemoryRateLimiter:
    """
    Sliding window in-memory rate limiter to protect against quota exhaustion and spam.
    Tracks client IP request timestamps.
    """
    def __init__(self, max_requests: int = 30, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._history: Dict[str, List[float]] = {}

    def check_rate_limit(self, request: Request):
        client_ip = request.client.host if request.client else "127.0.0.1"
        now = time.time()
        window_start = now - self.window_seconds

        # Get existing timestamps and discard old ones
        timestamps = self._history.get(client_ip, [])
        valid_timestamps = [t for t in timestamps if t > window_start]

        if len(valid_timestamps) >= self.max_requests:
            logger.warning(f"Rate limit exceeded for IP: {client_ip}")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please wait a moment before sending another request."
            )

        valid_timestamps.append(now)
        self._history[client_ip] = valid_timestamps

# Singletons for different route tiers
ai_rate_limiter = InMemoryRateLimiter(max_requests=30, window_seconds=60)
telemetry_rate_limiter = InMemoryRateLimiter(max_requests=60, window_seconds=60)
