import { randomUUID } from "node:crypto";
import { defaultStore, type TestFeatureStore } from "./store.js";
import type {
  CreateInstanceInput,
  CreateInstanceResult,
  TestFeatureInstance,
  TestFeatureSettings,
  UpdateSettingsResult,
  ValidationError,
} from "./types.js";

const DEFAULT_TIMEOUT_MS = 30_000;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 600_000;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateName(name: unknown): string | ValidationError {
  if (name === undefined || name === null || name === "") {
    return {
      type: "validation",
      message: "Missing required fields",
      fields: { name: "name is required" },
    };
  }
  if (typeof name !== "string") {
    return {
      type: "validation",
      message: "Invalid name",
      fields: { name: "name must be a non-empty string" },
    };
  }
  const trimmed = name.trim();
  if (!trimmed) {
    return {
      type: "validation",
      message: "Invalid name",
      fields: { name: "name must be a non-empty string" },
    };
  }
  return trimmed;
}

function validateConfiguration(
  configuration: unknown,
): TestFeatureInstance["configuration"] | ValidationError {
  if (configuration === undefined || configuration === null) {
    return {
      type: "validation",
      message: "Missing required fields",
      fields: { configuration: "configuration is required" },
    };
  }
  if (!isPlainObject(configuration)) {
    return {
      type: "validation",
      message: "Invalid configuration",
      fields: { configuration: "configuration must be an object" },
    };
  }

  const fields: Record<string, string> = {};
  const suite = configuration.suite;
  if (suite === undefined || suite === null || suite === "") {
    fields.suite = "suite is required";
  } else if (typeof suite !== "string" || !suite.trim()) {
    fields.suite = "suite must be a non-empty string";
  }

  let timeoutMs = DEFAULT_TIMEOUT_MS;
  if (configuration.timeoutMs !== undefined) {
    if (typeof configuration.timeoutMs !== "number" || !Number.isFinite(configuration.timeoutMs)) {
      fields.timeoutMs = "timeoutMs must be a finite number";
    } else if (
      configuration.timeoutMs < MIN_TIMEOUT_MS ||
      configuration.timeoutMs > MAX_TIMEOUT_MS
    ) {
      fields.timeoutMs = `timeoutMs must be between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}`;
    } else {
      timeoutMs = configuration.timeoutMs;
    }
  }

  let enabled = true;
  if (configuration.enabled !== undefined) {
    if (typeof configuration.enabled !== "boolean") {
      fields.enabled = "enabled must be a boolean";
    } else {
      enabled = configuration.enabled;
    }
  }

  if (Object.keys(fields).length > 0) {
    return {
      type: "validation",
      message: "Invalid configuration",
      fields,
    };
  }

  return {
    suite: (suite as string).trim(),
    timeoutMs,
    enabled,
  };
}

function validateSettings(settings: unknown): TestFeatureSettings | ValidationError {
  if (settings === undefined || settings === null) {
    return {
      type: "validation",
      message: "Missing required fields",
      fields: { settings: "settings is required" },
    };
  }
  if (!isPlainObject(settings)) {
    return {
      type: "validation",
      message: "Invalid settings",
      fields: { settings: "settings must be an object" },
    };
  }

  const fields: Record<string, string> = {};
  const next: TestFeatureSettings = {};

  if (settings.suite !== undefined) {
    if (typeof settings.suite !== "string" || !settings.suite.trim()) {
      fields.suite = "suite must be a non-empty string";
    } else {
      next.suite = settings.suite.trim();
    }
  }

  if (settings.timeoutMs !== undefined) {
    if (typeof settings.timeoutMs !== "number" || !Number.isFinite(settings.timeoutMs)) {
      fields.timeoutMs = "timeoutMs must be a finite number";
    } else if (settings.timeoutMs < MIN_TIMEOUT_MS || settings.timeoutMs > MAX_TIMEOUT_MS) {
      fields.timeoutMs = `timeoutMs must be between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}`;
    } else {
      next.timeoutMs = settings.timeoutMs;
    }
  }

  if (settings.enabled !== undefined) {
    if (typeof settings.enabled !== "boolean") {
      fields.enabled = "enabled must be a boolean";
    } else {
      next.enabled = settings.enabled;
    }
  }

  if (Object.keys(fields).length > 0) {
    return {
      type: "validation",
      message: "Invalid settings",
      fields,
    };
  }

  if (next.suite === undefined && next.timeoutMs === undefined && next.enabled === undefined) {
    return {
      type: "validation",
      message: "Invalid settings",
      fields: { settings: "at least one setting must be provided" },
    };
  }

  return next;
}

export class TestFeatureService {
  constructor(private readonly store: TestFeatureStore = defaultStore) {}

  /** AC-T-001: create a new test-feature instance. */
  createInstance(input: CreateInstanceInput): CreateInstanceResult {
    const nameResult = validateName(input.name);
    if (typeof nameResult !== "string") {
      // Merge missing configuration if both required fields are absent.
      if (input.configuration === undefined || input.configuration === null) {
        return {
          ok: false,
          error: {
            type: "validation",
            message: "Missing required fields",
            fields: {
              ...nameResult.fields,
              configuration: "configuration is required",
            },
          },
        };
      }
      return { ok: false, error: nameResult };
    }

    const configResult = validateConfiguration(input.configuration);
    if ("type" in configResult) {
      return { ok: false, error: configResult };
    }

    if (this.store.getByName(nameResult)) {
      return {
        ok: false,
        error: {
          type: "conflict",
          message: `An instance named "${nameResult}" already exists`,
        },
      };
    }

    const now = new Date().toISOString();
    const instance: TestFeatureInstance = {
      id: randomUUID(),
      name: nameResult,
      configuration: configResult,
      createdAt: now,
      updatedAt: now,
    };
    this.store.save(instance);
    return { ok: true, instance };
  }

  /** AC-T-002: update settings on an existing instance. */
  updateSettings(id: string, settings: unknown): UpdateSettingsResult {
    const existing = this.store.getById(id);
    if (!existing) {
      return {
        ok: false,
        error: {
          type: "not_found",
          message: `Instance "${id}" was not found`,
        },
      };
    }

    const settingsResult = validateSettings(settings);
    if ("type" in settingsResult) {
      return { ok: false, error: settingsResult };
    }

    const updated: TestFeatureInstance = {
      ...existing,
      configuration: {
        suite: settingsResult.suite ?? existing.configuration.suite,
        timeoutMs: settingsResult.timeoutMs ?? existing.configuration.timeoutMs,
        enabled: settingsResult.enabled ?? existing.configuration.enabled,
      },
      updatedAt: new Date().toISOString(),
    };
    this.store.save(updated);
    return { ok: true, instance: updated };
  }
}

export const testFeatureService = new TestFeatureService();

export type { TestFeatureConfiguration } from "./types.js";
