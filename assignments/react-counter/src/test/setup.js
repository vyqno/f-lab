import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, vi } from 'vitest';
// Isolate Web Storage from Node 25+ globals and from real user data.
const storageWindow = new JSDOM('', { url: 'http://localhost' }).window;
vi.stubGlobal('localStorage', storageWindow.localStorage);
beforeEach(() => localStorage.clear());
afterEach(cleanup);
