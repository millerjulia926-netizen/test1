import type { TestFeatureInstance } from "./types.js";

/** In-memory store for test-feature instances (scaffolding / pipeline validation). */
export class TestFeatureStore {
  private readonly byId = new Map<string, TestFeatureInstance>();
  private readonly idsByName = new Map<string, string>();

  getById(id: string): TestFeatureInstance | undefined {
    return this.byId.get(id);
  }

  getByName(name: string): TestFeatureInstance | undefined {
    const id = this.idsByName.get(name);
    return id ? this.byId.get(id) : undefined;
  }

  save(instance: TestFeatureInstance): void {
    this.byId.set(instance.id, instance);
    this.idsByName.set(instance.name, instance.id);
  }

  clear(): void {
    this.byId.clear();
    this.idsByName.clear();
  }
}

export const defaultStore = new TestFeatureStore();
