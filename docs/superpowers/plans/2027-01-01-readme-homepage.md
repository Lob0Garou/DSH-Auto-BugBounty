# README Homepage Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the repository landing page with a layered, evidence-gated front door, dark/light hero banners, a social preview asset, and matching GitHub About metadata, with zero results-snapshot content.

**Architecture:** Documentation and visual assets only; no motor/skill/plugin code changes. README uses committed PNGs in `docs/assets/` (with SVG sources kept alongside for maintenance) plus two existing rendered diagrams in `docs/diagrams/`. A deterministic Python/PIL verifier runs test-first against the baseline (red) and after each milestone (green), keeping all temporary scripts and intermediate SVGs in `$env:TEMP` outside git.

**Tech Stack:** GitHub-Flavored Markdown, Mermaid, SVG, Chrome headless (`--headless=new --screenshot`), Python 3.12 + Pillow 12.2.0, PowerShell (`pwsh`), Node 24 `node --test`, GitHub CLI (`gh`).

---

## Working Directory, Worktree, and Guardrails

- **Repository clone (main worktree):** `C:\Users\Yuri\AppData\Local\Temp\dsh-autobugbounty-design` — branch `main` is checked out here (currently at local commit `f910a27`, containing the approved spec).
- **Execution worktree (use this for Tasks 1–5):** `C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree` — branch `feat/readme-homepage`, branched from `f910a27`. It already contains the approved spec at `docs/superpowers/specs/2027-01-01-readme-homepage-design.md`.
- **Remote:** `https://github.com/Lob0Garou/dsh-bugbounty-skills`, default branch `main`, currently at `581e54b`.
- **Mandatory environment cleanup before every `git` or `gh` command** (this machine has broken `GIT_CONFIG_KEY_0..9` environment variables that make git fail unless cleared):

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
```

- **Line endings:** Commit from PowerShell using the `git add` / `git commit` commands given; CRLF conversion warnings from git are informational and expected.
- **Hard guardrail — no push without explicit approval:** Do not run `git push` during Tasks 1–5. Task 6 runs `git push` and `gh repo edit` and MUST NOT start until the operator explicitly approves publishing.

## File Structure

| File | Action | Responsibility |
| :--- | :--- | :--- |
| `$env:TEMP\dshab-verify-readme.py` | Create (temporary, outside git) | Asserts snapshot removal, `<picture>` banner block, `Em português`, all 15 skill links, all relative markdown/image links resolving on disk, internal `#anchor` targets matching headings, README line budget, and asset dimensions/sizes |
| `$env:TEMP\dshab-banner-helpers.py` | Create (temporary, outside git) | Rasterizes an SVG file into an exact-size PNG via local Chrome headless inside a temp HTML wrapper with zero margins |
| `docs/assets/banner-dark.svg` | Create | Dark 1600×400 vector source for README hero |
| `docs/assets/banner-light.svg` | Create | Light 1600×400 vector source for README hero |
| `docs/assets/banner-dark.png` | Create | Rendered dark PNG used by `<picture>` |
| `docs/assets/banner-light.png` | Create | Rendered light PNG (fallback `<img>` in `<picture>`) |
| `$env:TEMP\dshab-social-preview.svg` | Create (temporary, outside git) | Source for social preview card; not committed |
| `docs/assets/social-preview.png` | Create | 1280×640 card for GitHub Social preview upload |
| `README.md` | Replace in full | Layered English landing page with `Em português` summary block |
| GitHub About metadata | Update (Task 6 only) | `description`, `homepage`, `topics` via `gh repo edit` |

Do not touch: `skills/`, `bugbounty-ops/`, `plugins/`, `.github/`, `scripts/`, `config/`, `bin/`, `docs/bug-hunt-engine-system-design.md`, `docs/repository-system-design.md`, `docs/diagrams/`.

---

## Task 1: Failing Verifier (Red)

**Files:**
- Create: `$env:TEMP\dshab-verify-readme.py` (temporary verifier, never committed)
- Already committed on `feat/readme-homepage` during planning: `docs/superpowers/plans/2027-01-01-readme-homepage.md` and `docs/superpowers/specs/2027-01-01-readme-homepage-design.md`

- [x] **Step 1: Write the deterministic verifier script**

Use the `write` tool to create `C:\Users\Yuri\AppData\Local\Temp\dshab-verify-readme.py` with this exact content:

