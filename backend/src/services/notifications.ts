export type NotificationType = 'verified' | 'rejected' | 'pending';

export interface Notification {
  userId: string;
  message: string;
  type: NotificationType;
  timestamp: string;
}

const notifications: Notification[] = [];

export function addNotification(notification: Notification) {
  notifications.unshift(notification);
}

export function getNotifications(userId: string): Notification[] {
  return notifications.filter((item) => item.userId === userId);
}
