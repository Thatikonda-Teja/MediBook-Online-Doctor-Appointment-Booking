import { afterEach, describe, expect, it, vi } from "vitest";

describe("Vite API configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses and normalizes VITE_API_URL", async () => {
    vi.stubEnv("VITE_API_URL", "https://api.example.test///");
    vi.resetModules();

    const { API_BASE_URL } = await import("../src/api");

    expect(API_BASE_URL).toBe("https://api.example.test");
  });
});
