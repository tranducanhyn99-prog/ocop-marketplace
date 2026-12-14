# GitHub Issues

Use GitHub Issues for specs and tickets in `tranducanhyn99-prog/ocop-marketplace`. Run `gh` from the project directory. Before the first write in a session, verify the target with `gh repo view --json nameWithOwner`. Use `--repo tranducanhyn99-prog/ocop-marketplace` to select the project explicitly when needed.

## Issue operations

- To publish a spec or ticket, put its body in a Markdown file and run `gh issue create --title "<title>" --body-file <path>`.
- To fetch a ticket, run `gh issue view <number> --json number,title,body,state,labels,comments`.
- To list open tickets, run `gh issue list --state open --limit 100 --json number,title,body,labels,comments`. Add `--label <label>` when filtering by triage state. See [triage-labels.md](triage-labels.md).
- To link a child ticket to its parent, use `gh issue create --parent <parent>` on creation or `gh issue edit <parent> --add-sub-issue <child>` afterward. If native sub-issues are unavailable, add the child to a task list on the parent and include `Part of #<parent>` in the child.
- To record dependencies, use `gh issue create --blocked-by <number>,<number>` or `gh issue edit <child> --add-blocked-by <blocker>`. If native dependencies are unavailable, record them near the top of the ticket as `Blocked by: #<number>, #<number>`. A ticket is unblocked once every blocker is closed.
- To comment, run `gh issue comment <number> --body-file <path>`. To close a ticket, post the explanation as a comment and run `gh issue close <number>`.
- To change labels, use `gh issue edit <number> --add-label <label>` or `--remove-label <label>`. Use `gh issue edit <number> --add-assignee @me` to claim a ticket.

## Pull requests as a triage surface

**PRs as a request surface: no.** Set this to `yes` if external pull requests should enter the triage queue. If enabled, use `gh pr view <number> --json title,body,labels,comments,author` and `gh pr diff <number>` to review a PR. Use `gh pr comment`, `gh pr edit --add-label` or `--remove-label`, and `gh pr close` for triage actions. GitHub shares issue and PR numbers, so check the resource type before changing it.

## Wayfinding

- Create a map issue labeled `wayfinder:map` with Notes, Decisions so far, and Fog sections.
- Link tickets to the map as its children and give each ticket one type label (`wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling`, or `wayfinder:task`).
- Pick the first open, unassigned child in map order whose blockers are all closed. With native dependencies, `gh api repos/{owner}/{repo}/issues/<number> --jq .issue_dependencies_summary.blocked_by` returns the count of open blockers. With Markdown blocker references, check those tickets in GitHub Issues.
- Claim the ticket by assigning it to yourself before starting work. When the work is done, post the answer, close the ticket, and add a short summary and link under Decisions so far in the map.
