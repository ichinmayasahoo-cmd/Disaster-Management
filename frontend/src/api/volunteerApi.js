import { inMemoryEngine } from "../engine/inMemoryEngine";

export const volunteerApi = {
  getNearbyRequests: (params) => inMemoryEngine.getNearbyRequests(params),
  acceptDelivery: (payload) => inMemoryEngine.acceptDelivery(payload),
  getMyDeliveries: () => inMemoryEngine.getMyDeliveries(),
  updateDeliveryStatus: (id, payload) => inMemoryEngine.updateDeliveryStatus(id, payload),
  updateAvailability: (availability_status) =>
    inMemoryEngine.updateAvailability(availability_status),
};
