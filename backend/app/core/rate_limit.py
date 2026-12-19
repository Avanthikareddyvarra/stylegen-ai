from collections import defaultdict, deque
from datetime import datetime, time, timedelta, timezone
import time as monotonic_time


class AIRequestLimiter:
    def __init__(
        self,
        per_ip_limit: int = 10,
        daily_limit: int = 50,
        window_seconds: int = 60,
    ) -> None:
        self.per_ip_limit = per_ip_limit
        self.daily_limit = daily_limit
        self.window_seconds = window_seconds
        self._requests_by_ip: dict[str, deque[float]] = defaultdict(deque)
        self._current_day = datetime.now(timezone.utc).date()
        self._daily_requests = 0

    def check(
        self,
        client_ip: str,
        *,
        now: float | None = None,
        utc_now: datetime | None = None,
    ) -> tuple[bool, str | None, int | None]:
        current_time = monotonic_time.monotonic() if now is None else now
        current_utc = (
            datetime.now(timezone.utc)
            if utc_now is None
            else utc_now.astimezone(timezone.utc)
        )
        current_day = current_utc.date()

        if current_day != self._current_day:
            self._requests_by_ip.clear()
            self._current_day = current_day
            self._daily_requests = 0

        if self._daily_requests >= self.daily_limit:
            next_day = datetime.combine(
                current_day + timedelta(days=1),
                time.min,
                tzinfo=timezone.utc,
            )
            retry_after = max(1, int((next_day - current_utc).total_seconds()))
            return False, "daily", retry_after

        requests = self._requests_by_ip[client_ip]
        while requests and current_time - requests[0] >= self.window_seconds:
            requests.popleft()

        if len(requests) >= self.per_ip_limit:
            retry_after = max(
                1,
                int(self.window_seconds - (current_time - requests[0])),
            )
            return False, "client", retry_after

        requests.append(current_time)
        self._daily_requests += 1
        return True, None, None
