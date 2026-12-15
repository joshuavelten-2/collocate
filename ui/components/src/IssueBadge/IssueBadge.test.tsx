import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { IssueBadge } from "./IssueBadge";

describe("IssueBadge", () => {
  it.each([
    [{ count: 3 }, "3 suggestions", "3"],
    [{ count: 1 }, "1 suggestion", "1"],
    [{ count: 0 }, "No suggestions", "✓"],
    [{ count: 120 }, "120 suggestions", "99+"],
    [{ count: 3, checking: true }, "Checking your text", "3"],
  ])("%o reads %s", (props, label, shown) => {
    render(<IssueBadge {...props} />);

    expect(screen.getByRole("button", { name: label })).toHaveTextContent(
      shown,
    );
  });
});
