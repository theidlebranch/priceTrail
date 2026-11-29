import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { AlertWebhookFormState } from "@/app/alerts/save-webhook-action";
import { AlertChannels } from "@/components/alert-channels";

afterEach(() => {
  cleanup();
});

describe("AlertChannels", () => {
  it("asks a guest to sign in and does not show a field that saves", () => {
    render(
      <AlertChannels signedIn={false} slackSaved={false} discordSaved={false} action={unusedAction} />,
    );

    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/sign-in");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("tab")).toBeNull();
    expect(
      screen.getByText(
        "A Follow alert is sent only after a followed Model or Lab gets a published price. A Review item does not send one. Email is not on this page.",
      ),
    ).toBeTruthy();
  });

  it("shows one channel at a time and does not print a webhook URL", () => {
    render(
      <AlertChannels signedIn slackSaved discordSaved={false} action={unusedAction} />,
    );

    expect(screen.getByRole("tab", { name: "Slack saved", selected: true })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Discord not saved", selected: false })).toBeTruthy();
    expect(screen.getByText("Slack is saved")).toBeTruthy();
    expect(screen.queryByText("Discord is not saved")).toBeNull();
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.getByRole("textbox").getAttribute("value") ?? "").toBe("");
    expect(document.body.textContent).not.toContain("secret-token");
    expect(document.body.textContent).not.toContain("hooks.slack.com/services");

    fireEvent.click(screen.getByRole("tab", { name: "Discord not saved" }));

    expect(screen.getByRole("tab", { name: "Discord not saved", selected: true })).toBeTruthy();
    expect(screen.getByText("Discord is not saved")).toBeTruthy();
    expect(screen.queryByText("Slack is saved")).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(document.body.textContent).not.toContain("secret-token");
    expect(document.body.textContent).not.toContain("hooks.slack.com/services");
  });
});

async function unusedAction(): Promise<AlertWebhookFormState> {
  return null;
}
