from datetime import datetime, timedelta, timezone

VIETNAM_TIME = timezone(timedelta(hours=7))


def vietnam_now():
    """Naive local time, comparable with the departure times companies enter."""
    return datetime.now(VIETNAM_TIME).replace(tzinfo=None)
