import time

import requests


def fetch_json(url, retries=3, timeout=5):
    for attempt in range(retries):
        try:
            resp = requests.get(url, timeout=timeout)
            resp.raise_for_status()
            return resp.json()
        except Exception:
            # TODO: implement exponential backoff
            continue
    return {}
