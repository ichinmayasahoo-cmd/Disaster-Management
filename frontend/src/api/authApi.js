import { inMemoryEngine } from "../engine/inMemoryEngine";

export const authApi = {
  register: (payload) => inMemoryEngine.register(payload),
  login: (payload) => inMemoryEngine.login(payload),
  logout: () => inMemoryEngine.logout(),
  me: () => inMemoryEngine.me(),
  updateProfile: (payload) => inMemoryEngine.updateProfile(payload),
};
