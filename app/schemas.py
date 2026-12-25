from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class Contact(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr = Field(max_length=254)
    subject: str | None = Field(default=None, min_length=1, max_length=120)
    message: str = Field(min_length=10, max_length=5000)
    website: str = Field(default="", max_length=0)


class Health(BaseModel):
    status: Literal["ok"] = "ok"


class Receipt(BaseModel):
    success: Literal[True] = True
    message: str = "Your message has been submitted successfully."


class Error(BaseModel):
    code: str
    message: str
    fields: dict[str, str] | None = None


class Failure(BaseModel):
    success: Literal[False] = False
    error: Error
