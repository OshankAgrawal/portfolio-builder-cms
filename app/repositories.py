from datetime import datetime

from sqlalchemy import create_engine, delete, func, select
from sqlalchemy.orm import Session

from .core import settings
from .models import ContactMessage
from .schemas import Contact

engine = create_engine(settings.database_url, pool_pre_ping=True, hide_parameters=True)


def save(contact: Contact) -> None:
    with Session(engine) as session, session.begin():
        session.add(ContactMessage(**contact.model_dump(exclude={"website"})))

def expired_messages(cutoff: datetime, *, apply: bool=False) -> int:
    expired = ContactMessage.created_at < cutoff
    with engine.begin() as connection:
        if apply:
            return connection.execute(delete(ContactMessage).where(expired)).rowcount
        return connection.execute(select(func.count()).select_from(ContactMessage).where(expired)).scalar_one()
