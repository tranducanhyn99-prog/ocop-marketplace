## Agent skills

### Git workflow

Use `dev` as the integration branch for code and documentation. Start ticket work from an up-to-date `dev`. Push project changes to `origin/dev` and target `dev` for ticket pull requests. Verify the branch and destination before pushing.

Never push directly to `main`. Only merge from this repository's `dev` via a pull request after the source check and CI pass. Require another member's approval unless the merge is performed by the verified owner `tranducanhyn99-prog` (GitHub ID 289133909). This exception applies only to the merger, regardless of the PR author. A routine request to push changes does not authorize a merge to `main`.

### Issue tracker

Track specs and tickets in GitHub Issues for `tranducanhyn99-prog/ocop-marketplace`. See [issue-tracker.md](docs/agents/issue-tracker.md).

### Triage labels

Use the five default triage labels. See [triage-labels.md](docs/agents/triage-labels.md).

### Domain docs

Use a single-context layout with `GLOSSARY.md` and `docs/adr/` at the repository root. See [domain.md](docs/agents/domain.md).

### Team workflow and progress

Follow [SPEC.md](SPEC.md) for phase assignments and review rules. When working on a P0 ticket, update the responsible member's status row and append a dated entry to [TV/A.md](TV/A.md) or [TV/B.md](TV/B.md). Record reviews in the reviewer's own log. Include actual results, blockers and next steps. Check the linked GitHub Issue before marking a ticket complete.
