// Reads of the models page.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import type { MeModel } from "../../../shared/domain/me";
import { MODELS_PATH } from "../data/modelsRepository";

export const createModels = (): ApiResource<MeModel[]> => createApiResource<MeModel[]>(() => MODELS_PATH);
