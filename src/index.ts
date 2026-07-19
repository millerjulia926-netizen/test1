import { env } from "./config/env.js";
import { testFeatureService } from "./testFeature/service.js";

console.log(`test1 running in ${env.nodeEnv} mode on port ${env.port}`);
console.log("test-new-feature service ready (createInstance / updateSettings)");

export { env, testFeatureService };
