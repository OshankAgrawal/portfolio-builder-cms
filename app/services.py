from collections import OrderedDict
from threading import Lock
from time import monotonic

from . import repositories
from .schemas import Contact, Receipt


class AttemptLimit:
    """Sliding window per client for a single application process."""

    def __init__(self) -> None:
        self.history: OrderedDict[str, list[float]] = OrderedDict()
        self.lock = Lock()

    def allow(self, key: str) -> bool:
        with self.lock:
            now = monotonic()
            recent = [t for t in self.history.pop(key, []) if now - t < 60]
            self.history[key] = recent
            if len(self.history) > 4096:
                self.history.popitem(last=False)
            if len(recent) >= 5:
                return False
            recent.append(now)
            return True


def submit(contact: Contact) -> Receipt:
    repositories.save(contact)
    return Receipt()
