<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project workflow

- For every new feature or change, create a fresh `codex/<feature>` branch from updated `main`. Never branch from another feature branch. Implement and validate the changes, commit only relevant files, push the branch and open a draft pull request. The maintainer merges pull requests.
- Run `npm test`, `npm run typecheck` and `npm run lint` for changes. Review the diff and affected callers before opening a PR.
- For UI changes, capture desktop and mobile screenshots in `docs/screenshots/`. Label mocked data in the PR.
- Show proof of UI changes in the final chat response with embedded screenshots or links, and report the validation results.
- Keep secrets, local environment files and generated Next.js output out of commits. Never stage the whole working tree blindly.
- Public UI lives in `src/components/draw`, admin UI in `src/components/admin`, shared logic in `src/lib` and route handlers in `src/app`.
- Follow the AquaBila reference at https://aquabila.vercel.app. Keep Portuguese (Portugal) UI copy and accessible keyboard controls.

## Ponytail skills

- Before any code change, read and apply the `ponytail:ponytail` skill. Use its default full level unless the user specifies another.
- After all changes and local checks, read and apply `ponytail:ponytail-review` to the final diff. Fix confirmed issues and review the updated diff before delivery.
- If a skill is unavailable, report it and follow the same minimal-change and review principles locally.

## Work locally

- Implement, run tests, build, inspect screenshots and validate changes locally.
- Do not create GitHub Actions, workflows, pipelines or other remote automation.
- Use GitHub only to manage feature branches and open or update pull requests.
- Do not deploy, change live Google Sheets or merge pull requests. The owner merges.
- Before each new feature, confirm the previous PR is merged and the working tree is clean. Fetch `origin`, switch to `main`, and pull `origin main` with `--ff-only`. Create `codex/<feature>` from that updated `main`, then implement. If the update fails, stop and report it without resetting local work.
- When the user requests changes to an open or pending PR, update its existing branch.
