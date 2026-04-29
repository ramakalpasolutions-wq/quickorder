// SupportTicket Model - Customer support conversation threads
// Multi-message threaded conversation between customer and agent
// Supports internal notes, file attachments, refund processing
// Priority queuing system for SLA management

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// TICKET MESSAGE SUB-SCHEMA
// Individual message within a support thread
// ─────────────────────────────────────────────────────────
const TicketMessageSchema = new Schema(
  {
    // Who sent this message
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Sender is required"],
    },

    // Message content
    message: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
      maxlength: [2000, "Message cannot exceed 2000 characters"],
    },

    // Cloudinary URLs for attached files/images
    attachments: {
      type: [String],
      default: [],
    },

    // Internal notes are only visible to agents, not customers
    isInternal: {
      type: Boolean,
      default: false,
    },

    // Message type for UI rendering
    messageType: {
      type: String,
      enum: ["text", "status_update", "refund_issued", "escalation"],
      default: "text",
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

// ─────────────────────────────────────────────────────────
// MAIN SUPPORT TICKET SCHEMA
// ─────────────────────────────────────────────────────────
const SupportTicketSchema = new Schema(
  {
    // Human-readable ticket identifier
    // Format: TKT-YYYYMMDD-XXXX
    ticketNumber: {
      type: String,
      unique: true,
      required: true,
      uppercase: true,
    },

    // Customer who raised the ticket
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },

    // Support agent assigned to resolve
    agentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    // Related order (if ticket is about a specific order)
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    // Brief description of the issue
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
      maxlength: [200, "Subject cannot exceed 200 characters"],
    },

    // Issue category for routing to right team
    category: {
      type: String,
      enum: {
        values: [
          "order_not_delivered",
          "wrong_items",
          "payment_issue",
          "refund",
          "rider_complaint",
          "store_complaint",
          "app_issue",
          "account_issue",
          "other",
        ],
        message: "{VALUE} is not a valid category",
      },
      default: "other",
    },

    // Priority level for SLA management
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },

    // Current status of the ticket
    status: {
      type: String,
      enum: {
        values: ["open", "in_progress", "waiting_customer", "resolved", "closed"],
        message: "{VALUE} is not a valid status",
      },
      default: "open",
    },

    // Message thread
    messages: {
      type: [TicketMessageSchema],
      default: [],
    },

    // Refund details if applicable
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isRefundIssued: {
      type: Boolean,
      default: false,
    },
    refundIssuedAt: {
      type: Date,
      default: null,
    },

    // Resolution details
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionNote: {
      type: String,
      default: null,
      trim: true,
    },

    // Customer satisfaction after resolution (1-5)
    satisfactionRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },

    // SLA deadline based on priority
    slaDeadline: {
      type: Date,
      default: null,
    },

    // Tags for categorization and reporting
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────
SupportTicketSchema.index({ userId: 1 });
SupportTicketSchema.index({ agentId: 1, status: 1 });
SupportTicketSchema.index({ status: 1, priority: -1 });
SupportTicketSchema.index({ ticketNumber: 1 });
SupportTicketSchema.index({ createdAt: -1 });
SupportTicketSchema.index({ slaDeadline: 1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Whether ticket has breached SLA
SupportTicketSchema.virtual("isSlaBreached").get(function () {
  if (!this.slaDeadline) return false;
  return new Date() > this.slaDeadline && this.status !== "resolved";
});

// Time since ticket was created
SupportTicketSchema.virtual("ageHours").get(function () {
  return Math.floor((Date.now() - this.createdAt) / 3600000);
});

// Last message in thread
SupportTicketSchema.virtual("lastMessage").get(function () {
  if (!this.messages.length) return null;
  return this.messages[this.messages.length - 1];
});

// ─────────────────────────────────────────────────────────
// PRE-SAVE HOOKS
// ─────────────────────────────────────────────────────────

// Auto-generate ticket number and set SLA deadline
SupportTicketSchema.pre("save", function (next) {
  // Generate ticket number for new tickets
  if (this.isNew) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.ticketNumber = `TKT-${dateStr}-${random}`;

    // Set SLA deadline based on priority
    const slaHours = { urgent: 2, high: 4, medium: 24, low: 72 };
    const hours = slaHours[this.priority] || 24;
    this.slaDeadline = new Date(Date.now() + hours * 3600000);
  }

  // Update resolvedAt when status changes to resolved
  if (this.isModified("status") && this.status === "resolved" && !this.resolvedAt) {
    this.resolvedAt = new Date();
  }

  next();
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get tickets by status for agent dashboard
SupportTicketSchema.statics.getAgentQueue = async function (
  agentId,
  status = "open"
) {
  return this.find({ agentId, status })
    .populate("userId", "name phone")
    .populate("orderId", "orderNumber totalAmount")
    .sort({ priority: -1, createdAt: 1 })
    .lean();
};

// Get unassigned tickets
SupportTicketSchema.statics.getUnassigned = async function () {
  return this.find({ agentId: null, status: "open" })
    .populate("userId", "name phone")
    .sort({ priority: -1, slaDeadline: 1 })
    .lean();
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const SupportTicket =
  mongoose.models.SupportTicket ||
  mongoose.model("SupportTicket", SupportTicketSchema);

export default SupportTicket;