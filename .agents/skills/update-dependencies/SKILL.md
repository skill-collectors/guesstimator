---
name: update-dependencies
description: Update npm dependencies (non-major and major versions) across all guesstimator workspaces on a new local branch, verify with npm run check-all, and commit without pushing or opening a PR.
---

# Update Dependencies

Follow this workflow in order from the repository root.

## Rules

- **Do NOT push the branch, open a PR, or create GitHub issues.** Leave all work committed locally for the user to review and push.
- **Do NOT cherry-pick Dependabot branches.** Apply updates directly with npm as described below.
- **Never set `origin/main` as the new branch's upstream.** Never run `git branch <name> origin/main` or `git checkout -b <name> origin/main` without `--no-track` — the user has push access to `main`, so an upstream of `origin/main` would cause a later `git push` to overwrite remote `main`.
- **Respect `.github/dependabot.yml` ignore rules** (for example, keep `@types/node` on an even LTS major version).

## 1. Create a Branch and Verify Baseline

1. Ensure the working tree is clean, fetch `origin/main`, and create a dated branch with `--no-track` using today's date (`YYYY-MM-DD`):

   ```sh
   git fetch origin main
   git checkout --no-track -b YYYY-MM-DD-dependency-updates origin/main
   ```

2. Verify the new branch has **no** upstream tracking branch (`git rev-parse --abbrev-ref '@{u}'` must fail; if an upstream is set, immediately run `git branch --unset-upstream`).
3. Run the full check suite from the repository root:

   ```sh
   npm run check-all
   ```

   If the baseline fails on clean `origin/main`, stop and report the failure instead of updating dependencies.

## 2. Update Non-Major Versions

1. Update all non-major dependencies across the root and workspaces:

   ```sh
   npm update
   npm run check-all
   ```

2. Fix any failures caused by the updates and re-run `npm run check-all` until it passes.
3. If there are changes, commit them:

   ```sh
   git add -A
   git commit -m "Update non-major version dependencies"
   ```

## 3. Update Major Versions

1. List remaining outdated packages across the root and workspaces (`frontend`, `infra`):

   ```sh
   npm outdated
   ```

2. Update outdated packages to their latest versions in root `package.json` (including `overrides` if a package is pinned there), `frontend/package.json`, and `infra/package.json`, skipping anything ignored in `.github/dependabot.yml`.
3. Install and verify:

   ```sh
   npm install
   npm run check-all
   ```

4. If `npm run check-all` fails:
   - **Cause is unclear:** Revert the uncommitted major updates (`git checkout -- . && npm install`) and apply them one package (or tightly coupled ecosystem group, e.g. ESLint + plugins or SvelteKit + adapters) at a time, running `npm run check-all` after each.
   - **Cause is clear and migration is trivial:** Migrate the codebase and re-run `npm run check-all`.
   - **Migration is large enough to deserve its own task** (even if the migration path is well defined, e.g. a major framework upgrade like SvelteKit): Hold back only that package (and any tightly coupled dependencies), verify `npm run check-all` passes with the remaining updates, and note it in the final summary (error message, scope of the migration, and whether it addresses a security vulnerability so the user can file a follow-up task).
5. Commit the passing major updates (a single commit, or one commit per migration if multiple unrelated packages required code changes).

## 4. Final Verification and Summary

1. Confirm `npm run check-all` passes on `HEAD` and `git status` is clean.
2. Confirm the branch still has no upstream tracking branch (`git branch -vv`).
3. Report to the user:
   - The local branch name and commits created
   - Major version migrations performed
   - Any held-back major updates (with error details, findings, and security priority if applicable)
