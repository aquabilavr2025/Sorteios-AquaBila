<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project workflow

- Use one `codex/` branch and one pull request per feature. Commit only relevant files. The maintainer merges pull requests.
- Run `npm test`, `npm run typecheck` and `npm run lint` for changes. Review the diff and affected callers before opening a PR.
- For UI changes, capture desktop and mobile screenshots in `docs/screenshots/`. Label mocked data in the PR.
- Keep secrets, local environment files and generated Next.js output out of commits. Never stage the whole working tree blindly.
- Public UI lives in `src/components/draw`, admin UI in `src/components/admin`, shared logic in `src/lib` and route handlers in `src/app`.
- Follow the AquaBila reference at https://aquabila.vercel.app. Keep Portuguese (Portugal) UI copy and accessible keyboard controls.
