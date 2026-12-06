# Follow a model from `/models`

Brief: a visitor can follow or unfollow a **Model** from the tracked-models list. The model page and `/labs` already do this. This page does not.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md). This does not call `publishPriceVersion()`.

## Behavior

Each row on `/models` gets a star in a new column on the right, after status. The column name is “follow”, and only a screen reader hears that word.

The star is the existing `FollowStar`. The form is the existing `setFollowAction`. A filled star means this **Account** has a **model** **Follow** for that row. A **lab** **Follow** does not fill the star. Following a lab still does not follow each of its models.

A signed-in press follows or unfollows that model. A second follow does not move `followed_at`. A retired model can still be followed.

A guest star is a link to `/sign-in`. Under the table, a guest also sees “Sign in to follow a model.” There is no star form and no write.

Search and lab chips stay in the browser. A hidden row is not a follow control. Prices stay off this page.

## Data

`ModelListEntry` keeps the raw lab slug and model slug for the form. The public link stays the encoded `href`.

The page reads `readSignedInAccountId()` and `listFollows()`, and keeps only `kind === "model"`. No new table and no new action.

## Non-goals

- Bulk follow, or “follow every model in this lab”
- Changing what a lab **Follow** means
- Prices on `/models`
- Follow from any page other than this list, the model page, and `/labs`
