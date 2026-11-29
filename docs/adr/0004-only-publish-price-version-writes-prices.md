# Only publishPriceVersion() writes price rows

`Price version` and `Price component` rows are written only through `publishPriceVersion()`, so every published number follows one checked path from `Observation` and `Review item` to storage. We accept this bottleneck because direct writes in many places are easier short-term, but they make correction, evidence linking, and safety checks hard to trust later.

## Considered options

- Let each pipeline and review path write price rows directly (rejected: faster local coding, but weaker invariants and harder audits).
