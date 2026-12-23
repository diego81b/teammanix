# Usage — issue-50_use-a-single-column-in-the-new-person-form

Measured from the session transcripts by `scripts/usage.mjs`, not reported by any agent. Rewritten whole after every agent call; generated 2026-12-12 17:04 UTC. No agent reads this file.

| # | Agent | Model | Check | Turns | Peak ctx | Input | Output | Cache write | Cache read | Time |
|---|-------|-------|-------|-------|----------|-------|--------|-------------|------------|------|
| 1 | impact-assessment-agent (Impact assessment issue 50) | claude-opus-5-5 | ok | 5 | 44K | 10 | 3,556 | 43,509 | 148,876 | 38s |
| 2 | implementer-coder-agent (Implement issue 50 (3ab)) | claude-sonnet-5-5 | ok | 11 | 63K | 22 | 8,111 | 62,536 | 530,149 | 2m58s |
| 3 | code-reviewer-agent (Code review issue 50) | claude-sonnet-5-5 | ok | 9 | 60K | 20 | 6,214 | 55,382 | 417,416 | 3m51s |
| 4 | test-verifier-agent (Test verification issue 50) | claude-sonnet-5-5 | ok | 24 | 105K | 48 | 19,731 | 104,776 | 1,877,751 | 6m05s |
| 5 | implementer-coder-agent (Fix pass issue 50 (C3, C4)) | claude-sonnet-5-5 | ok | 25 | 71K | 50 | 13,082 | 66,216 | 1,386,245 | 4m30s |
| | **Total** | | | 74 | | 150 | 50,694 | 332,419 | 4,360,437 | |

One row per agent call, except Layered Mode: the lead and the layer agents are one row, with its members and call count in the Agent cell, tokens and time summed, Peak ctx the largest of its calls. Tokens are counted once per response and kept apart because they are billed differently: cache reads are the cheapest, cache writes and output the dearest. Peak ctx is the largest prompt one request of that agent carried: every turn rereads its whole context, so tokens grow with turns times context, and a peak far above the others marks a call worth splitting or compacting.

Orchestrator, primary session (a session total, not part of the table above or its total):

| Session | Model | Check | Turns | Peak ctx | Input | Output | Cache write | Cache read |
|---------|-------|-------|-------|----------|-------|--------|-------------|------------|
| f5641621 | claude-sonnet-5-5 | ⚠ expected opus (frontmatter) | 45 | 216K | 90 | 28,972 | 108,374 | 8,143,787 |

A transcript holds one session whatever was said in it: this row also covers any other feature run in the same session and any conversation after the run, so read it as an upper bound for this feature.
