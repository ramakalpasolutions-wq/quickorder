// WalletTransaction Model - Customer wallet credit/debit history
// Platform wallet: customers can add money, get cashback, refunds
// Used for wallet payments during checkout
// Running balance tracked per transaction

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// WALLET TRANSACTION SCHEMA
// ─────────────────────────────────────────────────────────
const WalletTransactionSchema = new Schema(
  {
    // User whose wallet was affected
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },

    // Transaction type determines credit or debit
    type: {
      type: String,
      enum: {
        values: ["credit", "debit", "refund", "cashback", "adjustment"],
        message: "{VALUE} is not a valid transaction type",
      },
      required: [true, "Transaction type is required"],
    },

    // Amount in INR (always positive, direction determined by type)
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
    },

    // Wallet balance after this transaction
    // Stored for instant balance display without aggregation
    balanceAfter: {
      type: Number,
      required: [true, "Balance after transaction is required"],
      min: 0,
    },

    // Human-readable description
    description: {
      type: String,
      trim: true,
      required: [true, "Description is required"],
    },

    // Related order if this transaction is order-specific
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    // Reference number for money added via payment gateway
    paymentReference: {
      type: String,
      default: null,
      trim: true,
    },

    // Whether this transaction is reversed/cancelled
    isReversed: {
      type: Boolean,
      default: false,
    },

    // Admin who made manual adjustment
    adjustedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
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
WalletTransactionSchema.index({ userId: 1, createdAt: -1 });
WalletTransactionSchema.index({ userId: 1, type: 1 });
WalletTransactionSchema.index({ orderId: 1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Is this transaction a credit (adds money)?
WalletTransactionSchema.virtual("isCredit").get(function () {
  return ["credit", "refund", "cashback"].includes(this.type);
});

// Is this transaction a debit (removes money)?
WalletTransactionSchema.virtual("isDebit").get(function () {
  return this.type === "debit";
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Credit money to user wallet (atomic operation)
WalletTransactionSchema.statics.creditWallet = async function (
  userId,
  amount,
  type,
  description,
  orderId = null
) {
  const User = mongoose.model("User");

  // Use findOneAndUpdate for atomic balance update
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { walletBalance: amount } },
    { new: true, select: "walletBalance" }
  );

  if (!user) throw new Error("User not found");

  // Create transaction record
  return this.create({
    userId,
    type,
    amount,
    balanceAfter: user.walletBalance,
    description,
    orderId,
  });
};

// Debit money from user wallet (with balance check)
WalletTransactionSchema.statics.debitWallet = async function (
  userId,
  amount,
  description,
  orderId = null
) {
  const User = mongoose.model("User");

  // Check current balance first
  const user = await User.findById(userId).select("walletBalance");
  if (!user) throw new Error("User not found");
  if (user.walletBalance < amount) {
    throw new Error(
      `Insufficient wallet balance. Available: ₹${user.walletBalance}`
    );
  }

  // Atomically deduct balance
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $inc: { walletBalance: -amount } },
    { new: true, select: "walletBalance" }
  );

  return this.create({
    userId,
    type: "debit",
    amount,
    balanceAfter: updatedUser.walletBalance,
    description,
    orderId,
  });
};

// Get wallet statement with pagination
WalletTransactionSchema.statics.getStatement = async function (
  userId,
  page = 1,
  limit = 20
) {
  const skip = (page - 1) * limit;
  const [transactions, total] = await Promise.all([
    this.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    this.countDocuments({ userId }),
  ]);
  return { transactions, total, page, totalPages: Math.ceil(total / limit) };
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const WalletTransaction =
  mongoose.models.WalletTransaction ||
  mongoose.model("WalletTransaction", WalletTransactionSchema);

export default WalletTransaction;