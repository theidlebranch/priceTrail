# OpenAI cutoff stated in one paragraph

On 17 Dec 2026 the flagship section says `For models and service tiers with **Long** rates, use **Short** for requests with up to 272,000 input tokens, including cached input. Above 272,000 input tokens, Long rates apply to all input and output tokens in that request.`

This follows [2026-12-16-openai-cutoff-sentence-design.md](2026-12-16-openai-cutoff-sentence-design.md). The reader no longer requires that exact 15 Dec sentence.

Bold markers are ignored. In one paragraph, "up to N input tokens" plus "Above N input tokens" or "Above that" is the page cutoff. N may be `272,000` or `272K`. "Up to N" is at most that many tokens. "Above N" and "Above that" are over that many tokens. The number is the one written on the page.

A paragraph with only one of those halves is ignored. A page that states no cutoff still stores a long price whose cutoff is not stated.

A cell that already says `(<272K context length)` stays under that count and at least that count. The `≤272K` / `>272K` sentence still parses. The 15 Dec "Above that" sentence still parses. Two counts that disagree still throw.

"Including cached input" and "Long rates apply to all input and output tokens in that request" are not a new price rule and are not a new condition.

This does not call `publishPriceVersion()`. Rows already waiting are not rewritten. The next visit compares the cutoff it reads now.
