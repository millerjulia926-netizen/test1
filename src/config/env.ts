export type AppEnvironment = "development" | "staging" | "production";

export interface EnvConfig {
  nodeEnv: AppEnvironment;
  port: number;
}

const APP_ENVIRONMENTS: readonly AppEnvironment[] = ["development", "staging", "production"];

function parseAppEnvironment(value: string | undefined): AppEnvironment {
  if (value && APP_ENVIRONMENTS.includes(value as AppEnvironment)) {
    return value as AppEnvironment;
  }

  return "development";
}

const defaults: Record<AppEnvironment, Omit<EnvConfig, "nodeEnv">> = {
  development: { port: 3000 },
  staging: { port: 3000 },
  production: { port: 3000 },
};

export function loadEnv(overrideNodeEnv?: AppEnvironment): EnvConfig {
  const nodeEnv = overrideNodeEnv ?? parseAppEnvironment(process.env.NODE_ENV);
  const base = defaults[nodeEnv];

  return {
    nodeEnv,
    port: Number(process.env.PORT ?? base.port),
  };
}

export const env = loadEnv();
