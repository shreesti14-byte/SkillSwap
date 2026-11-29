import Notification from '../models/Notification.js';

export const createNotification = async ({
  recipient,
  sender = null,
  type,
  title,
  message,
  link = '',
}) => {
  try {
    if (!recipient) return null;
    return await Notification.create({
      recipient,
      sender,
      type,
      title,
      message,
      link,
    });
  } catch (error) {
    console.error('Failed to create notification:', error.message);
    return null;
  }
};
