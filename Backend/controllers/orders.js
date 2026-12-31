const db = require("../config/db");
const User = require("../models/User");
const Product = require("../models/product");
const Order = require("../models/Order");
const cart = require("./cart");
const payment = require("./payment");
const { field, check, validId } = require("../utils");

exports.create = async (req, res) => {
  const user = String(req.user._id);
  const { method, requestId, address = {}, total } = req.body;
  check(
    typeof requestId === "string" && /^[a-z0-9-]{16,60}$/i.test(requestId),
    "Invalid checkout reference",
  );
  check(
    method === "COD" || (method === "Razorpay" && payment.enabled()),
    "Choose a supported payment method",
  );
  const shipping = {};
  for (const key of ["name", "street", "city", "state", "pin", "phone"])
    shipping[key] = field(address[key], key, 200);
  check(
    /^\d{10}$/.test(shipping.phone) && /^[1-9]\d{5}$/.test(shipping.pin),
    "Check phone and PIN code",
  );
  const order = await db.transaction(async (session) => {
    const existing = await db.find(Order, { user, requestId }, session);
    if (existing) return existing;
    const account = await db.find(User, { _id: user }, session);
    check(account.cart?.length, "Your cart is empty", 409);
    const items = await cart.quote(account.cart, session, true);
    const amount = items.reduce(
      (sum, line) => sum + line.price * line.quantity,
      0,
    );
    check(
      amount === total,
      "Price changed. Refresh your cart before ordering.",
      409,
    );
    const result = await db.insert(
      Order,
      {
        user,
        requestId,
        items,
        address: shipping,
        total: amount,
        method,
        paid: false,
        status: method === "COD" ? "Confirmed" : "Awaiting payment",
      },
      session,
    );
    await db.update(User, user, { cart: [] }, session);
    return result;
  });
  res.status(201).json(order);
};
exports.list = async (req, res) => {
  const filter =
    req.user.role === "admin" && req.query.all === "true"
      ? {}
      : { user: String(req.user._id) };
  const orders = await db.list(Order, filter);
  res.json(
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
  );
};
async function release(order, session) {
  for (const line of order.items) {
    const product = await db.find(Product, { _id: line._id }, session);
    await db.update(
      Product,
      line._id,
      { stock: product.stock + line.quantity },
      session,
    );
  }
  return db.update(Order, order._id, { status: "Cancelled" }, session);
}
exports.change = async (req, res) => {
  const result = await db.transaction(async (session) => {
    const order = await db.find(
      Order,
      { _id: validId(req.params.id) },
      session,
    );
    check(order, "Unknown order", 404);
    const next = req.body.status;
    if (next === "Cancelled" && order.status === "Confirmed" && !order.paid)
      return release(order, session);
    const steps = {
      Confirmed: "Packed",
      Packed: "Shipped",
      Shipped: "Delivered",
    };
    check(
      steps[order.status] && steps[order.status] === next,
      "Invalid order transition",
      409,
    );
    return db.update(
      Order,
      order._id,
      { status: next, paid: order.paid || next === "Delivered" },
      session,
    );
  });
  res.json(result);
};
// Abandoned online checkouts release stock after 30 minutes.
exports.expire = async () => {
  if (db.demo) return;
  const pending = await Order.find({
    status: "Awaiting payment",
    createdAt: { $lt: new Date(Date.now() - 1800000) },
  }).limit(100);
  for (const row of pending) {
    await db.transaction(async (session) => {
      const order = await db.find(Order, { _id: row._id }, session);
      if (order.status === "Awaiting payment") await release(order, session);
    });
  }
};
