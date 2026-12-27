import os
import re
import secrets
import time
from collections import deque
from threading import Lock

from fastapi import Header, HTTPException

# Shared by all visitors, to keep the server from being overloaded.
# Kept in memory: the counts start again when the server restarts.
LIMITS = [(10, 60), (200, 24 * 60 * 60)]  # (max questions, seconds)

_question_times: deque[float] = deque()
_lock = Lock()


def check_rate_limit() -> None:
    now = time.monotonic()
    with _lock:
        while _question_times and now - _question_times[0] >= LIMITS[-1][1]:
            _question_times.popleft()
        for max_questions, seconds in LIMITS:
            if sum(now - t < seconds for t in _question_times) >= max_questions:
                raise HTTPException(429, "Too many questions. Please try again later.")
        _question_times.append(now)


def require_indexing_key(x_indexing_key: str = Header(default="")) -> None:
    """Only checked when INDEXING_KEY is set, so local development needs no key."""
    expected = os.getenv("INDEXING_KEY")
    if expected and not secrets.compare_digest(x_indexing_key.encode(), expected.encode()):
        raise HTTPException(401, "Wrong or missing indexing key.")


def require_openai_key(x_openai_key: str = Header(default="", alias="X-OpenAI-Key")) -> str:
    """The visitor's own key. Never log or store it."""
    if not re.fullmatch(r"[\x21-\x7e]{1,300}", x_openai_key):
        raise HTTPException(403, "Add your OpenAI key first, then try again.")
    return x_openai_key
