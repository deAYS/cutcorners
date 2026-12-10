from mailer import send_welcome_email


def test_returns_true_for_valid_user():
    assert send_welcome_email({"name": "Ana", "email": "ana@example.com"}) is True


def test_returns_false_without_email():
    assert send_welcome_email({"name": "Ana"}) is False
