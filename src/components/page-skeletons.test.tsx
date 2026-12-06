import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  ModelsPageSkeleton,
  ReviewQueueSkeleton,
  WitnessHistorySkeleton,
} from "@/components/page-skeletons";

afterEach(() => {
  cleanup();
});

describe("page skeletons", () => {
  it("shows the models heading and no Loading sentence", () => {
    render(<ModelsPageSkeleton />);

    expect(screen.getByRole("heading", { name: "Tracked models" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "model" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "follow" })).toBeTruthy();
    expect(screen.queryByText(/Loading/i)).toBeNull();
  });

  it("shows the review heading and no Loading sentence", () => {
    render(<ReviewQueueSkeleton />);

    expect(screen.getByRole("heading", { name: "Review" })).toBeTruthy();
    expect(screen.queryByText(/Loading/i)).toBeNull();
  });

  it("shows the witness nav and history heading and no Loading sentence", () => {
    render(<WitnessHistorySkeleton />);

    expect(screen.getByRole("link", { name: "Signals" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "History" })).toBeTruthy();
    expect(screen.queryByText(/Loading/i)).toBeNull();
  });
});