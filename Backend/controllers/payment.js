const crypto = require("node:crypto");
const db = require("../config/db");
const Order = require("../models/Order");
const { check, validId } = require("../utils");

exports.enabled = () =>
  !db.demo &&
  process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") &&
  !!process.env.RAZORPAY_KEY_SECRET &&
  !!process.env.RAZORPAY_WEBHOOK_SECRET;

async function gateway(endpoint, body) {
  check(exports.enabled(), "Razorpay test mode is not configured", 503);
  const credentials =
    process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET;
  const response = await fetch("https://api.razorpay.com/v1/" + endpoint, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Basic " + Buffer.from(credentials).toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  check(
    response.ok,
    "Payment service unavailable. Check your orders before retrying.",
    502,
  );
  return response.json();
}
exports.create = async (req, res) => {
  const order = await db.find(Order, {
    _id: validId(req.body.id),
    user: String(req.user._id),
  });
  check(
    order?.status === "Awaiting payment",
    "Order is not awaiting payment",
    409,
  );
  const amount = order.total * 100;
  let gatewayId = order.gatewayId;
  if (!gatewayId) {
    const result = await gateway("orders", {
      amount,
      currency: "INR",
      receipt: String(order._id),
    });
    const updated = await Order.findOneAndUpdate(
      {
        _id: order._id,
        gatewayId: { $exists: false },
        status: "Awaiting payment",
      },
      { $set: { gatewayId: result.id } },
      { new: true },
    );
    check(updated, "Checkout already started. Refresh orders.", 409);
    gatewayId = updated.gatewayId;
  }
  res.json({
    key: process.env.RAZORPAY_KEY_ID,
    amount,
    order_id: gatewayId,
    currency: "INR",
  });
};
exports.verifySignature = function (text, signature, secret) {
  check(
    secret && typeof signature === "string" && /^[a-f0-9]{64}$/.test(signature),
    "Invalid payment signature",
  );
  const expected = crypto.createHmac("sha256", secret).update(text).digest();
  check(
    crypto.timingSafeEqual(expected, Buffer.from(signature, "hex")),
    "Invalid payment signature",
  );
};
exports.checkPayment = function (order, payment) {
  check(
    payment.order_id === order.gatewayId &&
      payment.amount === order.total * 100 &&
      payment.currency === "INR" &&
      payment.status === "captured" &&
      payment.captured === true,
    "Payment not confirmed. Check Orders for updates.",
    409,
  );
};
async function confirm(order, payment) {
  exports.checkPayment(order, payment);
  if (order.paid) return;
  if (order.status === "Cancelled") {
    await Order.updateOne(
      { _id: order._id, status: "Cancelled" },
      {
        $set: { paid: true, status: "Refund required", paymentId: payment.id },
      },
    );
    return;
  }
  const result = await Order.updateOne(
    { _id: order._id, status: "Awaiting payment", paid: false },
    { $set: { paid: true, status: "Confirmed", paymentId: payment.id } },
  );
  if (!result.modifiedCount)
    check(
      await Order.exists({ _id: order._id, paymentId: payment.id }),
      "Review payment",
      409,
    );
}
exports.verify = async (req, res) => {
  const {
    id,
    razorpay_payment_id: pid,
    razorpay_signature: signature,
  } = req.body;
  const order = await db.find(Order, {
    _id: validId(id),
    user: String(req.user._id),
  });
  check(order?.gatewayId && /^pay_[a-zA-Z0-9]+$/.test(pid), "Invalid payment");
  exports.verifySignature(
    order.gatewayId + "|" + pid,
    signature,
    process.env.RAZORPAY_KEY_SECRET,
  );
  const payment = await gateway("payments/" + pid);
  check(payment.id === pid, "Wrong payment");
  await confirm(order, payment);
  res.json({ paid: true });
};
exports.webhook = async (req, res) => {
  check(exports.enabled(), "Payment disabled", 503);
  exports.verifySignature(
    req.body,
    req.get("x-razorpay-signature"),
    process.env.RAZORPAY_WEBHOOK_SECRET,
  );
  const event = JSON.parse(req.body.toString());
  if (event.event === "payment.captured") {
    const payment = event.payload.payment.entity;
    check(typeof payment.order_id === "string", "Missing gateway order");
    const order = await db.find(Order, { gatewayId: payment.order_id });
    check(order, "Unknown order", 404);
    await confirm(order, payment);
  }
  res.json({ received: true });
};
