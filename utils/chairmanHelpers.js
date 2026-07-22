import { ActivityLog } from "../models/ActivityLog.js";
import { Notification } from "../models/Notification.js";

export const logActivity = async (userId, action, details, ipAddress = "") => {
  try {
    if (!userId) return;
    await ActivityLog.create({
      user: userId,
      action,
      details,
      ipAddress,
    });
  } catch (err) {
    console.error("Failed to log activity:", err);
  }
};

export const createNotification = async (title, message, category) => {
  try {
    await Notification.create({
      title,
      message,
      category,
      isRead: false,
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
};
