import logging
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles

from .core import ROOT, settings
from .routers import api, pages

logging.basicConfig(format="%(message)s", level=logging.INFO)
app = FastAPI(
    title="Personal Portfolio", openapi_url=None if settings.production else "/openapi.json"
)
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
app.include_router(api.router)
app.include_router(pages.router)


@app.middleware("http")
async def protect(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    if request.method == "POST" and request.url.path == "/api/v1/contact":
        if not api.limit.allow(request.client.host if request.client else "unknown"):
            return api.failure(
                429, "RATE_LIMITED", "Too many attempts. Please try again later."
            )
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    if not request.url.path.startswith(("/docs", "/redoc")):
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
        )
    return response


@app.exception_handler(RequestValidationError)
async def invalid(request: Request, exc: RequestValidationError) -> Response:
    hints = {
        "name": "Use 2–80 characters.",
        "email": "Enter a valid email address.",
        "subject": "Use 1–120 characters or omit the subject.",
        "message": "Use 10–5000 characters.",
    }
    fields = {str(e["loc"][-1]) for e in exc.errors() if e["loc"]}
    return api.failure(
        422,
        "VALIDATION_ERROR",
        "Please check the submitted fields.",
        {k: v for k, v in hints.items() if k in fields},
    )


@app.exception_handler(404)
async def missing(request: Request, exc: Exception) -> Response:
    if request.url.path.startswith("/api/"):
        return api.failure(404, "NOT_FOUND", "Endpoint not found.")
    return pages.render_404(request)
