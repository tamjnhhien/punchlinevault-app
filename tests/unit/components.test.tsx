// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KeyboardShortcuts } from "@/components/keyboard-shortcuts";
import { Punchline } from "@/components/punchline";
import { useUI } from "@/stores/ui";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => useUI.setState(useUI.getInitialState()));
afterEach(() => {
  cleanup();
  push.mockClear();
});

describe("Punchline", () => {
  function Card() {
    const [revealed, setRevealed] = useState(false);
    return (
      <Punchline text="The end" format="ONE_LINER" revealed={revealed} onToggle={() => setRevealed(!revealed)} />
    );
  }
  it("stays hidden from everyone, screen readers included, until revealed", async () => {
    render(<Card />);
    const button = screen.getByRole("button", { name: "Reveal punchline" });
    expect(screen.getByText("The end")).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(button);
    expect(button).toHaveAccessibleName(/^Hide punchline:\s*The end$/);
  });
});

describe("KeyboardShortcuts", () => {
  it("opens tools and follows G sequences", async () => {
    render(<KeyboardShortcuts />);
    await userEvent.keyboard("gv");
    expect(push).toHaveBeenLastCalledWith("/vault");
    await userEvent.keyboard("n");
    expect(useUI.getState().quickAdd).not.toBeNull();
    await userEvent.keyboard("{Control>}k{/Control}");
    expect(useUI.getState().paletteOpen).toBe(true);
  });

  it.each([
    ["input", <input key="i" aria-label="field" />],
    ["textarea", <textarea key="t" aria-label="field" />],
    ["contenteditable", <div key="c" aria-label="field" role="textbox" tabIndex={0} contentEditable suppressContentEditableWarning />],
  ])("ignores keys typed in %s", async (_name, field) => {
    render(
      <>
        <KeyboardShortcuts />
        {field}
      </>,
    );
    await userEvent.click(screen.getByLabelText("field"));
    await userEvent.keyboard("nr?gv");
    const { quickAdd, focus, shortcutsOpen } = useUI.getState();
    expect({ quickAdd, focus, shortcutsOpen }).toEqual({ quickAdd: null, focus: null, shortcutsOpen: false });
    expect(push).not.toHaveBeenCalled();
  });
});
