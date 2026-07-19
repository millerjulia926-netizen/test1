/** Configuration captured when a test-feature instance is created. */
export interface TestFeatureConfiguration {
  /** Human-readable label for the suite this instance exercises. */
  suite: string;
  /** Optional timeout for a single run, in milliseconds. */
  timeoutMs?: number;
  /** Whether the instance is enabled for scheduling. */
  enabled?: boolean;
}

/** Mutable settings for an existing test-feature instance. */
export interface TestFeatureSettings {
  suite?: string;
  timeoutMs?: number;
  enabled?: boolean;
}

export interface TestFeatureInstance {
  id: string;
  name: string;
  configuration: Required<Pick<TestFeatureConfiguration, "suite">> & {
    timeoutMs: number;
    enabled: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export type ValidationError = {
  type: "validation";
  message: string;
  fields: Record<string, string>;
};

export type ConflictError = {
  type: "conflict";
  message: string;
};

export type NotFoundError = {
  type: "not_found";
  message: string;
};

export type CreateInstanceResult =
  | { ok: true; instance: TestFeatureInstance }
  | { ok: false; error: ValidationError | ConflictError };

export type UpdateSettingsResult =
  | { ok: true; instance: TestFeatureInstance }
  | { ok: false; error: ValidationError | NotFoundError };

export interface CreateInstanceInput {
  name?: unknown;
  configuration?: unknown;
}
