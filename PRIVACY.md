# Privacy Policy — Portfolio Builder CMS

**Effective date:** 2026-12-26  
**App version:** 1.0.0

## Overview
**Portfolio Builder CMS** is a local-first desktop application that runs entirely on your own computer (`127.0.0.1`). We do **not** operate any backend servers, analytics, tracking, or advertising services.

## Data Collection
- **Personal data collected:** None.
- **Telemetry / analytics / crash reporting:** None.
- **Cookies or third-party trackers:** None.

## Local Storage
All content you enter (`data.json`), uploaded images (`app/static/`), app settings (`config.json`), and preview backups (`.cms_state/`) are stored **exclusively on your local device** in the application folder or the export folder you choose.

## External Connections
The app only accesses external services when you explicitly use them:
- **Git / GitHub publishing:** Runs your local `git` CLI to push your portfolio to the GitHub repository URL you provide. Authentication is handled by Windows **Git Credential Manager**; this app never stores your password or access tokens.
- **Google Fonts:** Live previews and exported portfolios may request font stylesheets from `fonts.googleapis.com` to render your chosen typography.
- **Feedback link:** Clicking **Feedback** opens your web browser to submit feedback or report an issue if you choose.

## Contact
If you have privacy questions or feedback, please open an issue in the project's GitHub repository.
