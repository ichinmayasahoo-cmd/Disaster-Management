import { inMemoryEngine } from "../engine/inMemoryEngine";

export const adminApi = {
  listUsers: (params) => inMemoryEngine.listUsers(params),
  toggleUserStatus: (id, is_active) => inMemoryEngine.toggleUserStatus(id, is_active),
  verifyNgo: (ngoId, verification_status) =>
    inMemoryEngine.verifyNgo(ngoId, verification_status),
  verifyRequest: (id, payload) => inMemoryEngine.verifyRequest(id, payload),
  getMatchCandidates: (id) => inMemoryEngine.getMatchCandidates(id),
  recalculatePriorities: () => inMemoryEngine.recalculatePriorities(),
  createManualMatch: (id, payload) => inMemoryEngine.createManualMatch(id, payload),
  getDeliveries: () => inMemoryEngine.getAdminDeliveries(),
  getDonations: () => inMemoryEngine.getAdminDonations(),
  getAnalytics: () => inMemoryEngine.getAdminAnalytics(),
  exportCsv: () => inMemoryEngine.exportCsv(),
};