```python
#!/usr/bin/env python3
import re
import sys
from pathlib import Path

from PIL import Image

FENCE = chr(96) * 3

EXPECTED_SKILLS = [
    "bug-bounty-autopilot",
    "bug-bounty-target-radar",
    "bug-hunt-engine",
    "bug-bounty-swarm",
    "deep-asset-hunt",
    "link-strike",
    "strix-pentest",
    "target-intel",
    "neon-force",
    "neon-hunt",
    "bug-bounty-frontier",
    "artex-evidence-review",
    "bug-bounty-submission",
    "fast-browser",
    "hacking-tools",
]

FORBIDDEN_SNAPSHOT_PATTERNS = [
    "Campaign Snapshot",
    "Confirmed payouts",
    "Frozen or duplicate",
    "20 cases",
    "0 payouts",
    "Limitations & Campaign",
]

PNG_SPECS = {
    "banners": [
        ("banner-dark.png", (1600, 400), 500_000),
        ("banner-light.png", (1600, 400), 500_000),
    ],
    "social": [
        ("social-preview.png", (1280, 640), 1_000_000),
    ],
}


def slugify_heading(heading: str) -> str:
    h = heading.strip().lower()
    h = re.sub(r"<[^>]+>", "", h)
    h = re.sub(r"[^\w\s-]", "", h, flags=re.UNICODE)
    return h.replace(" ", "-")


def check_assets(repo: Path, group: str, errors: list) -> None:
    assets_dir = repo / "docs" / "assets"
    for name, (w, h), max_bytes in PNG_SPECS[group]:
        path = assets_dir / name
        if not path.is_file():
            errors.append(f"missing asset file: docs/assets/{name}")
            continue
        size = path.stat().st_size
        if size >= max_bytes:
            errors.append(f"{name} too large: {size} bytes (limit < {max_bytes})")
        with Image.open(path) as im:
            if im.size != (w, h):
                errors.append(f"{name} wrong dimensions: {im.size}, expected {(w, h)}")
            if im.format != "PNG":
                errors.append(f"{name} is not PNG format: {im.format}")
    if group == "banners":
        for svg_name in ("banner-dark.svg", "banner-light.svg"):
            svg = assets_dir / svg_name
            if not svg.is_file() or svg.stat().st_size == 0:
                errors.append(f"missing or empty SVG source: docs/assets/{svg_name}")


def check_readme(repo: Path, errors: list) -> None:
    readme_path = repo / "README.md"
    if not readme_path.is_file():
        errors.append("README.md missing")
        return
    text = readme_path.read_text(encoding="utf-8")
    lines = text.splitlines()
    line_count = len(lines)
    if not (130 <= line_count <= 180):
        errors.append(f"README line count {line_count} outside 130..180")

    lowered = text.lower()
    for pattern in FORBIDDEN_SNAPSHOT_PATTERNS:
        if pattern.lower() in lowered:
            errors.append(f"forbidden snapshot phrase present: {pattern}")

    if "<picture>" not in text or "docs/assets/banner-dark.png" not in text or "docs/assets/banner-light.png" not in text:
        errors.append("banner <picture> block with dark/light assets missing")
    if "### Em português" not in text:
        errors.append("Em português block missing")
    if "## Why this exists" not in text or "## How it works in 30 seconds" not in text or "## Safety model" not in text:
        errors.append("one or more required layer headings missing")

    for skill in EXPECTED_SKILLS:
        rel = f"skills/{skill}/SKILL.md"
        if rel not in text:
            errors.append(f"skill link missing from README: {rel}")

    skill_dirs = sorted(p.name for p in (repo / "skills").iterdir() if p.is_dir())
    if sorted(EXPECTED_SKILLS) != skill_dirs:
        errors.append(f"EXPECTED_SKILLS out of sync with skills/ directories: {skill_dirs}")

    heading_slugs = set()
    for line in lines:
        m = re.match(r"^#{1,6}\s+(.+?)\s*$", line)
        if m:
            heading_slugs.add(slugify_heading(m.group(1)))

    urls = re.findall(r"\]\(([^)\s]+)\)", text)
    urls += re.findall(r'(?:src|srcset)="([^"]+)"', text)
    for raw in urls:
        url = raw.strip()
        if url.startswith(("http://", "https://", "mailto:")):
            continue
        parts = url.split("#", 1)
        rel = parts[0]
        frag = parts[1] if len(parts) > 1 else ""
        if rel:
            target = (repo / rel).resolve()
            if not target.is_file():
                errors.append(f"broken relative link/image target: {url}")
        if frag and not rel:
            if frag not in heading_slugs:
                errors.append(f"broken internal heading anchor: #{frag}")


def main() -> int:
    repo = Path(sys.argv[1]).resolve()
    mode = sys.argv[2] if len(sys.argv) > 2 else "all"
    errors = []
    if mode == "banners":
        check_assets(repo, "banners", errors)
    elif mode == "assets":
        check_assets(repo, "banners", errors)
        check_assets(repo, "social", errors)
    elif mode == "all":
        check_readme(repo, errors)
        check_assets(repo, "banners", errors)
        check_assets(repo, "social", errors)
    else:
        print(f"unknown mode: {mode}", file=sys.stderr)
        return 2

    if errors:
        print(f"FAIL ({len(errors)} issues):")
        for e in errors:
            print("  - " + e)
        return 1
    print(f"PASS ({mode})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

- [x] **Step 2: Run verifier against baseline and confirm it fails (red)**

Run in PowerShell:

```powershell
python "$env:TEMP\dshab-verify-readme.py" "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree" all
Write-Output "exit=$LASTEXITCODE"
```

Expected: `exit=1` and a `FAIL` list containing:
- `banner <picture> block with dark/light assets missing`
- `forbidden snapshot phrase present: Campaign Snapshot` (and other snapshot phrases)
- `missing asset file: docs/assets/banner-dark.png` and `docs/assets/banner-light.png` and `social-preview.png`

Also confirm clean git baseline and branch:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
git -C "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree" branch --show-current
git -C "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree" status --porcelain
```

Expected: branch `feat/readme-homepage`; `status --porcelain` prints nothing (clean tree — spec and plan are already committed on this branch).

---

## Task 2: Dark and Light Hero Banners (SVG Sources + Rendered PNGs)

**Files:**
- Create: `$env:TEMP\dshab-banner-helpers.py` (temporary rasterizer, outside git)
- Create: `docs/assets/banner-dark.svg`
- Create: `docs/assets/banner-dark.png`
- Create: `docs/assets/banner-light.svg`
- Create: `docs/assets/banner-light.png`

- [x] **Step 1: Write the temporary SVG-to-PNG rasterizer helper**

Use the `write` tool to create `C:\Users\Yuri\AppData\Local\Temp\dshab-banner-helpers.py` with this exact content:

