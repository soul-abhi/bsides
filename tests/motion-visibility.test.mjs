import assert from "node:assert/strict";
import test from "node:test";
import { observeMotionVisibility } from "../src/lib/motion-visibility.ts";

test("motion requires both an intersecting element and a visible document; cleanup stops it", () => {
  const savedObserver = globalThis.IntersectionObserver;
  const savedDocument = globalThis.document;
  const listeners = new Map();
  const changes = [];
  const element = {};
  const instances = [];
  globalThis.document = {
    hidden: false,
    addEventListener: (name, listener) => listeners.set(name, listener),
    removeEventListener: (name, listener) => {
      assert.equal(listeners.get(name), listener);
      listeners.delete(name);
    },
  };
  globalThis.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; instances.push(this); }
    observe(target) { assert.equal(target, element); }
    disconnect() { this.disconnected = true; }
  };
  try {
    const cleanup = observeMotionVisibility(element, visible => changes.push(visible));
    const observer = instances[0];
    observer.callback([{ isIntersecting: true }]);
    assert.equal(changes.at(-1), true);
    document.hidden = true;
    listeners.get("visibilitychange")();
    assert.equal(changes.at(-1), false);
    observer.callback([{ isIntersecting: true }]);
    assert.equal(changes.at(-1), false);
    document.hidden = false;
    listeners.get("visibilitychange")();
    assert.equal(changes.at(-1), true);
    observer.callback([{ isIntersecting: false }]);
    listeners.get("visibilitychange")();
    assert.equal(changes.at(-1), false);
    cleanup();
    assert.equal(observer.disconnected, true);
    assert.equal(listeners.size, 0);
    assert.equal(changes.at(-1), false);
  } finally {
    if (savedObserver === undefined) delete globalThis.IntersectionObserver;
    else globalThis.IntersectionObserver = savedObserver;
    if (savedDocument === undefined) delete globalThis.document;
    else globalThis.document = savedDocument;
  }
});
