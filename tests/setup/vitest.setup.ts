import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// jsdom has no layout; Radix Select calls this when focusing an option.
HTMLElement.prototype.scrollIntoView = vi.fn();
