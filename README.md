# Multi-Theme Portfolio Builder CMS

A standalone, **100% local (`127.0.0.1`) FastAPI Portfolio Builder CMS** that lets anyone create, customise, live-preview, and export a high-craft developer portfolio hosted for free on **GitHub Pages**.

No hardcoded personal paths, single shared `data.json` schema across all themes and templates, and PyInstaller-ready (`sys._MEIPASS` safe) for future Windows `.exe` packaging via `pywebview` + `PyInstaller`.

---

## What's Inside

- **`themes/`** — **18 curated themes** stored as structured CSS variable files + `themes/registry.json` (adapted from `nutlope/hallmark` and `nextlevelbuilder/ui-ux-pro-max-skill`, refined with `heydamir/unslop` rules). See [THEMES_CATALOG.md](THEMES_CATALOG.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- **`templates/`** — **3 distinct structural layout templates** reading the exact same `data.json`:
  - `single-page-sticky` — Classic single-page scrolling portfolio with sticky navbar + `project.html?id=<slug>` detail view.
  - `split-sidebar` — Fixed left-column profile & section navigation sidebar with scrolling right showcase.
  - `editorial-grid` — Magazine/bento-grid hero layout with bold display typography and asymmetric lead project card.
- **`local_admin/`** — FastAPI backend (`main.py`) + Admin Dashboard UI (`index.html`) featuring:
  - **Theme Gallery** (search, category pills, visual swatch cards, one-click live switch)
  - **Style Customiser** (override colours, fonts, border radius, card style: `flat` | `bordered` | `elevated` | `glass`, plus Reset to Theme Defaults)
  - **Layout Builder** (switch templates, reorder sections with Move Up/Down, toggle visibility, set left/center alignment and 1/2/3 grid columns)
  - **Live Preview Pane** (side-by-side or full-width iframe with Desktop & Mobile `390px` viewport toggles)
  - **One-Click Export Portfolio** modal (saves last target folder in local `config.json`)
- **`data.json`** — Single shared content + `theme` + `layout` schema.

---

## Quick Start (Local CMS)

### 1. Install dependencies
Requires **Python 3.11+** (tested on Python 3.13) and **Git**.

```powershell
cd path\to\portfolio_cms_template
pip install -r requirements.txt
```

### 2. Launch the CMS
Double-click **`local_admin\start_admin.bat`**, or run:

```powershell
cd local_admin
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Open **http://127.0.0.1:8000** in your browser.

---

## Customising & Exporting Your Portfolio

1. Fill in your details once in the **Content** tabs (Profile, About, Skills, Experience, Projects, Achievements, Certifications, Custom Sections, Contact).
2. Open **Theme Gallery** to browse and switch between all 18 themes instantly.
3. Fine-tune colours, fonts, border radius, and card surfaces in **Style Customiser**.
4. Switch between `single-page-sticky`, `split-sidebar`, and `editorial-grid` in **Layout Builder**, and reorder/toggle sections.
5. Toggle **Desktop / Mobile (390px)** in the **Live Preview** pane to verify spacing and mobile reflow.
6. Click **Export Portfolio**, pick any target folder (e.g., `F:\my-portfolio-site`), and click **Export Now**.

The exported folder is completely standalone and contains:
- `index.html`, `project.html`, `layout.css`, `base.css`, `content-loader.js`
- `themes/` (`registry.json` + theme CSS files)
- `assets/` (uploaded portrait & project images)
- `data.json` & `.nojekyll`

---

## Connecting the Exported Folder to GitHub Pages

1. Create a **public** repository on GitHub (e.g., `portfolio` or `<username>.github.io`).
2. Inside your **exported folder**, push to GitHub:
   ```powershell
   cd path\to\exported-folder
   git init
   git branch -M main
   git add -A
   git commit -m "Initial portfolio"
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages → Build and deployment → Source** and select **Deploy from a branch** (`main` / `/ (root)`).
4. Your portfolio goes live in ~1–2 minutes!

To update later, export to the same folder (the CMS remembers it in `config.json`) and push again—or click **Publish** if editing directly inside a cloned repo.

---

## Desktop App Packaging Notes (`pywebview` + `PyInstaller`)

All backend file paths use `pathlib` helpers (`get_resource_root()` / `get_user_root()`) compatible with PyInstaller's `sys._MEIPASS`, so wrapping `local_admin/main.py` in a `pywebview` window and bundling `themes/`, `templates/`, and `local_admin/index.html` via `--add-data` requires no path rewrites.
