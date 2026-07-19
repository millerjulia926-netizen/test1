import { beforeEach, describe, expect, it } from "vitest";
import { TestFeatureService } from "./service.js";
import { TestFeatureStore } from "./store.js";

describe("TestFeatureService", () => {
  let service: TestFeatureService;

  beforeEach(() => {
    service = new TestFeatureService(new TestFeatureStore());
  });

  describe("createInstance (REQ-T-001)", () => {
    it("creates an instance and returns a unique id for valid name and configuration", () => {
      const result = service.createInstance({
        name: "smoke-pipeline",
        configuration: { suite: "unit", timeoutMs: 5_000, enabled: true },
      });

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.instance.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      expect(result.instance.name).toBe("smoke-pipeline");
      expect(result.instance.configuration).toEqual({
        suite: "unit",
        timeoutMs: 5_000,
        enabled: true,
      });
    });

    it("rejects creation when required fields are missing", () => {
      const result = service.createInstance({});

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.type).toBe("validation");
      if (result.error.type !== "validation") return;
      expect(result.error.fields).toMatchObject({
        name: expect.any(String),
        configuration: expect.any(String),
      });
    });

    it("rejects creation when an instance with the same name already exists", () => {
      const first = service.createInstance({
        name: "dup",
        configuration: { suite: "unit" },
      });
      expect(first.ok).toBe(true);

      const second = service.createInstance({
        name: "dup",
        configuration: { suite: "integration" },
      });

      expect(second.ok).toBe(false);
      if (second.ok) return;
      expect(second.error.type).toBe("conflict");
    });
  });

  describe("updateSettings (REQ-T-002)", () => {
    it("saves valid settings and returns the updated instance", () => {
      const created = service.createInstance({
        name: "settings-demo",
        configuration: { suite: "unit", enabled: true },
      });
      expect(created.ok).toBe(true);
      if (!created.ok) return;

      const updated = service.updateSettings(created.instance.id, {
        suite: "integration",
        timeoutMs: 12_000,
        enabled: false,
      });

      expect(updated.ok).toBe(true);
      if (!updated.ok) return;
      expect(updated.instance.id).toBe(created.instance.id);
      expect(updated.instance.configuration).toEqual({
        suite: "integration",
        timeoutMs: 12_000,
        enabled: false,
      });
      expect(updated.instance.updatedAt >= created.instance.updatedAt).toBe(true);
    });

    it("rejects invalid settings with the specific field error", () => {
      const created = service.createInstance({
        name: "invalid-settings",
        configuration: { suite: "unit" },
      });
      expect(created.ok).toBe(true);
      if (!created.ok) return;

      const updated = service.updateSettings(created.instance.id, {
        timeoutMs: -1,
        enabled: "yes",
      });

      expect(updated.ok).toBe(false);
      if (updated.ok) return;
      expect(updated.error.type).toBe("validation");
      if (updated.error.type !== "validation") return;
      expect(updated.error.fields.timeoutMs).toBeTruthy();
      expect(updated.error.fields.enabled).toBeTruthy();
    });

    it("returns not-found when the instance does not exist", () => {
      const updated = service.updateSettings("00000000-0000-4000-8000-000000000000", {
        enabled: false,
      });

      expect(updated.ok).toBe(false);
      if (updated.ok) return;
      expect(updated.error.type).toBe("not_found");
    });
  });
});
