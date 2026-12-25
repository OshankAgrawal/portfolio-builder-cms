import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

DATA_FILE = Path(__file__).resolve().parent.parent / "data.json"


@dataclass(frozen=True)
class Project:
    slug: str
    title: str
    category: str
    summary: str
    stack: list[str]
    problem: str
    work: str
    flow: list[str]
    result: str
    next_step: str
    repo: str = ""
    demo: str = ""
    image: str = ""
    status: str = "Prototype"
    featured: bool = False
    review: bool = False


def load_raw_data() -> dict[str, Any]:
    return dict(json.loads(DATA_FILE.read_text(encoding="utf-8")))


raw: dict[str, Any] = {}
github: str = ""
linkedin: str = ""
email: str = ""
twitter: str = ""
profile_data: dict[str, Any] = {}
about_data: dict[str, Any] = {}
contact_data: dict[str, Any] = {}
footer_data: dict[str, Any] = {}
currently_exploring: str = ""
hidden_sections: list[str] = []
custom_sections: list[dict[str, Any]] = []
coding_profiles: list[tuple[str, str, str]] = []
learning_resources: list[tuple[str, str, str, str]] = []
image_test: dict[str, Any] = {}
projects: list[Project] = []
sections: dict[str, tuple[str, str, list[Any]]] = {}
titles: dict[str, str] = {}
descriptions: dict[str, str] = {}


def reload_content() -> None:
    global raw, github, linkedin, email, twitter
    global profile_data, about_data, contact_data, footer_data, currently_exploring
    global hidden_sections, custom_sections
    global coding_profiles, learning_resources, image_test, projects
    global sections, titles, descriptions

    raw = load_raw_data()
    socials = raw.get("socials", {})
    github = socials.get("github", "")
    linkedin = socials.get("linkedin", "")
    email = socials.get("email", "")
    twitter = socials.get("twitter", "")

    profile_data = raw.get("profile", {})
    about_data = raw.get("about", {})
    contact_data = raw.get("contact", {})
    footer_data = raw.get("footer", {})
    currently_exploring = raw.get("currently_exploring", "")
    hidden_sections = list(raw.get("hidden_sections", []))
    custom_sections = list(raw.get("custom_sections", []))
    image_test = raw.get("image_evaluation", {})

    coding_profiles = [
        (c.get("platform", ""), c.get("handle", ""), c.get("url", ""))
        for c in raw.get("coding_profiles", [])
    ]
    learning_resources = [
        (
            item.get("title", ""),
            item.get("kind", ""),
            item.get("description", ""),
            item.get("url", ""),
        )
        for item in raw.get("learning_resources", [])
    ]

    projects = [
        Project(
            slug=p.get("slug") or p.get("id", ""),
            title=p.get("title", ""),
            category=p.get("category", ""),
            summary=p.get("short_description", ""),
            stack=list(p.get("tech_stack", [])),
            problem=p.get("problem", ""),
            work=p.get("contribution", ""),
            flow=list(p.get("workflow", [])),
            result=p.get("results", ""),
            next_step=p.get("next_steps", ""),
            repo=p.get("github_url", ""),
            demo=p.get("live_url", ""),
            image=p.get("image", "") or f"/static/{p.get('slug') or p.get('id', '')}.svg",
            status=p.get("status", "Prototype"),
            featured=bool(p.get("featured", False)),
            review=bool(p.get("review", False)),
        )
        for p in raw.get("projects", [])
    ]

    sections = {
        "about": (
            about_data.get("heading", "About me"),
            about_data.get("subtitle", ""),
            [(b.get("heading", ""), b.get("body", "")) for b in about_data.get("blocks", [])],
        ),
        "experience": (
            "Experience",
            "My path from text classification and NLP to computer vision, RAG, and AI backend engineering.",
            [
                (e.get("role", ""), e.get("period", ""), e.get("description", ""))
                for e in raw.get("experience", [])
            ],
        ),
        "skills": (
            "Technical skills",
            "Tools and technologies I’ve used across internships, academic projects, and coursework.",
            [
                (s.get("category", ""), s.get("items", ""))
                for s in raw.get("skills", [])
            ],
        ),
        "education": (
            "Education",
            "My academic background in artificial intelligence and data science.",
            [
                (ed.get("degree", ""), *ed.get("details", []))
                for ed in raw.get("education", [])
            ],
        ),
        "achievements": (
            "Achievements",
            "Academic ranks, conference presentations, coding competitions, and problem-solving milestones.",
            [
                (
                    a.get("title", ""),
                    a.get("description", ""),
                    [(lnk.get("label", ""), lnk.get("url", "")) for lnk in a.get("links", [])],
                )
                for a in raw.get("achievements", [])
            ],
        ),
        "certifications": (
            "Certifications",
            "Verified courses and credentials across AI, machine learning, data science, and generative AI.",
            [
                (c.get("title", ""), c.get("issuer", ""), c.get("url", ""))
                for c in raw.get("certifications", [])
            ],
        ),
    }

    titles = {
        "": "Home",
        "projects": "Projects",
        "contact": "Contact",
        "resume": "Resume",
        "404": "Page not found",
        **{k: v[0] for k, v in sections.items()},
    }
    descriptions = {
        "": profile_data.get("meta_description", ""),
        "projects": profile_data.get("projects_meta_description", ""),
        "contact": contact_data.get("description", ""),
        "resume": "A summary of my experience, education, and technical skills.",
        "404": "The page you’re looking for couldn’t be found.",
    }


reload_content()
