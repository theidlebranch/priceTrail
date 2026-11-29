# A wrong price is retracted and replaced, never edited

When a published amount is wrong, we mark the old `Price version` as retracted and publish a replacement `Price version` linked to the same `Offering`, instead of editing old amount rows. We keep immutable history because in-place edits are simpler operationally, but they erase auditability of what was published and later corrected.
