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

async function render(value: string) {
  await act(async () =>
    root.render(
      <SearchInput value={value} onChange={onChange} placeholder="Search" label="Search" countLabel="3 items" />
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
});