```python
#!/usr/bin/env python3
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def main() -> int:
    svg_path = Path(sys.argv[1]).resolve()
    png_path = Path(sys.argv[2]).resolve()
    width, height = int(sys.argv[3]), int(sys.argv[4])
    svg_text = svg_path.read_text(encoding="utf-8")
    png_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="dshab-render-") as td:
        tmp = Path(td)
        html_path = tmp / "render.html"
        html_path.write_text(
            "<!doctype html><html><head><meta charset='utf-8'>"
            "<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}"
            f"svg{{display:block;width:{width}px;height:{height}px}}</style>"
            "</head><body>" + svg_text + "</body></html>",
            encoding="utf-8",
        )
        cmd = [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--disable-lcd-text",
            "--no-first-run",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--user-data-dir={tmp / 'profile'}",
            f"--window-size={width},{height}",
            f"--screenshot={png_path}",
            html_path.as_uri(),
        ]
        subprocess.run(cmd, check=True, timeout=60, capture_output=True)

    with Image.open(png_path) as im:
        if im.size != (width, height):
            raise SystemExit(f"size mismatch for {png_path.name}: got {im.size}, expected {(width, height)}")
    size = png_path.stat().st_size
    print(f"OK {png_path.name} {width}x{height} {size} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

- [x] **Step 2: Write `docs/assets/banner-dark.svg`**

Use the `write` tool to create `C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree\docs\assets\banner-dark.svg` with this exact content:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400" viewBox="0 0 1600 400" role="img" aria-label="dsh-bugbounty-skills — evidence-gated bug-bounty engine for DeepSeek Harness">
  <defs>
    <linearGradient id="bg-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0B1220"/>
      <stop offset="100%" stop-color="#0B1220"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1600" height="400" fill="url(#bg-grad)"/>
  <rect x="0" y="0" width="8" height="400" fill="#3DDC97"/>

  <rect x="72" y="76" width="5" height="20" fill="#3DDC97"/>
  <text x="88" y="93" fill="#3DDC97" font-family="Consolas, 'Cascadia Mono', monospace" font-size="18" font-weight="bold" letter-spacing="1.5">DEEPSEEK HARNESS · BUG BOUNTY MOTOR</text>

  <text x="72" y="168" fill="#E6EDF3" font-family="Consolas, 'Cascadia Mono', monospace" font-size="52" font-weight="bold">dsh-bugbounty-skills</text>
  <text x="72" y="215" fill="#9BA8C0" font-family="'Segoe UI', Arial, sans-serif" font-size="25">Evidence-gated autonomous bug-bounty engine</text>

  <rect x="72" y="252" width="172" height="48" rx="24" fill="#131D33" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="158" y="283" text-anchor="middle" fill="#E6EDF3" font-family="'Segoe UI', Arial, sans-serif" font-size="20">15 DSH skills</text>

  <rect x="260" y="252" width="192" height="48" rx="24" fill="#131D33" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="356" y="283" text-anchor="middle" fill="#E6EDF3" font-family="'Segoe UI', Arial, sans-serif" font-size="20">Evidence-gated</text>

  <rect x="468" y="252" width="152" height="48" rx="24" fill="#131D33" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="544" y="283" text-anchor="middle" fill="#E6EDF3" font-family="'Segoe UI', Arial, sans-serif" font-size="20">A×B matrix</text>

  <rect x="636" y="252" width="212" height="48" rx="24" fill="#131D33" stroke="#3DDC97" stroke-width="2"/>
  <text x="742" y="283" text-anchor="middle" fill="#3DDC97" font-family="Consolas, 'Cascadia Mono', monospace" font-size="20" font-weight="bold">ready-for-click</text>

  <rect x="1056" y="72" width="472" height="256" rx="24" fill="#131D33"/>
  <text x="1088" y="115" fill="#9BA8C0" font-family="Consolas, 'Cascadia Mono', monospace" font-size="16">deterministic pipeline</text>

  <line x1="1126" y1="192" x2="1182" y2="192" stroke="#7AA2F7" stroke-width="3"/>
  <line x1="1218" y1="192" x2="1274" y2="192" stroke="#7AA2F7" stroke-width="3"/>
  <line x1="1310" y1="192" x2="1366" y2="192" stroke="#7AA2F7" stroke-width="3"/>
  <line x1="1402" y1="192" x2="1458" y2="192" stroke="#7AA2F7" stroke-width="3"/>

  <circle cx="1108" cy="192" r="18" fill="#0B1220" stroke="#7AA2F7" stroke-width="2.5"/>
  <circle cx="1200" cy="192" r="18" fill="#0B1220" stroke="#7AA2F7" stroke-width="2.5"/>
  <circle cx="1292" cy="192" r="18" fill="#0B1220" stroke="#7AA2F7" stroke-width="2.5"/>
  <circle cx="1384" cy="192" r="18" fill="#0B1220" stroke="#7AA2F7" stroke-width="2.5"/>
  <circle cx="1476" cy="192" r="18" fill="#3DDC97" stroke="#3DDC97" stroke-width="2.5"/>

  <text x="1108" y="240" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15">scope</text>
  <text x="1200" y="240" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15">hunt</text>
  <text x="1292" y="240" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15">gate</text>
  <text x="1384" y="240" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15">desk</text>
  <text x="1476" y="240" text-anchor="middle" fill="#3DDC97" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15" font-weight="bold">click</text>

  <text x="1292" y="296" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, 'Cascadia Mono', monospace" font-size="14">exit 0 advances · non-zero stops</text>
</svg>
```

- [x] **Step 3: Write `docs/assets/banner-light.svg`**

