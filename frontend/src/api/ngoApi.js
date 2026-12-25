import { inMemoryEngine } from "../engine/inMemoryEngine";

export const ngoApi = {
  getInventory: () => inMemoryEngine.getNgoInventory(),
  addInventory: (payload) => inMemoryEngine.addNgoInventory(payload),
  updateInventory: (id, payload) => inMemoryEngine.updateNgoInventory(id, payload),
  deleteInventory: (id) => inMemoryEngine.deleteNgoInventory(id),
  getDonations: () => inMemoryEngine.getNgoDonations(),
  createDonation: (payload) => inMemoryEngine.createNgoDonation(payload),
  getMatches: () => inMemoryEngine.getNgoMatches(),
  confirmMatch: (id) => inMemoryEngine.confirmNgoMatch(id),
  cancelMatch: (id) => inMemoryEngine.cancelNgoMatch(id),
};
