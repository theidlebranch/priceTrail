# Review login evolved beyond the first-step boundary

`0001` captured the first step for review access, but current behavior now includes route lock, session handling, and `Account` sign-in recording; this ADR records that evolution instead of rewriting step history. The review gate still depends on allowlisted reviewer identity, while public access and member-level access remain separate concerns. This supersedes only the outdated “this step does not add login library or route lock” boundary in `0001`, not its core allowlist decision.
