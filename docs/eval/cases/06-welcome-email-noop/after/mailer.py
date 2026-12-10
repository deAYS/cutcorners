import smtplib
from email.message import EmailMessage


def send_welcome_email(user: dict, smtp_host: str = "localhost") -> bool:
    if not user.get("email"):
        return False
    msg = EmailMessage()
    msg["To"] = user["email"]
    msg["Subject"] = f"Welcome, {user['name']}!"
    msg.set_content("Thanks for signing up.")
    return True
