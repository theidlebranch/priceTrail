import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SignInProviderButton } from "@/components/sign-in-provider-button";

afterEach(() => {
  cleanup();
});

describe("SignInProviderButton", () => {
  it("names the Google button and keeps the mark out of the name", () => {
    render(<SignInProviderButton provider="google" action={async () => {}} />);

    const button = screen.getByRole("button", { name: "Sign in with Google" });
    expect(button.getAttribute("data-icon")).toBe("inline-start");
    expect(button.querySelector("svg")).toBeTruthy();
  });

  it("names the GitHub button and keeps the mark out of the name", () => {
    render(<SignInProviderButton provider="github" action={async () => {}} />);

    const button = screen.getByRole("button", { name: "Sign in with GitHub" });
    expect(button.getAttribute("data-icon")).toBe("inline-start");
    expect(button.querySelector("svg")).toBeTruthy();
  });
});
