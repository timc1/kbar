/**
 * @jest-environment jsdom
 */

import tinykeys from "../tinykeys";

function press(key: string, ...modifiers: string[]) {
  const event = new KeyboardEvent("keydown", { key });
  // jsdom's `getModifierState` does not take `ctrlKey`, `metaKey`, etc. into
  // account.
  event.getModifierState = (modifier) => modifiers.includes(modifier);
  window.dispatchEvent(event);
}

function timesCalled(shortcut: string, pressKeys: () => void) {
  const callback = jest.fn();
  const unsubscribe = tinykeys(window, { [shortcut]: callback });
  pressKeys();
  unsubscribe();
  return callback.mock.calls.length;
}

// `$mod` is Control here since jsdom does not report a Mac.
describe("tinykeys", () => {
  it("requires the modifiers of a symbol keybinding", () => {
    expect(timesCalled("$mod+/", () => press("/"))).toBe(0);
    expect(timesCalled("$mod+/", () => press("/", "Meta"))).toBe(0);
    expect(timesCalled("$mod+/", () => press("/", "Control"))).toBe(1);
  });

  it("does not match a symbol when Control or Meta is also pressed", () => {
    expect(timesCalled("]", () => press("]"))).toBe(1);
    expect(timesCalled("]", () => press("]", "Meta"))).toBe(0);
    expect(timesCalled("]", () => press("]", "Control"))).toBe(0);
  });

  it("ignores the modifiers needed to type a symbol", () => {
    // US keyboard
    expect(timesCalled("?", () => press("?", "Shift"))).toBe(1);
    // German keyboard; `/` is `Shift+7`
    expect(timesCalled("$mod+/", () => press("/", "Control", "Shift"))).toBe(1);
    // German keyboard on a Mac; `[` is `Alt+5`
    expect(timesCalled("[", () => press("[", "Alt"))).toBe(1);
    // German keyboard on Windows; `[` is `AltGraph+8`
    expect(
      timesCalled("[", () => press("[", "AltGraph", "Control", "Alt"))
    ).toBe(1);
  });

  it("matches a symbol within a sequence", () => {
    const sequence =
      (...modifiers: string[]) =>
      () => {
        press("g");
        press("?", "Shift", ...modifiers);
      };
    expect(timesCalled("g ?", sequence())).toBe(1);
    expect(timesCalled("g ?", sequence("Control"))).toBe(0);
  });

  it("matches the modifiers of a letter exactly", () => {
    expect(timesCalled("$mod+k", () => press("k", "Control"))).toBe(1);
    expect(timesCalled("$mod+k", () => press("k"))).toBe(0);
    expect(timesCalled("k", () => press("K", "Shift"))).toBe(0);
  });
});
