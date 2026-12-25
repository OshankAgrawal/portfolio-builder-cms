from pathlib import Path

from pydantic import EmailStr, Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)
    database_url: str
    production: bool = False
    smtp_enabled: bool = False
    smtp_host: str = ""
    smtp_port: int = Field(465,ge=1,le=65535)
    smtp_user: str = ""
    smtp_password: SecretStr | None = None
    smtp_from: EmailStr | None = None
    notify_to: EmailStr | None = None
    retention_days: int = Field(90, ge=1, le=3650)
    resume_enabled: bool = False

    @model_validator(mode="after")
    def check_mail(self) -> "Settings":
        if self.smtp_enabled and not all((self.smtp_host.strip(),self.smtp_user.strip(),self.smtp_password,self.smtp_from,self.notify_to)):
            raise ValueError("SMTP requires host, user, password, sender and recipient")
        return self


settings = Settings()
