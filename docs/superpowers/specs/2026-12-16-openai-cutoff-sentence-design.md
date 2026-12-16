# OpenAI cutoff sentence in full tokens

The OpenAI pricing page used to say `Short context: ≤272K input tokens. Long context: >272K input tokens.` On 15 Dec 2026 the flagship section says `Use **Short** for up to 272,000 input tokens. Above that, use **Long** where available.`

A model whose cell does not name a cutoff takes that page sentence. "Up to N" is at most that many tokens. "Above that" is over that many tokens. The number is the one written on the page. It is not hard-coded.

A cell that already says `(<272K context length)` stays under that count and at least that count. The page sentence is not copied onto that row.

The old `≤272K` sentence still parses the same way. A page with neither sentence still stores a plain short price and a long price whose cutoff is not stated. Two sentences that name different counts throw. The visit still compares the stored cutoff. A page that truly states no cutoff still waits for review.

This does not call `publishPriceVersion()`. The saved observation from 15 Dec 2026 is not rewritten.

The sentence "For GPT-6.3 Astra, Long rates apply to the entire request." is not a new price rule.
