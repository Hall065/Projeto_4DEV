"""Local request guardrails for the chatbot API.

The limiter intentionally stores only opaque user identifiers and timestamps. It is
process-local: production should keep the same contract behind a shared gateway or
Redis when more than one worker is used.
"""
from __future__ import annotations

from collections import defaultdict, deque
from contextlib import contextmanager
from dataclasses import dataclass
from threading import Lock
from time import monotonic
from typing import Callable, Iterator


@dataclass(frozen=True)
class RequestRejected(Exception):
    reason: str
    retry_after: int


class UserRequestGuard:
    def __init__(
        self,
        limit: int = 20,
        window_seconds: int = 60,
        max_concurrent: int = 2,
        clock: Callable[[], float] = monotonic,
    ) -> None:
        self.limit = max(1, limit)
        self.window_seconds = max(1, window_seconds)
        self.max_concurrent = max(1, max_concurrent)
        self._clock = clock
        self._events: dict[str, deque[float]] = defaultdict(deque)
        self._active: dict[str, int] = defaultdict(int)
        self._lock = Lock()

    def enter(self, key: str) -> None:
        now = self._clock()
        with self._lock:
            events = self._events[key]
            while events and now - events[0] >= self.window_seconds:
                events.popleft()
            if self._active[key] >= self.max_concurrent:
                raise RequestRejected("concurrent_limit", 1)
            if len(events) >= self.limit:
                retry_after = max(1, int(self.window_seconds - (now - events[0]) + 0.999))
                raise RequestRejected("rate_limit", retry_after)
            events.append(now)
            self._active[key] += 1

    def exit(self, key: str) -> None:
        with self._lock:
            if self._active[key] > 1:
                self._active[key] -= 1
            else:
                self._active.pop(key, None)

    @contextmanager
    def slot(self, key: str) -> Iterator[None]:
        self.enter(key)
        try:
            yield
        finally:
            self.exit(key)

    def reset(self) -> None:
        with self._lock:
            self._events.clear()
            self._active.clear()

