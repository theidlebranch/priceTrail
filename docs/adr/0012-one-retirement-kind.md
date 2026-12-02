# One Retirement kind for every ending

A model ending is always a `Retirement` `Review item`. The row’s `hint` records whether the source said the model is ending or the model vanished from the official pricing page after two readable visits. We keep two proofs under one kind because the reviewer decision and catalog outcome are the same, but the false-alarm rules for a silent removal stay stricter than for an explicit note.

## Considered options

- Keep `Absence` as a separate kind (rejected: two queue tabs and duplicate Accept logic for the same outcome).
- Stop opening review items when a name disappears from the pricing page (rejected: labs often remove models without a retired note).