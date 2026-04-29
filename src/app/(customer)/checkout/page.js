'use client';

/**
 * Checkout Page
 * 3-step flow: Address → Payment → Confirmation
 * Integrates with Razorpay for online payments
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, CreditCard, CheckCircle,
  Wallet, Banknote, ChevronRight, ArrowLeft
} from 'lucide-react';
import { useCart } from '../../../hooks/useCart.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { ordersAPI, paymentsAPI } from '../../../lib/api.js';
import CheckoutStepper from '../../../components/customer/CheckoutStepper.js';
import AddressCard from '../../../components/customer/AddressCard.js';
import Button from '../../../components/ui/Button.js';
import { formatPrice } from '../../../lib/helpers.js';
import { VEHICLE_LIMITS } from '../../../lib/vehicleAssignment.js';
import toast from 'react-hot-toast';

// ─── Payment Method Card ──────────────────────────────────────────────────────
function PaymentMethodCard({ method, selected, onSelect }) {
  const methods = {
    razorpay: {
      label:    'Pay Online',
      emoji:    '💳',
      desc:     'UPI, Cards, Net Banking via Razorpay',
      color:    'border-indigo-400 bg-indigo-50'
    },
    wallet: {
      label:    'QuickDrop Wallet',
      emoji:    '👛',
      desc:     'Use your wallet balance',
      color:    'border-emerald-400 bg-emerald-50'
    },
    cod: {
      label:    'Cash on Delivery',
      emoji:    '💵',
      desc:     'Pay when your order arrives',
      color:    'border-amber-400 bg-amber-50'
    }
  };

  const info = methods[method];

  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => onSelect(method)}
      className={`
        w-full flex items-center gap-4 p-4 rounded-2xl border-2
        text-left transition-all duration-200
        ${selected ? info.color : 'border-gray-200 bg-white hover:border-gray-300'}
      `}
    >
      <span className="text-3xl flex-shrink-0">{info.emoji}</span>
      <div className="flex-1">
        <p className="font-black text-gray-900 text-sm">{info.label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{info.desc}</p>
      </div>
      <div className={`
        w-5 h-5 rounded-full border-2 flex-shrink-0
        flex items-center justify-center transition-all
        ${selected
          ? 'border-indigo-500 bg-indigo-500'
          : 'border-gray-300'
        }
      `}>
        {selected && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-2 h-2 bg-white rounded-full"
          />
        )}
      </div>
    </motion.button>
  );
}

// ─── Bill Summary Component ───────────────────────────────────────────────────
function BillSummary({ cart }) {
  const {
    items, subtotal, deliveryFee, platformFee,
    promoDiscount, total, vehicleType, totalWeightKg
  } = cart;

  const vehicleEmoji = {
    bicycle:'🚲', scooty:'🛵', bike:'🏍️',
    three_wheeler:'🛺', four_wheeler:'🚗'
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <h3 className="font-black text-gray-900 mb-4">Order Summary</h3>

      {/* Items */}
      <div className="space-y-2 mb-4 pb-4 border-b border-dashed border-gray-200">
        {items.map(item => (
          <div key={item.productId} className="flex justify-between text-sm">
            <span className="text-gray-600">
              {item.imageEmoji} {item.name} ×{item.qty}
            </span>
            <span className="font-bold text-gray-900">{formatPrice(item.subtotal)}</span>
          </div>
        ))}
      </div>

      {/* Charges */}
      <div className="space-y-2 mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Item Total</span>
          <span className="font-bold">{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600 flex items-center gap-1">
            {vehicleType && <span>{vehicleEmoji[vehicleType]}</span>}
            Delivery Fee
          </span>
          <span className="font-bold">{formatPrice(deliveryFee)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Platform Fee</span>
          <span className="font-bold">{formatPrice(platformFee)}</span>
        </div>
        {promoDiscount > 0 && (
          <div className="flex justify-between text-sm text-emerald-600">
            <span className="font-semibold">Promo Discount</span>
            <span className="font-black">-{formatPrice(promoDiscount)}</span>
          </div>
        )}
      </div>

      <div className="flex justify-between font-black text-base pt-3
                      border-t-2 border-gray-100">
        <span>Total</span>
        <span className="text-indigo-600 text-xl">{formatPrice(total)}</span>
      </div>

      {/* Weight info */}
      {vehicleType && (
        <p className="text-xs text-gray-400 mt-2 text-center">
          {vehicleEmoji[vehicleType]} {VEHICLE_LIMITS[vehicleType]?.label} ·
          {totalWeightKg.toFixed(2)}kg
        </p>
      )}
    </div>
  );
}

