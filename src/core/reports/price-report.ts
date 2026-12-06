import { reviewerId } from "@/core/auth/review-access";

/**
 * A price report that must not be stored.
 *
 * A blank note, a price that is not the open version, a second pending
 * copy, or a blank review note all throw this. The caller writes nothing.
 */
export class PriceReportRefusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PriceReportRefusal";
  }
}

/**
 * The claim the account typed. A blank note is not a report.
 */
export function checkedClaimNote(note: string): string {
  const trimmed = note.trim();
  if (trimmed.length === 0) {
    throw new PriceReportRefusal("claim note is empty");
  }
  return trimmed;
}

/** How many Price report rows one account may file in one hour. */
export const PRICE_REPORTS_PER_HOUR = 5;

/** The last chip on the model page. It is not a stored price component. */
const OTHER_PRICE_LABEL = "Other / not sure";

/**
 * One chip per open price row. A condition stays on the label so two
 * Input prices do not look like the same chip. "Other / not sure" is last.
 */
export function priceReportChoices(
  rows: readonly { dimensionLabel: string; conditionLabel: string }[],
): string[] {
  const labels: string[] = [];
  for (const row of rows) {
    const name = row.dimensionLabel.trim();
    const condition = row.conditionLabel.trim();
    const label = condition.length > 0 ? `${name} · ${condition}` : name;
    if (label.length > 0 && !labels.includes(label)) {
      labels.push(label);
    }
  }
  if (!labels.includes(OTHER_PRICE_LABEL)) {
    labels.push(OTHER_PRICE_LABEL);
  }
  return labels;
}

/** Details on a Price report stay short enough to read in the inbox. */
export const CLAIM_DETAILS_MAX = 500;

const CLAIM_COMPONENTS_MAX = 12;
const CLAIM_LABEL_MAX = 80;

export type PriceClaimInput = {
  components: readonly string[];
  sourceUrl: string;
  details: string;
};

export type PriceReportFileField = "components" | "sourceUrl" | "details";

/**
 * The dialog fields, as the one note a reviewer reads.
 *
 * Optional lines are left out. A blank claim, a bad link, or a label
 * that is not one short line throws. This does not open a database.
 * The reviewer reads the note and looks up the right amounts.
 */
export function claimNoteFromFields(input: PriceClaimInput): string {
  const components = checkedComponentLabels(input.components);
  const sourceUrl = checkedSourceUrl(input.sourceUrl);
  const details = checkedClaimDetails(input.details);
  const lines: string[] = [];
  if (components.length > 0) {
    lines.push(`Components: ${components.join(", ")}`);
  }
  if (sourceUrl.length > 0) {
    lines.push(`Source: ${sourceUrl}`);
  }
  if (details.length > 0) {
    lines.push(`Details: ${details}`);
  }
  if (lines.length === 0) {
    throw new PriceReportRefusal("claim note is empty");
  }
  return lines.join("\n");
}

/**
 * The sentence shown when a file is refused. An unknown code stays the
 * sign-in sentence, which is also what a guest hears.
 */
export function priceReportFileMessage(code: string): string {
  switch (code) {
    case "claim note is empty":
      return "Pick a price or say what looks wrong.";
    case "component label is not a price name":
    case "too many components":
      return "Pick a price from the list.";
    case "source link is not an http url":
      return "That link must start with http:// or https://.";
    case "details are too long":
      return `Details must be ${CLAIM_DETAILS_MAX} characters or fewer.`;
    case "too many reports":
      return "You have sent too many Price reports this hour. Try again later.";
    case "that price already has a report":
      return "A Price report is already waiting for this price.";
    case "that price is not the open price":
      return "That price is not the open price.";
    case "that price was not found":
      return "That price was not found.";
    default:
      return "Sign in to report a wrong price.";
  }
}

/**
 * Which dialog field a refusal belongs under. A limit or a missing price
 * is not one field, so the footer shows it.
 */
export function priceReportFileField(code: string): PriceReportFileField | null {
  switch (code) {
    case "claim note is empty":
    case "component label is not a price name":
    case "too many components":
      return "components";
    case "source link is not an http url":
      return "sourceUrl";
    case "details are too long":
      return "details";
    default:
      return null;
  }
}

function checkedComponentLabels(labels: readonly string[]): string[] {
  const unique: string[] = [];
  for (const label of labels) {
    const trimmed = label.trim();
    if (trimmed.length === 0) {
      continue;
    }
    if (trimmed.length > CLAIM_LABEL_MAX || /[\r\n]/.test(trimmed)) {
      throw new PriceReportRefusal("component label is not a price name");
    }
    if (!unique.includes(trimmed)) {
      unique.push(trimmed);
    }
  }
  if (unique.length > CLAIM_COMPONENTS_MAX) {
    throw new PriceReportRefusal("too many components");
  }
  return unique;
}

function checkedSourceUrl(sourceUrl: string): string {
  const trimmed = sourceUrl.trim();
  if (trimmed.length === 0) {
    return "";
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new PriceReportRefusal("source link is not an http url");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new PriceReportRefusal("source link is not an http url");
  }
  return trimmed;
}

function checkedClaimDetails(details: string): string {
  const trimmed = details.trim();
  if (trimmed.length > CLAIM_DETAILS_MAX) {
    throw new PriceReportRefusal("details are too long");
  }
  return trimmed;
}

/**
 * The note a reviewer types. A blank note writes nothing.
 */
export function checkedReviewNote(note: string): string {
  const trimmed = note.trim();
  if (trimmed.length === 0) {
    throw new PriceReportRefusal("review note is empty");
  }
  return trimmed;
}

/**
 * The account id stored on a report and on a decision.
 * It is google:<id> or github:<id>. An email is not an id.
 */
export function checkedAccountId(id: string): string {
  const separator = id.indexOf(":");
  if (separator <= 0) {
    throw new PriceReportRefusal("account id is missing");
  }
  try {
    return reviewerId(id.slice(0, separator), id.slice(separator + 1));
  } catch {
    throw new PriceReportRefusal("account id is missing");
  }
}

/**
 * The report row a decision points at. Zero and fractions are not ids.
 */
export function checkedReportId(id: number): number {
  if (!Number.isInteger(id) || id <= 0) {
    throw new PriceReportRefusal("report id must be a whole number");
  }
  return id;
}

/**
 * The price version the form named. Zero and fractions are not ids.
 */
export function checkedPriceVersionId(id: number): number {
  if (!Number.isInteger(id) || id <= 0) {
    throw new PriceReportRefusal("price version id must be a whole number");
  }
  return id;
}

/**
 * A slug that is empty, contains "/", or is "." or ".." is not one path
 * segment. The model page already refuses those before it renders.
 */
export function checkedPublicSlug(slug: string, kind: "lab" | "model"): string {
  if (slug.length === 0 || slug.includes("/") || slug === "." || slug === "..") {
    throw new PriceReportRefusal(`${kind} slug is empty, contains a slash, or is "." or ".."`);
  }
  return slug;
}
