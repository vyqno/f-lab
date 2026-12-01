import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { STORAGE_KEY } from "../storage.js";
const data = new Map();
const testStorage = {
  getItem: (key) => (data.has(key) ? data.get(key) : null),
  setItem: (key, value) => data.set(key, String(value)),
  removeItem: (key) => data.delete(key),
  clear: () => data.clear(),
};
Object.defineProperty(window, "localStorage", {
  value: testStorage,
  configurable: true,
});
Object.defineProperty(globalThis, "localStorage", {
  value: testStorage,
  configurable: true,
});
beforeEach(() => data.clear());
afterEach(() => cleanup());
