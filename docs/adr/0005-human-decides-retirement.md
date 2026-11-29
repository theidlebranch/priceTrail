# Nothing retires itself; a person decides

A model becomes `Retired` only after a reviewer accepts a `Review item` (`Retirement` or `Absence`), and automated visits only open those items. We keep this human gate because auto-retiring from parser signals is faster, but the reversal cost is high when a model is mislabeled as ended.

## Considered options

- Auto-retire after heuristic signals (rejected: less review load, but too risky for public history accuracy).
