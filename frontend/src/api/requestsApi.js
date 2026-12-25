import { inMemoryEngine } from "../engine/inMemoryEngine";

export const requestsApi = {
  list: (params) => inMemoryEngine.listRequests(params),
  getById: (id) => inMemoryEngine.getRequestById(id),
  create: (payload) => inMemoryEngine.createRequest(payload),
  update: (id, payload) => inMemoryEngine.updateRequest(id, payload),
  cancel: (id) => inMemoryEngine.cancelRequest(id),
};
