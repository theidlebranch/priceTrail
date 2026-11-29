# Coding standards

1. Do not use `any` and do not use non-null assertions (`!`).
2. Parse untrusted input with a Zod schema, including webhook URLs, parser output, and form data.
3. Keep dependency direction strict: files in `src/core` must not import from `src/server` or `src/app`.
4. Never log a database URL, webhook URL, or archive key.
5. Handle expected failures explicitly, and never invent a successful result.
6. Use `GLOSSARY.md` words in code and UI text.
