import threading
import time
from collections import defaultdict, deque

from fastapi import Request

from app.errors import APIError


class FixedWindowRateLimiter:
    def __init__(self):
        self._events = defaultdict(deque)
        self._lock = threading.Lock()

    def check(
        self,
        request: Request,
        bucket: str,
        limit: int,
        window_seconds: int,
        *,
        skip: bool = False,
        message: str,
    ) -> None:
        if skip:
            return
        address = request.client.host if request.client else "unknown"
        key = (bucket, address)
        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            events = self._events[key]
            while events and events[0] <= cutoff:
                events.popleft()
            if len(events) >= limit:
                raise APIError(429, message)
            events.append(now)


rate_limiter = FixedWindowRateLimiter()
