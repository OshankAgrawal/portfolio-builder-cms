import logging
import smtplib
import ssl
from email.message import EmailMessage

from .core import Settings


def notify(config:Settings)->None:
    """Send only a receipt alert. Never include visitor data in transport or logs."""
    if not config.smtp_enabled or not config.smtp_password:
        return
    try:
        message=EmailMessage()
        message["From"]=str(config.smtp_from)
        message["To"]=str(config.notify_to)
        message["Subject"]="New portfolio message"
        message.set_content("A contact message was saved. Check the private portfolio inbox.")
        with smtplib.SMTP_SSL(config.smtp_host,config.smtp_port,timeout=8,context=ssl.create_default_context()) as client:
            client.login(config.smtp_user,config.smtp_password.get_secret_value())
            client.send_message(message)
    except Exception as exc:
        logging.getLogger("portfolio").warning('{"event":"notification_failed","type":"%s"}',type(exc).__name__)
