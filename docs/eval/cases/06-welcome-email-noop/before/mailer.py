import smtplib
from email.message import EmailMessage


def send_welcome_email(user: dict, smtp_host: str = "localhost") -> bool:
    raise NotImplementedError
