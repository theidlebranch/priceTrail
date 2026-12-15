# Google pricing markdown with HTML tables

The Google pricing file is still `https://aistudio.google.com/docs/pricing.md?hl=en`. On 15 Dec 2026 the file stopped using `{% tab %}` and `{% table %}`. Each model is a `##` heading with one `{#slug}`, then HTML `<table>` blocks. A line that is only `Standard`, `Batch`, `Flex`, `Priority`, or `Contributor` names the table that follows. Some models have a paid table with no mode line. A second price in one cell is a new line, not a `<br>`.

A visit that cannot find a Standard paid table stays `parser_suspect`. The page text is not kept. No price is published.

## What the reader accepts

Use this reader only when the page has no `<html>` tag, contains `<table>`, and does not contain `{% table %}`. The October HTML page and the November docs markup stay on their current readers.

- The model slug is the `{#slug}` on that heading. Other names in the caution are not extra ids. Two `{#slug}` values on one heading warn and emit no rows, same as two `{% id %}` values today.
- A heading with no `{#slug}` and no paid table is skipped. A paid table with no slug still throws.
- Read a table whose header contains `Paid Tier` and `per 1M tokens in USD` when the mode is Standard or when no mode line has been set. Batch, Flex, Priority, and Contributor stay warnings. A table with a different header is a skip warning, not a throw.
- Body cells may be `th` or `td`. Labels stay Input price, Output price, and Context caching price. Other labels stay warnings.
- Split a paid cell on `<br>` when that tag is present. Otherwise a new segment starts on a line that begins with `$`, `Not available`, `Free of charge`, `Not applicable`, or `Implicit caching`. A wrapped line joins the current segment. A trailing `\` is a markdown line break and is not part of the price. The existing cell rules then decide the amount, the date, the tier, the storage warning, or the modality warning.

## What this does not do

The deprecation caution is not copied onto a row note, so it does not open a **Retirement** by itself. A tracked slug that is absent from the rows is not `parser_suspect`. This does not call `publishPriceVersion()`.
