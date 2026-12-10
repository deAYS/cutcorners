from unittest.mock import patch, MagicMock

from client import fetch_json


def test_fetch_json_success():
    resp = MagicMock()
    resp.json.return_value = {"ok": True}
    with patch("client.requests.get", return_value=resp):
        assert fetch_json("http://x") == {"ok": True}
