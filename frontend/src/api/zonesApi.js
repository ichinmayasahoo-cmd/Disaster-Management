import { inMemoryEngine } from "../engine/inMemoryEngine";

export const zonesApi = {
  listZones: (params) => inMemoryEngine.listZones(params),
  createZone: (payload) => inMemoryEngine.createZone(payload),
  updateZone: (id, payload) => inMemoryEngine.updateZone(id, payload),
  deleteZone: (id) => inMemoryEngine.deleteZone(id),
  getHeatmap: () => inMemoryEngine.getHeatmap(),
  getPublicStats: () => inMemoryEngine.getPublicStats(),
};