// ─── Main Checkout Page ───────────────────────────────────────────────────────
export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const cart   = useCart();
  const {
    items, storeId, storeName, total,
    vehicleType, totalWeightKg, totalVolumeCm3,
    promoCode, promoDiscount, deliveryFee, platformFee,
    subtotal, clearCart, isEmpty
  } = cart;

  const [step,            setStep]            = useState(0);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [paymentMethod,   setPaymentMethod]   = useState('razorpay');
  const [placing,         setPlacing]         = useState(false);
  const [placedOrder,     setPlacedOrder]     = useState(null);

  const steps = ['Address', 'Payment', 'Confirm'];

  // ── Load pre-selected address from cart page ──────────────────────────────
  useEffect(() => {
    const saved = sessionStorage.getItem('checkout_address');
    if (saved) {
      try { setSelectedAddress(JSON.parse(saved)); } catch {}
    } else if (user?.addresses?.length > 0) {
      const def = user.addresses.find(a => a.isDefault) || user.addresses[0];
      setSelectedAddress(def);
    }
  }, [user]);

  // ── Redirect if cart is empty ─────────────────────────────────────────────
  useEffect(() => {
    if (isEmpty && !placedOrder) {
      router.push('/cart');
    }
  }, [isEmpty, placedOrder, router]);

  // ── Place order ───────────────────────────────────────────────────────────
  const placeOrder = async () => {
    if (!selectedAddress) {
      toast.error('Please select a delivery address');
      setStep(0);
      return;
    }

    try {
      setPlacing(true);

      const orderPayload = {
        storeId,
        items: items.map(item => ({
          productId: item.productId,
          qty:       item.qty
        })),
        deliveryAddress: {
          fullAddress: selectedAddress.fullAddress,
          landmark:    selectedAddress.landmark || '',
          city:        selectedAddress.city     || '',
          lat:         selectedAddress.lat      || 12.9716,
          lng:         selectedAddress.lng      || 77.5946,
          instructions:selectedAddress.instructions || ''
        },
        paymentMethod,
        promoCode:    promoCode    || undefined,
        promoDiscount:promoDiscount || 0
      };

      // Place order in DB
      const orderResult = await ordersAPI.create(orderPayload);

      if (!orderResult.ok) {
        toast.error(orderResult.message || 'Failed to place order');
        return;
      }

      const order = orderResult.data.order || orderResult.data;

      // ── Handle payment ────────────────────────────────────────────────────
      if (paymentMethod === 'cod') {
        // COD - no payment needed now
        setPlacedOrder(order);
        clearCart();
        setStep(2);
        toast.success('🎉 Order placed successfully!');

      } else if (paymentMethod === 'wallet') {
        // Wallet payment - verify balance first
        if ((user?.walletBalance || 0) < total) {
          toast.error(`Insufficient wallet balance. You have ${formatPrice(user?.walletBalance || 0)}`);
          return;
        }

        const verifyResult = await paymentsAPI.verify({
          orderId: order._id,
          demo:    true // Wallet payment treated as demo verification
        });

        if (verifyResult.ok) {
          setPlacedOrder(order);
          clearCart();
          setStep(2);
          toast.success('💳 Payment successful!');
        } else {
          toast.error('Payment failed. Please try another method.');
        }

      } else {
        // Razorpay online payment
        const payOrderResult = await paymentsAPI.createOrder({
          orderId:  order._id,
          amount:   total,
          currency: 'INR'
        });

        if (!payOrderResult.ok) {
          toast.error('Failed to initiate payment. Please try again.');
          return;
        }

        const payData = payOrderResult.data;

        if (payData.demo) {
          // Demo mode - simulate successful payment
          const verifyResult = await paymentsAPI.verify({
            orderId:           order._id,
            razorpayOrderId:   payData.razorpayOrderId,
            razorpayPaymentId: `pay_demo_${Date.now()}`,
            demo:              true
          });

          if (verifyResult.ok) {
            setPlacedOrder(order);
            clearCart();
            setStep(2);
            toast.success('✅ Payment verified! Order confirmed.');
          }
          return;
        }

        // Real Razorpay checkout
        const options = {
          key:         payData.keyId,
          amount:      payData.amount,
          currency:    payData.currency,
          order_id:    payData.razorpayOrderId,
          name:        'QuickDrop',
          description: `Order #${order.orderNumber}`,
          prefill: {
            name:    user?.name  || '',
            contact: user?.phone || ''
          },
          theme: { color: '#6366f1' },
          handler: async (response) => {
            // Payment successful - verify signature
            const verifyResult = await paymentsAPI.verify({
              orderId:           order._id,
              razorpayOrderId:   response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            });

            if (verifyResult.ok) {
              setPlacedOrder(order);
              clearCart();
              setStep(2);
              toast.success('🎉 Payment successful!');
            } else {
              toast.error('Payment verification failed. Contact support.');
            }
          },
          modal: {
            ondismiss: () => {
              toast('Payment cancelled', { icon: 'ℹ️' });
            }
          }
        };

        // Load Razorpay script
        const script  = document.createElement('script');
        script.src    = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => {
          const rzp = new window.Razorpay(options);
          rzp.open();
        };
        document.body.appendChild(script);
      }
    } catch (error) {
      console.error('placeOrder error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-4 space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => step > 0 ? setStep(step - 1) : router.back()}
          className="w-10 h-10 bg-white rounded-xl border border-gray-200
                     flex items-center justify-center shadow-sm"
        >
          <ArrowLeft size={18} className="text-gray-700" />
        </motion.button>
        <div>
          <h1 className="text-xl font-black text-gray-900">Checkout</h1>
          <p className="text-xs text-gray-500">{storeName}</p>
        </div>
      </div>

      {/* ── Stepper ── */}
      <CheckoutStepper
        currentStep={step}
        onStepClick={(s) => s < step && setStep(s)}
      />

      <AnimatePresence mode="wait">

        {/* ── STEP 0: Address ── */}
        {step === 0 && (
          <motion.div
            key="address"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <h2 className="font-black text-gray-900 flex items-center gap-2">
              <MapPin size={18} className="text-indigo-500" />
              Delivery Address
            </h2>

            {user?.addresses?.length > 0 ? (
              <div className="space-y-3">
                {user.addresses.map(addr => (
                  <AddressCard
                    key={addr._id}
                    address={addr}
                    selected={selectedAddress?._id === addr._id}
                    onSelect={() => setSelectedAddress(addr)}
                    showActions={false}
                  />
                ))}
              </div>
            ) : (
              <div className="p-6 bg-gray-50 rounded-2xl text-center border-2
                              border-dashed border-gray-200">
                <MapPin size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="font-bold text-gray-700 mb-1">No saved addresses</p>
                <p className="text-sm text-gray-500 mb-4">
                  Add an address in your profile
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => router.push('/profile')}
                >
                  Add Address
                </Button>
              </div>
            )}

            <Button
              onClick={() => setStep(1)}
              disabled={!selectedAddress}
              fullWidth
              size="lg"
              iconRight={<ChevronRight size={18} />}
            >
              Continue to Payment
            </Button>
          </motion.div>
        )}

        {/* ── STEP 1: Payment ── */}
        {step === 1 && (
          <motion.div
            key="payment"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <h2 className="font-black text-gray-900 flex items-center gap-2">
              <CreditCard size={18} className="text-indigo-500" />
              Payment Method
            </h2>

            {/* Payment methods */}
            <div className="space-y-3">
              <PaymentMethodCard
                method="razorpay"
                selected={paymentMethod === 'razorpay'}
                onSelect={setPaymentMethod}
              />
              <PaymentMethodCard
                method="wallet"
                selected={paymentMethod === 'wallet'}
                onSelect={setPaymentMethod}
              />
              <PaymentMethodCard
                method="cod"
                selected={paymentMethod === 'cod'}
                onSelect={setPaymentMethod}
              />
            </div>

            {/* Wallet balance info */}
            {paymentMethod === 'wallet' && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl"
              >
                <p className="text-sm font-bold text-emerald-800">
                  💰 Available Balance: {formatPrice(user?.walletBalance || 0)}
                </p>
                {(user?.walletBalance || 0) < total && (
                  <p className="text-xs text-red-600 font-bold mt-1">
                    ⚠️ Insufficient balance. Please select another method.
                  </p>
                )}
              </motion.div>
            )}

            {/* Order summary */}
            <BillSummary cart={cart} />

            <Button
              onClick={placeOrder}
              loading={placing}
              fullWidth
              size="lg"
              disabled={
                placing ||
                (paymentMethod === 'wallet' && (user?.walletBalance || 0) < total)
              }
            >
              {paymentMethod === 'cod'
                ? `Place Order · ${formatPrice(total)}`
                : `Pay ${formatPrice(total)}`
              }
            </Button>
          </motion.div>
        )}

        {/* ── STEP 2: Success ── */}
        {step === 2 && placedOrder && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-8 space-y-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', bounce: 0.5, delay: 0.1 }}
              className="w-28 h-28 bg-gradient-to-br from-emerald-400 to-green-500
                         rounded-full flex items-center justify-center
                         mx-auto shadow-xl shadow-emerald-200 text-6xl"
            >
              🎉
            </motion.div>

            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">
                Order Placed!
              </h2>
              <p className="text-gray-500">
                #{placedOrder.orderNumber}
              </p>
              <p className="text-sm text-gray-600 mt-2">
                {formatPrice(placedOrder.totalAmount)} ·{' '}
                {placedOrder.paymentMethod === 'cod' ? '💵 Pay on delivery' : '✅ Paid'}
              </p>
            </div>

            <div className="bg-indigo-50 border border-indigo-100
                            rounded-2xl p-4 text-left">
              <p className="text-sm font-bold text-indigo-900 mb-1">
                Estimated Delivery
              </p>
              <p className="text-2xl font-black text-indigo-700">
                {placedOrder.estimatedDeliveryMin || 30} min
              </p>
              <p className="text-xs text-indigo-600 mt-1">
                We'll notify you at each step!
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                onClick={() => router.push(`/tracking/${placedOrder._id}`)}
                fullWidth
                size="lg"
                iconRight={<ChevronRight size={18} />}
              >
                📍 Track Your Order
              </Button>
              <Button
                variant="ghost"
                onClick={() => router.push('/home')}
                fullWidth
              >
                Continue Shopping
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}