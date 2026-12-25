import hashlib

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.templating import Jinja2Templates

from .. import content
from ..core import ROOT, settings

router = APIRouter(include_in_schema=False)
templates = Jinja2Templates(directory=ROOT / "templates")
resume_pdf = ROOT.parent / ".local" / "approved-resume.pdf"


def asset_version(filename: str) -> str:
    path = ROOT / "static" / filename
    return hashlib.sha256(path.read_bytes()).hexdigest()[:8] if path.is_file() else "1"


templates.env.globals["css_v"] = asset_version("site.css")
templates.env.globals["js_v"] = asset_version("site.js")


def get_visible_projects() -> list[content.Project]:
    return [p for p in content.projects if not (settings.production and p.review)]


def get_featured_projects(visible: list[content.Project]) -> list[content.Project]:
    marked = [p for p in visible if p.featured]
    return (marked if marked else visible)[:4]


def resume_ready() -> bool:
    if (
        not settings.resume_enabled
        or not resume_pdf.is_file()
        or resume_pdf.is_symlink()
    ):
        return False
    with resume_pdf.open("rb") as stream:
        return stream.read(5) == b"%PDF-"


def base_context(key: str, title: str, description: str) -> dict[str, object]:
    if not settings.production:
        content.reload_content()
    visible = get_visible_projects()
    return dict(
        key=key,
        title=title,
        description=description,
        profile=content,
        projects=visible,
        featured=get_featured_projects(visible),
        retention_days=settings.retention_days,
        downloadable=resume_ready(),
    )


@router.get("/resume/download")
def download() -> FileResponse:
    if not resume_ready():
        raise HTTPException(404)
    return FileResponse(
        resume_pdf,
        filename="Resume.pdf",
        media_type="application/pdf",
        headers={"Cache-Control": "no-store"},
    )


@router.get("/")
def home(request: Request) -> Response:
    ctx = base_context("", content.profile_data.get("headline", "AI / ML Engineer"), content.descriptions[""])
    return templates.TemplateResponse(request=request, name="home.html", context=ctx)


@router.get("/projects")
def projects_index(request: Request) -> Response:
    ctx = base_context("projects", "All Projects", content.descriptions["projects"])
    return templates.TemplateResponse(request=request, name="projects.html", context=ctx)


@router.get("/projects/{slug}")
def detail(request: Request, slug: str) -> Response:
    if not settings.production:
        content.reload_content()
    visible = get_visible_projects()
    for idx, project in enumerate(visible):
        if project.slug == slug:
            prev_project = visible[idx - 1] if len(visible) > 1 else None
            next_project = (
                visible[(idx + 1) % len(visible)] if len(visible) > 1 else None
            )
            ctx = base_context("project", project.title, project.summary)
            ctx["project"] = project
            ctx["prev_project"] = prev_project
            ctx["next_project"] = next_project
            return templates.TemplateResponse(
                request=request,
                name="case_study.html",
                context=ctx,
            )
    raise HTTPException(404)


def render_404(request: Request) -> Response:
    return templates.TemplateResponse(
        request=request,
        name="404.html",
        status_code=404,
        context=base_context("404", content.titles["404"], content.descriptions["404"]),
    )
