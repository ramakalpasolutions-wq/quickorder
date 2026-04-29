// Notification Model - In-app notification records
// Stores all notifications sent to users
// TTL index auto-deletes after 30 days to keep collection lean
// Supports push notification data payload

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// NOTIFICATION SCHEMA
// ─────────────────────────────────────────────────────────
const NotificationSchema = new Schema(
  {
    // Recipient user
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },

    // Notification title (shown in push notification header)
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },

    // Notification body text
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      maxlength: [500, "Message cannot exceed 500 characters"],
    },

    // Notification category for filtering
    type: {
      type: String,
      enum: {
        values: ["order", "promo", "system", "rider", "payment", "support"],
        message: "{VALUE} is not a valid notification type",
      },
      required: [true, "Type is required"],
    },

    // Dynamic data payload for deep linking
    // e.g., { orderId: "xxx" } → links to order tracking
    data: {
      type: Schema.Types.Mixed,
      default: null,
    },

    // Emoji icon for the notification
    icon: {
      type: String,
      default: "🔔",
    },

    // Whether user has read this notification
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },

    // When user read it
    readAt: {
      type: Date,
      default: null,
    },

    // Whether push notification was sent to device
    isPushSent: {
      type: Boolean,
      default: false,
    },

    // Action URL for when notification is tapped
    actionUrl: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────
NotificationSchema.index({ userId: 1, isRead: 1 });
NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ type: 1 });

// TTL index - auto-delete notifications after 30 days
// Keeps the collection lean without manual cleanup
NotificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 2592000 } // 30 days
);

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get unread count for a user (for badge display)
NotificationSchema.statics.getUnreadCount = async function (userId) {
  return this.countDocuments({ userId, isRead: false });
};

// Mark all notifications as read for a user
NotificationSchema.statics.markAllRead = async function (userId) {
  return this.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
};

// Create and send notification to user
NotificationSchema.statics.createForUser = async function (
  userId,
  title,
  message,
  type,
  data = null,
  icon = "🔔"
) {
  return this.create({
    userId,
    title,
    message,
    type,
    data,
    icon,
    actionUrl: data?.orderId ? `/tracking/${data.orderId}` : null,
  });
};

// Bulk create notifications for multiple users
NotificationSchema.statics.createBulk = async function (userIds, notificationData) {
  const notifications = userIds.map((userId) => ({
    userId,
    ...notificationData,
  }));
  return this.insertMany(notifications);
};

// Get paginated notifications for a user
NotificationSchema.statics.getUserNotifications = async function (
  userId,
  page = 1,
  limit = 20
) {
  const skip = (page - 1) * limit;
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Notification =
  mongoose.models.Notification ||
  mongoose.model("Notification", NotificationSchema);

export default Notification;