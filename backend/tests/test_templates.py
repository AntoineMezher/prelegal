"""Unit tests for template parsing, plus the template API."""

from app.templates import Run, linked_terms, parse_clauses, parse_inline


def test_parse_inline_styles_bold_refs_headers_and_links():
    runs = parse_inline(
        '<span class="header_3" id="1.1">Use.</span> **The <span class="keyterms_link">Provider</span>** '
        'may, per <span id="x">this</span> [CC BY 4.0](https://example.com).'
    )
    assert runs == [
        Run(text="Use.", bold=True),
        Run(text=" "),
        Run(text="The ", bold=True),
        Run(text="Provider", bold=True, ref=True),
        Run(text=" may, per "),
        Run(text="this"),
        Run(text=" "),
        Run(text="CC BY 4.0", href="https://example.com"),
        Run(text="."),
    ]


def test_parse_clauses_labels_by_depth():
    markdown = "# Title\n\n1. Top\n    1. Second\n    2. Third\n        a. Letter\n            i. Roman\n2. Next\n"
    clauses = parse_clauses(markdown)
    assert [(c.level, c.label) for c in clauses] == [
        (0, "1."),
        (1, "1.1"),
        (1, "1.2"),
        (2, "(a)"),
        (3, "(i)"),
        (0, "2."),
    ]


def test_linked_terms_fold_possessives_and_plurals_in_order():
    markdown = (
        '<span class="coverpage_link">Customer’s</span> <span class="keyterms_link">Covered Claims</span> '
        '<span class="orderform_link">Customer</span> <span class="keyterms_link">Covered Claim</span>'
    )
    assert linked_terms(markdown) == ["Customer", "Covered Claim"]


def test_template_list(client):
    response = client.get("/api/templates")
    assert response.status_code == 200
    assert {"id": "mutual-nda", "name": "Mutual Non-Disclosure Agreement"}.items() <= response.json()[0].items()


def test_mutual_nda_template(client):
    template = client.get("/api/templates/mutual-nda").json()
    assert template["roles"] == ["Party 1", "Party 2"]
    assert template["fields"] == [
        "Purpose",
        "Effective Date",
        "MNDA Term",
        "Term of Confidentiality",
        "Governing Law",
        "Jurisdiction",
    ]
    assert len(template["clauses"]) == 11
    assert template["clauses"][0]["runs"][0] == {"text": "Introduction", "bold": True, "ref": False, "href": None}


def test_unknown_template_is_404(client):
    assert client.get("/api/templates/nope").status_code == 404
