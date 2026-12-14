// Search on the models page (P:UserModelsPage): matches the name or the model id, case-insensitive.
import type { MeModel } from "../../../shared/domain/me";

export function filterModels(models: readonly MeModel[], q: string): MeModel[] {
  const needle = q.trim().toLowerCase();
  return models.filter((m) => `${m.display_name} ${m.external_model_id}`.toLowerCase().includes(needle));
}