Use the `write` tool to create `C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree\docs\assets\banner-light.svg` with this exact content:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400" viewBox="0 0 1600 400" role="img" aria-label="dsh-bugbounty-skills — evidence-gated bug-bounty engine for DeepSeek Harness">
  <rect x="0" y="0" width="1600" height="400" fill="#FFFFFF"/>
  <rect x="0" y="0" width="8" height="400" fill="#3DDC97"/>
  <rect x="8" y="398" width="1592" height="2" fill="#F1F5FB"/>

  <rect x="72" y="76" width="5" height="20" fill="#3DDC97"/>
  <text x="88" y="93" fill="#475569" font-family="Consolas, 'Cascadia Mono', monospace" font-size="18" font-weight="bold" letter-spacing="1.5">DEEPSEEK HARNESS · BUG BOUNTY MOTOR</text>

  <text x="72" y="168" fill="#0B1220" font-family="Consolas, 'Cascadia Mono', monospace" font-size="52" font-weight="bold">dsh-bugbounty-skills</text>
  <text x="72" y="215" fill="#475569" font-family="'Segoe UI', Arial, sans-serif" font-size="25">Evidence-gated autonomous bug-bounty engine</text>

  <rect x="72" y="252" width="172" height="48" rx="24" fill="#F1F5FB" stroke="#3B6BD6" stroke-width="1.5"/>
  <text x="158" y="283" text-anchor="middle" fill="#0B1220" font-family="'Segoe UI', Arial, sans-serif" font-size="20">15 DSH skills</text>

  <rect x="260" y="252" width="192" height="48" rx="24" fill="#F1F5FB" stroke="#3B6BD6" stroke-width="1.5"/>
  <text x="356" y="283" text-anchor="middle" fill="#0B1220" font-family="'Segoe UI', Arial, sans-serif" font-size="20">Evidence-gated</text>

  <rect x="468" y="252" width="152" height="48" rx="24" fill="#F1F5FB" stroke="#3B6BD6" stroke-width="1.5"/>
  <text x="544" y="283" text-anchor="middle" fill="#0B1220" font-family="'Segoe UI', Arial, sans-serif" font-size="20">A×B matrix</text>

  <rect x="636" y="252" width="212" height="48" rx="24" fill="#F1F5FB" stroke="#128A55" stroke-width="2"/>
  <text x="742" y="283" text-anchor="middle" fill="#0B1220" font-family="Consolas, 'Cascadia Mono', monospace" font-size="20" font-weight="bold">ready-for-click</text>

  <rect x="1056" y="72" width="472" height="256" rx="24" fill="#F1F5FB"/>
  <text x="1088" y="115" fill="#475569" font-family="Consolas, 'Cascadia Mono', monospace" font-size="16">deterministic pipeline</text>

  <line x1="1126" y1="192" x2="1182" y2="192" stroke="#3B6BD6" stroke-width="3"/>
  <line x1="1218" y1="192" x2="1274" y2="192" stroke="#3B6BD6" stroke-width="3"/>
  <line x1="1310" y1="192" x2="1366" y2="192" stroke="#3B6BD6" stroke-width="3"/>
  <line x1="1402" y1="192" x2="1458" y2="192" stroke="#3B6BD6" stroke-width="3"/>

  <circle cx="1108" cy="192" r="18" fill="#FFFFFF" stroke="#3B6BD6" stroke-width="2.5"/>
  <circle cx="1200" cy="192" r="18" fill="#FFFFFF" stroke="#3B6BD6" stroke-width="2.5"/>
  <circle cx="1292" cy="192" r="18" fill="#FFFFFF" stroke="#3B6BD6" stroke-width="2.5"/>
  <circle cx="1384" cy="192" r="18" fill="#FFFFFF" stroke="#3B6BD6" stroke-width="2.5"/>
  <circle cx="1476" cy="192" r="18" fill="#3DDC97" stroke="#128A55" stroke-width="2.5"/>

  <text x="1108" y="240" text-anchor="middle" fill="#475569" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15">scope</text>
  <text x="1200" y="240" text-anchor="middle" fill="#475569" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15">hunt</text>
  <text x="1292" y="240" text-anchor="middle" fill="#475569" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15">gate</text>
  <text x="1384" y="240" text-anchor="middle" fill="#475569" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15">desk</text>
  <text x="1476" y="240" text-anchor="middle" fill="#0B1220" font-family="Consolas, 'Cascadia Mono', monospace" font-size="15" font-weight="bold">click</text>

  <text x="1292" y="296" text-anchor="middle" fill="#475569" font-family="Consolas, 'Cascadia Mono', monospace" font-size="14">exit 0 advances · non-zero stops</text>
</svg>
```

- [x] **Step 4: Render both PNGs and verify dimensions/sizes**

Run in PowerShell:

```powershell
$wt = "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
python "$env:TEMP\dshab-banner-helpers.py" "$wt\docs\assets\banner-dark.svg" "$wt\docs\assets\banner-dark.png" 1600 400
python "$env:TEMP\dshab-banner-helpers.py" "$wt\docs\assets\banner-light.svg" "$wt\docs\assets\banner-light.png" 1600 400
python "$env:TEMP\dshab-verify-readme.py" $wt banners
```

Expected: two `OK banner-...png 1600x400 ... bytes` lines (each size well below 500,000 bytes), then `PASS (banners)` and `$LASTEXITCODE -eq 0`.

- [x] **Step 5: Visually inspect both rendered PNGs**

Call `read_image` on:
- `C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree\docs\assets\banner-dark.png`
- `C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree\docs\assets\banner-light.png`

Check: all text legible and high-contrast, chips contain their labels without clipping, no overlaps between text and nodes, right panel inside the frame with equal margins. If a defect is visible, edit the SVG geometry, re-run Step 4, and re-inspect with `read_image` before continuing.

- [x] **Step 6: Commit banner sources and PNGs**

Run:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
Set-Location "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
git add docs/assets/banner-dark.svg docs/assets/banner-dark.png docs/assets/banner-light.svg docs/assets/banner-light.png
git commit -m "docs: add dark and light hero banners"
git status --porcelain
```

Expected: commit succeeds on `feat/readme-homepage`; `git status --porcelain` is empty.

---

## Task 3: Social Preview Card (1280×640 PNG)

**Files:**
- Create: `$env:TEMP\dshab-social-preview.svg` (temporary SVG source outside git, never committed)
- Create: `docs/assets/social-preview.png`

- [x] **Step 1: Write the temporary social preview SVG**

