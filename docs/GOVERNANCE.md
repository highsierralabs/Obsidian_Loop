# Repository governance

This repository follows the git governance baseline, version 1.1
(https://github.com/highsierralabs/Git_Governance/blob/main/BASELINE.md). Its thirteen
rules and its rules for parallel work apply as written. This page records the settings
it leaves open and anything this repository adds. A repository that runs parallel work
on task branches adds three rows: worktree location, task branch names, and whether
task branches are pushed.

| Setting | Value |
|---|---|
| Branch cycle | Direct commits on `main` |
| Who commits, and when | The operator, or an agent when the operator asks |
| Commit unit | One finished change |
| Id scheme | None |
| Attribution | Off |
| Tag scheme | None yet |
| Line endings | LF-normalized (`* text=auto eol=lf`) |
| Gate command | `node tools/check.mjs` |
| Who pushes, and when | The operator, or an agent when the operator asks |
| A push publishes | Yes |
| Gate-then-amend | Off |
| Parallel work | Shared tree |

## Hooks

The hooks live in `.githooks/` and are switched on once per clone:

    git config core.hooksPath .githooks

They validate only. They never stage, write or commit.

## Additions

- `site/` is the published site, file for file. A push to `main` puts it online.
