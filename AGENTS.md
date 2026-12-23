# OnegaShop — Agent Working Rules

## Environment & Autonomous Workflow
- This repository runs on the Linux server with full Docker Compose, Node.js, npm, and Git access.
- **Tests:** You are allowed and expected to write and run automated tests (e.g. Jest unit tests, build checks, and live HTTP verification) directly.
- **Docker & Containers:** After code or configuration updates, build affected workspaces and restart/rebuild the Docker Compose containers yourself (`docker compose restart <services>` or `docker compose up -d --build` when dependencies/Dockerfiles/env change), inspect container logs to verify zero runtime errors, and verify live endpoints (`http://localhost:3005`, `http://localhost:3000`).
- **Git Commits & Push:** After verifying your changes, commit locally using **explicit file paths** (`git add path1 path2 ...`, never `git add -A` or `git add .`) and push to the remote repository (`git push`) yourself.
- **Never commit secrets or private local files:** Never stage `.env`, `CONTEXT.md`, `backups/`, or unintended local assets.

## Project Safety & Engineering Guardrails
- **ArmSoft Trade (ՀԾ-Առևտուր 7.x) MS SQL Server (`TDefault_65`):** Direct SQL access MUST remain strictly **READ-ONLY** (`SELECT` / `WITH` only, `WITH (NOLOCK)`). Never execute `INSERT`, `UPDATE`, `DELETE`, `ALTER`, `DROP`, or `TRUNCATE` against ArmSoft's SQL Server.
- **Visual Design System:** Preserve the Luminous Editorial Glassmorphism aesthetic (two-layer frosted glass surfaces using theme CSS variables `--salmon`, `--salmon-deep`, `--salmon-rgb`, `--salmon-soft-rgb`).
- **Trilingual Parity:** Every user-facing string (storefront and `/admin`) must be localized cleanly across English (`en`), Russian (`ru`), and Armenian (`arm`).
