# Coding standards

1. Do not use `any` and do not use non-null assertions (`!`).
2. Parse untrusted input with a Zod schema, including webhook URLs, parser output, and form data.
3. Keep dependency direction strict: files in `src/core` must not import from `src/server` or `src/app`.
4. Never log, print, or commit a database URL, webhook URL, or archive key.
5. Handle expected failures explicitly, and never invent a successful result.
6. Use `GLOSSARY.md` words in code and UI text.
7. Only `publishPriceVersion()` may write price rows. If a change would write a price any other way, stop and flag it.
8. Never change a published number, a parser result, or a review decision without a person looking.
9. A branch that adds a database table also updates `docs/price-tables.md` (diagram plus a filled example of every column).
10. Do not claim a test, build, or check passed unless it was run and passed.
