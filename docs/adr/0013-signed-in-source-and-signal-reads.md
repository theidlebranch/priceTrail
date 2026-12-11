# Signed-in accounts can read Sources and Signals

Source health and **Witness** history do not publish a price, so they do not need the reviewer allowlist. Any signed-in **Account** can open `/review/sources` and `/review/signals`, including each row’s history page. A guest still goes to review sign-in. The review queue, review items, requests, price reports, and accounts stay allowlisted, because those pages decide **Review item**s, **Request**s, and **Price report**s.

Moving the pages off `/review` was the other option. The lists and history pages already live there, and the links already point there, so the addresses stay and only the lock changes. This does not call `publishPriceVersion()`.
