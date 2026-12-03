/**
 * The Resend message for one alert.
 *
 * This file reads settings and builds the body. It does not fetch and
 * it does not open a database. A missing setting is a skip. A broken
 * address is ignored, and the address is not returned, so a log cannot
 * print it by accident.
 */

const PLAIN_EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

const EMAIL_SUBJECT = "PriceTrail";

type EmailSetting = { kind: "missing" } | { kind: "ignored" } | { kind: "ok"; value: string };

export type ResendMessage = {
  from: string;
  to: string;
  subject: string;
  text: string;
};

export function readResendKey(value: string | undefined): EmailSetting {
  return readRequired(value);
}

/**
 * A From value is one address, or a display name plus one address in
 * angle brackets. PriceTrail <alerts@example.com> is the shape Resend
 * accepts after the sending domain is verified.
 */
export function readFromAddress(value: string | undefined): EmailSetting {
  const trimmed = value?.trim() ?? "";
  if (trimmed === "") {
    return { kind: "missing" };
  }
  if (hasLineBreak(trimmed)) {
    return { kind: "ignored" };
  }
  const wrapped = trimmed.match(/^([^<>\r\n]+)<([^<>\s]+)>$/);
  if (wrapped !== null) {
    const name = wrapped[1]?.trim() ?? "";
    const email = wrapped[2] ?? "";
    if (name === "" || !PLAIN_EMAIL.test(email)) {
      return { kind: "ignored" };
    }
    return { kind: "ok", value: `${name} <${email}>` };
  }
  if (!PLAIN_EMAIL.test(trimmed)) {
    return { kind: "ignored" };
  }
  return { kind: "ok", value: trimmed };
}

/** The site inbox is one plain address. A display name is not accepted. */
export function readInboxAddress(value: string | undefined): EmailSetting {
  const trimmed = value?.trim() ?? "";
  if (trimmed === "") {
    return { kind: "missing" };
  }
  if (hasLineBreak(trimmed) || !PLAIN_EMAIL.test(trimmed)) {
    return { kind: "ignored" };
  }
  return { kind: "ok", value: trimmed };
}

export function resendMessage(input: { from: string; to: string; text: string }): ResendMessage {
  return {
    from: input.from,
    to: input.to,
    subject: EMAIL_SUBJECT,
    text: input.text,
  };
}

function readRequired(value: string | undefined): EmailSetting {
  const trimmed = value?.trim() ?? "";
  if (trimmed === "") {
    return { kind: "missing" };
  }
  if (hasLineBreak(trimmed)) {
    return { kind: "ignored" };
  }
  return { kind: "ok", value: trimmed };
}

function hasLineBreak(value: string): boolean {
  return value.includes("\n") || value.includes("\r");
}
