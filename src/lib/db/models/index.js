/**
 * Central Model Registry
 * Imports all Mongoose models to register their schemas.
 * Import this file anywhere you use .populate() to prevent MissingSchemaError.
 *
 * This is a side-effect-only import — no exports needed.
 * Usage: import '../../../lib/db/models/index.js';
 */

// ── Core user models ──────────────────────────────────────────────────────────
import './User.js';
import './OtpVerification.js';

// ── Location / region models ──────────────────────────────────────────────────
import './Region.js';

// ── Store and product models ──────────────────────────────────────────────────
import './Store.js';
import './Product.js';

// ── Order models ──────────────────────────────────────────────────────────────
import './Order.js';

// ── Rider models ──────────────────────────────────────────────────────────────
import './Rider.js';
import './RiderLocation.js';
import './RiderScoreHistory.js';
import './RiderEarning.js';

// ── Financial models ──────────────────────────────────────────────────────────
import './Payment.js';
import './StoreSettlement.js';
import './PromoCode.js';
import './WalletTransaction.js';

// ── Engagement models ─────────────────────────────────────────────────────────
import './Review.js';
import './SupportTicket.js';
import './Notification.js';

// ── Monitoring models ─────────────────────────────────────────────────────────
import './FraudAlert.js';
import './Incentive.js';
import './Settings.js';