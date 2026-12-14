// Public surface of the models feature: the user's model list and its path (also read by the keys and
// smart routing pages). ModelsPage is not exported: src/app/routes.ts imports it lazily.
export { MODELS_PATH } from "./data/modelsRepository";
export { createModels } from "./application/models.svelte";