Use the `write` tool to create `C:\Users\Yuri\AppData\Local\Temp\dshab-social-preview.svg` with this exact content:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640" role="img" aria-label="dsh-bugbounty-skills — evidence-gated autonomous bug-bounty engine">
  <defs>
    <linearGradient id="sp-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0B1220"/>
      <stop offset="100%" stop-color="#101B30"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1280" height="640" fill="url(#sp-bg)"/>
  <rect x="0" y="0" width="1280" height="8" fill="#3DDC97"/>

  <rect x="64" y="88" width="6" height="24" fill="#3DDC97"/>
  <text x="82" y="108" fill="#3DDC97" font-family="Consolas, monospace" font-size="20" font-weight="bold" letter-spacing="2">DEEPSEEK HARNESS · BUG BOUNTY MOTOR</text>

  <text x="64" y="204" fill="#E6EDF3" font-family="Consolas, monospace" font-size="60" font-weight="bold">dsh-bugbounty-skills</text>
  <text x="64" y="262" fill="#9BA8C0" font-family="'Segoe UI', Arial, sans-serif" font-size="32">Evidence-gated autonomous bug-bounty engine</text>

  <rect x="64" y="310" width="190" height="56" rx="28" fill="#131D33" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="159" y="346" text-anchor="middle" fill="#E6EDF3" font-family="'Segoe UI', Arial, sans-serif" font-size="22">15 DSH skills</text>

  <rect x="274" y="310" width="212" height="56" rx="28" fill="#131D33" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="380" y="346" text-anchor="middle" fill="#E6EDF3" font-family="'Segoe UI', Arial, sans-serif" font-size="22">Evidence-gated</text>

  <rect x="506" y="310" width="176" height="56" rx="28" fill="#131D33" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="594" y="346" text-anchor="middle" fill="#E6EDF3" font-family="'Segoe UI', Arial, sans-serif" font-size="22">A×B matrix</text>

  <rect x="702" y="310" width="236" height="56" rx="28" fill="#131D33" stroke="#3DDC97" stroke-width="2"/>
  <text x="820" y="346" text-anchor="middle" fill="#3DDC97" font-family="Consolas, monospace" font-size="22" font-weight="bold">ready-for-click</text>

  <rect x="64" y="390" width="1152" height="136" rx="20" fill="#131D33" stroke="#7AA2F7" stroke-opacity="0.4" stroke-width="1.5"/>
  <line x1="200" y1="446" x2="420" y2="446" stroke="#7AA2F7" stroke-width="3"/>
  <line x1="420" y1="446" x2="640" y2="446" stroke="#7AA2F7" stroke-width="3"/>
  <line x1="640" y1="446" x2="860" y2="446" stroke="#7AA2F7" stroke-width="3"/>
  <line x1="860" y1="446" x2="1080" y2="446" stroke="#7AA2F7" stroke-width="3"/>

  <circle cx="200" cy="446" r="20" fill="#0B1220" stroke="#7AA2F7" stroke-width="3"/>
  <circle cx="420" cy="446" r="20" fill="#0B1220" stroke="#7AA2F7" stroke-width="3"/>
  <circle cx="640" cy="446" r="20" fill="#0B1220" stroke="#7AA2F7" stroke-width="3"/>
  <circle cx="860" cy="446" r="20" fill="#0B1220" stroke="#7AA2F7" stroke-width="3"/>
  <circle cx="1080" cy="446" r="20" fill="#3DDC97" stroke="#3DDC97" stroke-width="3"/>

  <text x="200" y="503" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, monospace" font-size="20">scope</text>
  <text x="420" y="503" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, monospace" font-size="20">hunt</text>
  <text x="640" y="503" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, monospace" font-size="20">gate</text>
  <text x="860" y="503" text-anchor="middle" fill="#9BA8C0" font-family="Consolas, monospace" font-size="20">desk</text>
  <text x="1080" y="503" text-anchor="middle" fill="#3DDC97" font-family="Consolas, monospace" font-size="20" font-weight="bold">click</text>

  <text x="64" y="576" fill="#9BA8C0" font-family="Consolas, monospace" font-size="22">github.com/Lob0Garou/dsh-bugbounty-skills</text>
</svg>
```

- [x] **Step 2: Render and run asset checks**

Run in PowerShell:

```powershell
$wt = "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
python "$env:TEMP\dshab-banner-helpers.py" "$env:TEMP\dshab-social-preview.svg" "$wt\docs\assets\social-preview.png" 1280 640
python "$env:TEMP\dshab-verify-readme.py" $wt assets
```

Expected: `OK social-preview.png 1280x640 ... bytes` and `PASS (assets)` with exit code 0.

- [x] **Step 3: Visually inspect the social preview PNG**

Call `read_image` on `C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree\docs\assets\social-preview.png`.

Check: no text overlap, chips fit labels, pipeline labels clear of circles, repo URL readable with bottom margin inside frame, no external logos or target names. If a defect appears, edit the temp SVG, re-run Step 2, and re-inspect with `read_image` before committing.

- [x] **Step 4: Commit only `docs/assets/social-preview.png`**

Run:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
Set-Location "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
git add docs/assets/social-preview.png
git commit -m "docs: add social preview card"
git status --porcelain
git ls-files docs/assets
```

Expected: commit succeeds, `git status --porcelain` is empty, and `git ls-files docs/assets` prints exactly these five paths (and nothing else):
- `docs/assets/banner-dark.png`
- `docs/assets/banner-dark.svg`
- `docs/assets/banner-light.png`
- `docs/assets/banner-light.svg`
- `docs/assets/social-preview.png`

---

## Task 4: Rewrite `README.md` and Verify Links, Anchors, and Mermaid

**Files:**
- Modify (full replacement): `README.md`

- [x] **Step 1: Replace `README.md` with the exact content below**

Use the `write` tool to overwrite `C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree\README.md` with this exact content:

````markdown
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.png">
  <img alt="dsh-bugbounty-skills — evidence-gated bug-bounty engine for DeepSeek Harness" src="docs/assets/banner-light.png">
</picture>

# dsh-bugbounty-skills

**Evidence-gated autonomous bug-bounty engine for DeepSeek Harness (DSH).**

[![tests](https://github.com/Lob0Garou/dsh-bugbounty-skills/actions/workflows/tests.yml/badge.svg)](https://github.com/Lob0Garou/dsh-bugbounty-skills/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![DSH skills](https://img.shields.io/badge/DSH%20skills-15-blue)
![Node](https://img.shields.io/badge/Node-24-339933)

Fifteen DSH skills plus a deterministic Node motor that takes a scoped target from program selection to a submission-ready package. Every request is scope-checked, every finding carries raw evidence, and the pipeline stops at `ready-for-click` for the final human submit.

### Em português

Motor de bug bounty autônomo e **evidence-gated** para o DeepSeek Harness (DSH): 15 skills + um motor determinístico em Node que leva um alvo com escopo até um pacote pronto para envio. Cada requisição passa por gate de escopo, cada achado precisa de prova bruta (request/response com SHA-256) e o pipeline para em **`ready-for-click`** — o clique final é sempre seu. Comece por [Quickstart](#quickstart), [Skills](#skills) ou [How it works in 30 seconds](#how-it-works-in-30-seconds).

## Why this exists

Autonomous hunters fail in predictable ways: invented endpoints, duplicate reports, scope drift, and findings with no reproducible wire trace. This repository encodes the control layer for those failure modes — the model proposes hypotheses, and deterministic gates decide what counts as evidence and when a case can move forward. Hunting runs with low intervention and stops before platform submission.

- **Scope-first, fail-closed** — `scope-first.mjs` and `esteira` preflight fail closed (preflight exit codes 0, 2–10) without valid scope, target, state, evidence trail, and model lock.
- **Receipts, not claims** — findings carry raw request/response evidence with SHA-256 metadata, tracked in a hypothesis graph and checked by `hunt-closure-gate.mjs` (Path A proof or Path B 7 mechanical floors).
- **A×B authorization matrix** — two test accounts run a 7-operation object lifecycle (open/read, edit, delete, download, share/role, export/job/webhook, revoke + replay) so IDOR/BAC cannot pass on owned-object self-access.
- **Human hard stop** — `bug-bounty-submission` runs sibling expansion, VRT guard, and the Neon readiness gate (maximum 2 fix rounds); 0 blockers produces `approved-package` and `ready-for-click`, never an automatic submission.

## How it works in 30 seconds

```mermaid
flowchart LR
  T["Target URL or<br/>target-radar"] --> S["Scope gate<br/>scope-first + preflight"]
  S --> H["Hunt loop<br/>hypothesis graph · A×B matrix · receipts"]
  H --> G{"Closure gate<br/>Path A proof or<br/>Path B 7 floors"}
  G -->|exit 0| D["Submission desk<br/>VRT guard · readiness gate"]
  D --> R["ready-for-click<br/>human final click"]
  S -->|blocked| X["Stop before<br/>any request"]
```

Full anatomy and exit-code contract: [repository system design](docs/repository-system-design.md) and [bug-hunt-engine system design](docs/bug-hunt-engine-system-design.md).

## Quickstart

**Prerequisites:** DeepSeek Harness (DSH) using `~/.dsh`, Node.js 24, and PowerShell on Windows for the installer. Firecrawl Local harvesters are optional and use the WSL `Ubuntu-24.04` shim installed into `~/.dsh/bin`.

1. Clone:

```powershell
git clone https://github.com/Lob0Garou/dsh-bugbounty-skills.git
cd dsh-bugbounty-skills
```

2. Preview and install (existing skills are backed up under `.flow-backups`):

```powershell
.\scripts\install-skills.ps1 -WhatIf
.\scripts\install-skills.ps1
```

To also install `config/dsh-AGENTS.md` into `%USERPROFILE%\.dsh\AGENTS.md`, add `-InstallAgentsMd` to the install command.

Optional Firecrawl Local harvesters require `firecrawl-local` installed inside your WSL distro. Review and edit the distro and binary path in [`bin/firecrawl-local.cmd`](bin/firecrawl-local.cmd) and [`config/mcp-firecrawl-local.patch.yml`](config/mcp-firecrawl-local.patch.yml) to match your machine before applying the MCP config.

3. Trigger on a direct target URL:

```text
Use bug-bounty-autopilot on this target: https://hackerone.com/TARGET (or https://bugcrowd.com/engagements/TARGET).
Run Stage 0 -> Stage 4 autonomously (Account A + Account B, A×B matrix, Firecrawl Local, Swarm, Target Intel, Neon Force, P4/P5 chaining, Submission Desk + Neon High gate with at most 2 fix rounds) and stop at ready-for-click for my final click.
```

<details>
<summary>Autonomous target radar</summary>

```text
Use bug-bounty-autopilot starting with bug-bounty-target-radar to select the best active program within scope and low noise.
Run Stage 0 -> Stage 4 autonomously (Account A + Account B, A×B matrix, Firecrawl Local, Swarm, Target Intel, Neon Force, P4/P5 chaining, Submission Desk + Neon High gate with at most 2 fix rounds) and stop at ready-for-click for my final click.
```

</details>

Run the standalone suite (**23 test files / 119 tests** — same discovery command as GitHub Actions on `windows-latest`):

```powershell
$ErrorActionPreference = 'Stop'
$tests = Get-ChildItem -Recurse -File -Filter '*.test.mjs' |
  Where-Object { $_.FullName -notmatch 'node_modules' } |
  ForEach-Object { $_.FullName }
if (-not $tests) { throw 'No test files found' }
$env:NODE_OPTIONS = '--test-isolation=none'
node --test @tests
```

## Skills

Each link opens that skill's policy entry point.

**Orchestration (2)**
- [`bug-bounty-autopilot`](skills/bug-bounty-autopilot/SKILL.md) — five-stage master orchestrator from target or radar to `ready-for-click`.
- [`bug-bounty-target-radar`](skills/bug-bounty-target-radar/SKILL.md) — ranks active programs by scope fit, competition, and surface yield.

**Hunting (5)**
- [`bug-hunt-engine`](skills/bug-hunt-engine/SKILL.md) — exploitation engine: hypothesis graph, A×B, wire-first proof, regression diff.
- [`bug-bounty-swarm`](skills/bug-bounty-swarm/SKILL.md) — parallel hunter waves: Onda 0A/0B, seven specialist lanes incl. `killer`.
- [`deep-asset-hunt`](skills/deep-asset-hunt/SKILL.md) — persistent single-asset loop with sealed packets and blind dual-model review.
- [`link-strike`](skills/link-strike/SKILL.md) — link or host to passive recon, evidence artifact, and model dispatch.
- [`strix-pentest`](skills/strix-pentest/SKILL.md) — black-box offensive executor via WSL with scope preflight and result triage.

**Intelligence & escalation (4)**
- [`target-intel`](skills/target-intel/SKILL.md) — docs/JS intelligence, research corpus retrieval, and investigation plans.
- [`neon-force`](skills/neon-force/SKILL.md) — Neon/Hydrogen orchestrator swarm over captured live state and artifacts.
- [`neon-hunt`](skills/neon-hunt/SKILL.md) — Gemini 4 Neon artifact review with the v3 evidence rubric and scope/duplicate gates.
- [`bug-bounty-frontier`](skills/bug-bounty-frontier/SKILL.md) — second opinion on evidence summaries to find what local scans missed.

**Evidence & submission (3)**
- [`artex-evidence-review`](skills/artex-evidence-review/SKILL.md) — evidence grading and artifact verification.
- [`bug-bounty-submission`](skills/bug-bounty-submission/SKILL.md) — VRT guard, readiness gate, packaging, and `ready-for-click` desk.
- [`fast-browser`](skills/fast-browser/SKILL.md) — 3-tier `hb_*` browser routing with isolated multi-account sessions.

**Utility (1)**
- [`hacking-tools`](skills/hacking-tools/SKILL.md) — lookup in the curated 868-tool, 50-category catalog by current barrier.

## Safety model

- **Scope gate before requests** — `scope-first.mjs` and preflight fail closed (non-zero exit codes) until scope and state are valid.
- **Verifiable evidence** — proof requires raw request/response artifacts with hashes; hypotheses and dead ends live in `state/`.
- **Duplicate pressure** — `prior-art-gate.mjs` combines structural fingerprinting, root-cause clustering, and duplicate-clock scoring before PoC spend.
- **No autonomous submission** — final status is `ready-for-click`; only the operator submits to a platform.

Run this tooling only against targets in scope of a program you are authorized to test.

## Repository layout & deep dives

```text
skills/                15 DSH skill packs (SKILL.md entry points + references)
bugbounty-ops/
  esteira/             engagement state machine, queue, preflight
  motor/               hypothesis graph, hunt arsenal, closure gate, prior-art gate, waves
  tools/               submission-desk, VRT/readiness gates, harvesters, cookie safety
  deep-hunt/           blind dual-model review, decision engine, SQLite state store
  lib/                 engagement paths, radar intel, scaledown, target handoff
plugins/               dsh-vuln-board, dsh-hunt-live, dsh-new-hunt (server routes + client UI)
docs/                  system-design docs and eight rendered diagram sets
scripts/ config/ bin/  installer, healthcheck, MCP patch, AGENTS.md, Firecrawl Local shim
```

This repo ships policy and the deterministic motor. Runtime engagement state (`engagements/<slug>/`, `scopes/`, `runs/`, `SUBMITS/`) stays on disk and is git-ignored.

| Closure gate (Path A / Path B) | Repository map |
| :---: | :---: |
| [<img src="docs/diagrams/06-closure-gate.png" alt="Closure gate — Path A proof or Path B 7 floors" width="440">](docs/repository-system-design.md) | [<img src="docs/diagrams/02-repo-map.png" alt="Repository container map" width="440">](docs/repository-system-design.md) |

- [bug-hunt-engine system design](docs/bug-hunt-engine-system-design.md) — F1–F7 pipeline, exit-code contract, closure floors.
- [Repository system design](docs/repository-system-design.md) — 8 diagrams: context, repo map, pipeline, data flow, exit codes, closure gate, deep-hunt, sequence.

## Contributing

- Keep policy in `skills/` and deterministic logic in `bugbounty-ops/`; avoid hiding business logic only in prose.
- Run the Quickstart test suite before opening a pull request; CI runs on `windows-latest` with Node 24.
- Do not commit engagement dumps, credentials, cookies, or `.env` files (`engagements/`, `scopes/`, `runs/`, `*.pem`, `*.key` are git-ignored).

## License

MIT © 2026 Yuri Queiroz. See [LICENSE](LICENSE).
````

- [x] **Step 2: Run full verifier (green)**

Run in PowerShell:

```powershell
$wt = "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
python "$env:TEMP\dshab-verify-readme.py" $wt all
Write-Output "exit=$LASTEXITCODE"
```

Expected: `PASS (all)` and `exit=0`.

- [x] **Step 3: Render-check the README Mermaid diagram**

Run in PowerShell:

```powershell
Set-Location "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
$readme = Get-Content .\README.md -Raw
$m = [regex]::Match($readme, '(?s)```mermaid\r?\n(.*?)```')
if (-not $m.Success) { throw 'Mermaid block not found' }
$src = $m.Groups[1].Value.TrimEnd()
$b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($src)).Replace('+','-').Replace('/','_').TrimEnd('=')
$out = Join-Path $env:TEMP 'dshab-readme-mermaid.svg'
$code = & curl.exe -s -o $out -w '%{http_code}' "https://mermaid.ink/svg/$b64"
$body = Get-Content $out -Raw
if ($code -ne '200' -or $body -notmatch '<svg' -or $body -match 'Syntax error') { throw "Mermaid render failed: HTTP $code" }
Write-Output "Mermaid OK (HTTP 200, $($body.Length) bytes)"
```

Expected: `Mermaid OK (HTTP 200, ... bytes)` and exit code 0.

- [x] **Step 4: Commit the README replacement**

Run:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
Set-Location "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
git add README.md
git commit -m "docs: rewrite README as layered evidence-gated landing page"
git status --porcelain
```

Expected: commit succeeds; `git status --porcelain` is empty.

---

## Task 5: Full Regression Gate and Clean-Diff Audit

**Files:**
- No files created or modified in git.

- [x] **Step 1: Run the full Node test suite using the CI command**

Run in PowerShell:

```powershell
Set-Location "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
$tests = Get-ChildItem -Recurse -File -Filter '*.test.mjs' |
  Where-Object { $_.FullName -notmatch 'node_modules' } |
  ForEach-Object { $_.FullName }
$env:NODE_OPTIONS = '--test-isolation=none'
$out = & node --test @tests 2>&1 | Out-String
$lines = $out -split "`n"
$lines | Select-Object -Last 12
Write-Output "node_exit=$LASTEXITCODE"
$code = $LASTEXITCODE
if ($code -ne 0 -or $out -notmatch 'tests 119' -or $out -notmatch 'pass 119' -or $out -notmatch 'fail 0') { throw "Test suite failed (exit=$code)" }
Write-Output "Tests verified: 23 files, 119 tests, 0 failures"
```

Expected: `node_exit=0`, `tests 119`, `pass 119`, `fail 0`, and `Tests verified: 23 files, 119 tests, 0 failures`.

- [x] **Step 2: Audit diff scope and cleanliness**

Run:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
Set-Location "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
git status --porcelain
git fetch origin main
git diff --name-only origin/main...HEAD
```

Expected:
- `git status --porcelain` prints nothing.
- `git diff --name-only origin/main...HEAD` lists **only** these paths (order may vary):
  - `README.md`
  - `docs/assets/banner-dark.png`
  - `docs/assets/banner-dark.svg`
  - `docs/assets/banner-light.png`
  - `docs/assets/banner-light.svg`
  - `docs/assets/social-preview.png`
  - `docs/superpowers/plans/2027-01-01-readme-homepage.md`
  - `docs/superpowers/specs/2027-01-01-readme-homepage-design.md`

No `skills/`, `bugbounty-ops/`, `plugins/`, `.github/`, `scripts/`, or `config/` files appear in the diff.

---

## Task 6: Publish to `main` and Update GitHub About (Approval-Gated)

**Precondition — DO NOT RUN Steps 1–5 until the operator has explicitly approved `git push` and public metadata changes.** Per workspace `AGENTS.md`, `git push` requires explicit user approval. If approval has not been given, stop after Task 5 and report the branch name, commit SHA, and verification results.

**Files / External State:**
- Remote branch `main` on `Lob0Garou/dsh-bugbounty-skills`
- GitHub repository `description`, `homepage`, and `topics`

- [ ] **Step 1: Verify fast-forward safety before pushing**

Run:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
Set-Location "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
git status --porcelain
git fetch origin main
git merge-base --is-ancestor origin/main HEAD
Write-Output "ancestor_exit=$LASTEXITCODE"
git rev-parse --short HEAD
```

Expected: `status --porcelain` empty, `ancestor_exit=0` (push will be a clean fast-forward), and a commit SHA printed.

- [ ] **Step 2: Push `feat/readme-homepage` to `main` (fast-forward, no force)**

Run:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
Set-Location "C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree"
git push origin feat/readme-homepage:main
if ($LASTEXITCODE -ne 0) { throw 'git push failed — do not force-push; inspect origin/main' }
git fetch origin main
git rev-parse origin/main
git rev-parse HEAD
```

Expected: `main -> main` fast-forward in push output, and `git rev-parse origin/main` equals `git rev-parse HEAD`.

- [ ] **Step 3: Apply GitHub About description, homepage, and topics**

Run (PowerShell variable `$repoHome` is used because `$home` is case-insensitively the read-only automatic variable `$HOME`):

```powershell
$desc = 'Evidence-gated autonomous bug-bounty engine for DeepSeek Harness: 15 DSH skills + deterministic Node motor with scope-first gates, raw-HTTP evidence receipts, A×B authorization matrix, duplicate gate, and a human ready-for-click stop.'
$repoHome = 'https://github.com/Lob0Garou/dsh-bugbounty-skills/blob/main/docs/repository-system-design.md'
gh repo edit Lob0Garou/dsh-bugbounty-skills --description $desc --homepage $repoHome --add-topic agent-skills --add-topic ai-agents --add-topic bug-bounty --add-topic bug-bounty-tools --add-topic deepseek-harness --add-topic dsh --add-topic security --add-topic security-tools --add-topic vulnerability-research
if ($LASTEXITCODE -ne 0) { throw 'gh repo edit failed' }
```

Expected: exit code 0.

- [ ] **Step 4: Verify remote README and About metadata via GitHub API**

Run:

```powershell
$view = gh repo view Lob0Garou/dsh-bugbounty-skills --json nameWithOwner,description,homepageUrl,repositoryTopics,defaultBranchRef | ConvertFrom-Json
$view | ConvertTo-Json -Depth 5
Write-Output ('topics=' + (($view.repositoryTopics | ForEach-Object { $_.name }) -join ','))

$api = gh api repos/Lob0Garou/dsh-bugbounty-skills/contents/README.md | ConvertFrom-Json
$raw = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($api.content))
Write-Output ('remote README has banner=' + $raw.Contains('docs/assets/banner-light.png'))
Write-Output ('remote README has PT block=' + $raw.Contains('### Em português'))
Write-Output ('remote README has snapshot=' + ($raw.Contains('Campaign Snapshot') -or $raw.Contains('Confirmed payouts')))
```

Expected:
- `nameWithOwner` = `Lob0Garou/dsh-bugbounty-skills`, `homepageUrl` = the `docs/repository-system-design.md` URL.
- `topics` contains exactly the 9 topics (all 5 previous plus `ai-agents`, `bug-bounty-tools`, `security-tools`, `vulnerability-research`), none missing.
- `remote README has banner=True`, `remote README has PT block=True`, `remote README has snapshot=False`.

Also sync the local main worktree branch so it is not left behind:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -like 'GIT_CONFIG*' } | ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }
git -C "C:\Users\Yuri\AppData\Local\Temp\dsh-autobugbounty-design" pull --ff-only origin main
```

Expected: `Fast-forward` output (or already up to date after sync) and exit code 0.

- [ ] **Step 5: Report and hand off the manual social preview upload**

Print in the final operator-facing summary:
- The merged commit SHA on `origin/main` and the GitHub URL `https://github.com/Lob0Garou/dsh-bugbounty-skills`.
- The social preview PNG URL: `https://github.com/Lob0Garou/dsh-bugbounty-skills/blob/main/docs/assets/social-preview.png`.
- Instruction: open `https://github.com/Lob0Garou/dsh-bugbounty-skills/settings`, scroll to **Social preview**, click **Upload an image** (or **Edit** → **Upload an image**), and upload local file `C:\Users\Yuri\AppData\Local\Temp\dshab-readme-worktree\docs\assets\social-preview.png` (1280×640, < 1 MB), then **Save changes**.
- Remind the operator that temporary helper scripts live only in `%TEMP%` and are not part of the repository.
