"""Parses the Common Paper markdown templates into document definitions.

Each template is a "# Title" line followed by numbered clauses, nested by four-space indents.
Terms the parties fill in on the Cover Page are marked as <span class="..._link">Term</span>;
those terms become the document's fields.
"""

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel


@dataclass(frozen=True)
class DocumentSpec:
    id: str
    name: str
    filename: str
    # The two signing parties, as the template names them.
    roles: tuple[str, str]


SUPPORTED_DOCUMENTS = [
    DocumentSpec("mutual-nda", "Mutual Non-Disclosure Agreement", "Mutual-NDA.md", ("Party 1", "Party 2")),
    DocumentSpec("cloud-service-agreement", "Cloud Service Agreement", "CSA.md", ("Customer", "Provider")),
    DocumentSpec("service-level-agreement", "Service Level Agreement", "sla.md", ("Customer", "Provider")),
    DocumentSpec("data-processing-agreement", "Data Processing Agreement", "DPA.md", ("Customer", "Provider")),
    DocumentSpec("professional-services-agreement", "Professional Services Agreement", "psa.md", ("Customer", "Provider")),
    DocumentSpec(
        "software-license-agreement", "Software License Agreement", "Software-License-Agreement.md", ("Customer", "Provider")
    ),
    DocumentSpec("design-partner-agreement", "Design Partner Agreement", "design-partner-agreement.md", ("Provider", "Partner")),
    DocumentSpec("pilot-agreement", "Pilot Agreement", "Pilot-Agreement.md", ("Customer", "Provider")),
    DocumentSpec("partnership-agreement", "Partnership Agreement", "Partnership-Agreement.md", ("Company", "Partner")),
    DocumentSpec("business-associate-agreement", "Business Associate Agreement", "BAA.md", ("Company", "Provider")),
    DocumentSpec("ai-addendum", "AI Addendum", "AI-Addendum.md", ("Customer", "Provider")),
]

# Linked terms that describe a party rather than the agreement; they live in the signature block.
PARTY_DETAIL_TERMS = {"Notice Address"}


class Run(BaseModel):
    """A run of text with one style."""

    text: str
    bold: bool = False
    # A Cover Page term referenced from the Standard Terms.
    ref: bool = False
    href: str | None = None


class Clause(BaseModel):
    level: int
    label: str
    runs: list[Run]


class Template(BaseModel):
    id: str
    name: str
    description: str
    roles: tuple[str, str]
    fields: list[str]
    clauses: list[Clause]


LIST_ITEM = re.compile(r"^( *)(\d+|[a-z]+)\.\s+(.*)$")
INLINE_TOKEN = re.compile(r'\*\*|<span([^>]*)>(.*?)</span>|\[(.+?)\]\((.+?)\)')
SPAN_CLASS = re.compile(r'class="([a-z_0-9]+)"')


def parse_inline(text: str) -> list[Run]:
    """Splits one line of template markdown into styled runs. "**" toggles bold, and spans may sit inside bold."""
    runs: list[Run] = []
    bold = False
    last = 0
    for match in INLINE_TOKEN.finditer(text):
        if match.start() > last:
            runs.append(Run(text=text[last : match.start()], bold=bold))
        last = match.end()
        span_attrs, span_text, link_text, href = match.groups()
        if match.group() == "**":
            bold = not bold
        elif span_text is not None:
            css = SPAN_CLASS.search(span_attrs)
            css_class = css.group(1) if css else ""
            runs.append(
                Run(text=span_text, bold=bold or css_class.startswith("header"), ref=css_class.endswith("_link"))
            )
        else:
            runs.append(Run(text=link_text, bold=bold, href=href))
    if last < len(text):
        runs.append(Run(text=text[last:], bold=bold))
    return runs


def parse_clauses(markdown: str) -> list[Clause]:
    """Numbered list items become clauses labelled 1., 1.1, (a), (i) by depth."""
    clauses: list[Clause] = []
    numbers: list[str] = []
    for line in markdown.splitlines():
        match = LIST_ITEM.match(line)
        if not match:
            continue
        indent, marker, text = match.groups()
        level = len(indent) // 4
        numbers = numbers[:level] + [marker]
        if level == 0:
            label = f"{marker}."
        elif level == 1:
            label = f"{numbers[0]}.{marker}"
        else:
            label = f"({marker})"
        clauses.append(Clause(level=level, label=label, runs=parse_inline(text)))
    return clauses


def linked_terms(markdown: str) -> list[str]:
    """Distinct Cover Page terms in order of first use, folding possessives and plurals."""
    terms: list[str] = []
    for match in re.finditer(r'<span class="[a-z]+_link"[^>]*>(.+?)</span>', markdown):
        term = re.sub(r"[’']s$", "", match.group(1))
        if term not in terms:
            terms.append(term)
    return [t for t in terms if not (t.endswith("s") and t[:-1] in terms)]


def load_templates(templates_dir: Path, catalog_path: Path) -> dict[str, Template]:
    descriptions = {entry["filename"]: entry["description"] for entry in json.loads(catalog_path.read_text("utf-8"))}
    templates = {}
    for spec in SUPPORTED_DOCUMENTS:
        markdown = (templates_dir / spec.filename).read_text("utf-8")
        excluded = set(spec.roles) | PARTY_DETAIL_TERMS
        templates[spec.id] = Template(
            id=spec.id,
            name=spec.name,
            description=descriptions[spec.filename],
            roles=spec.roles,
            fields=[t for t in linked_terms(markdown) if t not in excluded],
            clauses=parse_clauses(markdown),
        )
    return templates


def get_templates(request: Request) -> dict[str, Template]:
    """FastAPI dependency: the templates loaded when the app was created."""
    return request.app.state.templates


Templates = Annotated[dict[str, Template], Depends(get_templates)]
router = APIRouter(prefix="/api/templates", tags=["templates"])


class TemplateSummary(BaseModel):
    id: str
    name: str
    description: str


@router.get("")
def list_templates(templates: Templates) -> list[TemplateSummary]:
    return [TemplateSummary(id=t.id, name=t.name, description=t.description) for t in templates.values()]


@router.get("/{template_id}")
def get_template(template_id: str, templates: Templates) -> Template:
    if template_id not in templates:
        raise HTTPException(status_code=404, detail="Unknown document type")
    return templates[template_id]
