import { inMemoryEngine } from "../engine/inMemoryEngine";

export const notificationsApi = {
  list: () => inMemoryEngine.listNotifications(),
  markRead: (id) => inMemoryEngine.markNotificationRead(id),
  markAllRead: () => inMemoryEngine.markAllNotificationsRead(),
};
