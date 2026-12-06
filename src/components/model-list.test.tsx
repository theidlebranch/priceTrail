import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { FollowFormState } from "@/app/follows/follow-action";
import type { ModelListEntry } from "@/app/models/model-list-entries";
import { ModelList } from "@/components/model-list";

afterEach(() => {
  cleanup();
});

const fable: ModelListEntry = {
  labName: "Anthropic",
  labSlug: "anthropic",
  modelName: "Claude Fable 5.1",
  modelSlug: "claude-fable-5.1",
  href: "/models/anthropic/claude-fable-5.1",
  retired: false,
};

const mythos: ModelListEntry = {
  labName: "Anthropic",
  labSlug: "anthropic",
  modelName: "Claude Mythos 5.1",
  modelSlug: "claude-mythos-5.1",
  href: "/models/anthropic/claude-mythos-5.1",
  retired: false,
};

const gpt: ModelListEntry = {
  labName: "OpenAI",
  labSlug: "openai",
  modelName: "gpt-6",
  modelSlug: "gpt-6",
  href: "/models/openai/gpt-6",
  retired: false,
};

describe("ModelList", () => {
  it("asks a guest to sign in from each star and under the table", () => {
    render(
      <ModelList
        entries={[fable]}
        signedIn={false}
        followedKeys={[]}
        followAction={unusedFollow}
      />,
    );

    expect(screen.getByRole("columnheader", { name: "follow" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in to follow Claude Fable 5.1" }).getAttribute("href")).toBe(
      "/sign-in",
    );
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/sign-in");
    expect(screen.getByText(/to follow a model\./)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Follow Claude Fable 5.1" })).toBeNull();
  });

  it("fills only the model that this account already follows", () => {
    render(
      <ModelList
        entries={[fable, mythos]}
        signedIn
        followedKeys={["anthropic/claude-fable-5.1"]}
        followAction={unusedFollow}
      />,
    );

    expect(screen.getByRole("button", { name: "Unfollow Claude Fable 5.1" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "Follow Claude Mythos 5.1" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
    expect(screen.queryByText(/to follow a model\./)).toBeNull();
  });

  it("keeps the star on the rows that search and the lab chip still show", () => {
    render(
      <ModelList
        entries={[fable, mythos, gpt]}
        signedIn
        followedKeys={["anthropic/claude-fable-5.1"]}
        followAction={unusedFollow}
      />,
    );

    fireEvent.change(screen.getByRole("searchbox", { name: "Search models" }), {
      target: { value: "Fable" },
    });
    expect(screen.getByRole("button", { name: "Unfollow Claude Fable 5.1" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Follow Claude Mythos 5.1" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Follow gpt-6" })).toBeNull();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search models" }), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "OpenAI 1" }));
    expect(screen.getByRole("button", { name: "Follow gpt-6" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Unfollow Claude Fable 5.1" })).toBeNull();
  });

  it("asks a guest to sign in when no models are tracked", () => {
    render(<ModelList entries={[]} signedIn={false} followedKeys={[]} followAction={unusedFollow} />);

    expect(screen.getByText("No models are tracked yet.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/sign-in");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

function unusedFollow(): Promise<FollowFormState> {
  return Promise.resolve(null);
}
