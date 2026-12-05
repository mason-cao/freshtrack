// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchInput } from "./search-input";

let root: Root;
let container: HTMLDivElement;
const onChange = vi.fn();

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  onChange.mockReset();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function render(
  value: string,
  { handleChange = onChange, resetKey = 0 }: { handleChange?: (value: string) => void; resetKey?: number } = {}
) {
  await act(async () =>
    root.render(
      <SearchInput
        key={resetKey}
        value={value}
        onChange={handleChange}
        placeholder="Search"
        label="Search"
        countLabel="3 items"
      />
    )
  );
  return container.querySelector("input")!;
}

async function type(input: HTMLInputElement, value: string) {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setValue.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("SearchInput", () => {
  it("reports the text once typing pauses, not on every keystroke", async () => {
    const input = await render("");
    await type(input, "pa");
    await type(input, "pasta");
    await act(async () => vi.advanceTimersByTime(299));
    expect(onChange).not.toHaveBeenCalled();

    await act(async () => vi.advanceTimersByTime(1));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("pasta");
  });

  it("reports nothing while the text matches the committed value", async () => {
    await render("pasta");
    await act(async () => vi.advanceTimersByTime(1000));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("clears immediately and follows a value reset from outside", async () => {
    const input = await render("pasta");
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Clear search"]')!.click());
    expect(onChange).toHaveBeenCalledExactlyOnceWith("");

    await render("soup");
    expect(input.value).toBe("soup");
  });

  it("keeps text typed after a commit when that commit comes back as the value", async () => {
    const input = await render("");
    await type(input, "pa");
    await act(async () => vi.advanceTimersByTime(300));
    expect(onChange).toHaveBeenLastCalledWith("pa");

    // A keystroke lands before the parent re-renders with the committed text.
    await type(input, "pas");
    await render("pa");
    expect(input.value).toBe("pas");

    await act(async () => vi.advanceTimersByTime(300));
    expect(onChange).toHaveBeenLastCalledWith("pas");
  });

  it("still follows an outside change that matches an earlier commit", async () => {
    const input = await render("");
    await type(input, "pa");
    await act(async () => vi.advanceTimersByTime(300));
    await render("pa");
    await render("");
    expect(input.value).toBe("");

    await render("pa");
    expect(input.value).toBe("pa");
  });

  it("does not restart the wait when the parent passes a new onChange", async () => {
    const input = await render("");
    await type(input, "pa");
    await act(async () => vi.advanceTimersByTime(200));
    await render("", { handleChange: (value) => onChange(value) });

    await act(async () => vi.advanceTimersByTime(100));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("pa");
  });

  it("drops text still being typed when its reset key changes", async () => {
    const input = await render("");
    await type(input, "ab");
    const resetInput = await render("", { resetKey: 1 });
    expect(resetInput.value).toBe("");

    await act(async () => vi.advanceTimersByTime(1000));
    expect(onChange).not.toHaveBeenCalled();
  });
});
