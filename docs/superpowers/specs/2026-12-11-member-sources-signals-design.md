# Signed-in reads of Sources and Signals

Brief: any signed-in **Account** can open source health and **Witness** history. Deciding those pages stays with a **Reviewer**. This does not call `publishPriceVersion()`.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md). The decision is [docs/adr/0013-signed-in-source-and-signal-reads.md](../../adr/0013-signed-in-source-and-signal-reads.md).

## Who can open which page

These four addresses are enough with a signed-in session. The reviewer allowlist is not checked:

- `/review/sources`
- `/review/sources/<id>`
- `/review/signals`
- `/review/signals/<id>`

A guest who types one of them still goes to `/review/sign-in`. A missing history id is a 404 only after the visitor is signed in.

The review queue, review items, requests, price reports, and accounts stay on the allowlist. A signed-in account that is not on the list still gets "This account cannot review." on those paths.

The four page loaders stop calling `requireAllowedReviewer()`. They require a signed-in account and throw when the account is missing, so a skipped proxy cannot render the rows.

## Rail

Sources and Signals sit in the main signed-in links, after Labs. A member and a reviewer both see them once. The page finder uses the same list. The Review group keeps Review queue, Requests, Price reports, and Accounts, and only a reviewer sees that group. Guests do not see these links.

## Check

`pnpm check` and `npx fallow dead-code --format json`. The header is covered in the component tests. This browser is signed out, so the live member rail is not clicked.
