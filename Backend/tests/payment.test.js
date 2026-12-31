// Exercise gateway callbacks with a fake provider. No network or card data.
process.env.NODE_ENV = "test";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const pay = require("../controllers/payment");
const db = require("../config/db");
const Order = require("../models/Order");

test("Razorpay order, signed callback, duplicated webhook and late capture", async (t) => {
  const id = "a".repeat(24);
  const row = {
    _id: id,
    user: "customer",
    status: "Awaiting payment",
    total: 300,
    paid: false,
  };
  const payment = {
    id: "pay_mock",
    order_id: "order_mock",
    captured: true,
    status: "captured",
    amount: 30000,
    currency: "INR",
  };
  const sign = (text, key) =>
    crypto.createHmac("sha256", key).update(text).digest("hex");
  const secret = crypto.randomUUID();
  const hookKey = crypto.randomUUID();
  process.env.RAZORPAY_KEY_ID = "rzp_test_mock";
  process.env.RAZORPAY_KEY_SECRET = secret;
  process.env.RAZORPAY_WEBHOOK_SECRET = hookKey;
  t.mock.method(pay, "enabled", () => true);
  t.mock.method(db, "find", async () => ({ ...row }));
  t.mock.method(Order, "findOneAndUpdate", async (filter, update) =>
    Object.assign(row, update.$set),
  );
  t.mock.method(Order, "updateOne", async (filter, update) => {
    Object.assign(row, update.$set);
    return { modifiedCount: 1 };
  });
  t.mock.method(global, "fetch", async (url, opts) => {
    if (url.endsWith("/orders")) {
      assert.equal(JSON.parse(opts.body).amount, 30000);
      return Response.json({ id: "order_mock" });
    }
    assert.ok(url.endsWith("/payments/pay_mock"));
    return Response.json(payment);
  });
  let result;
  const res = {
    json(value) {
      result = value;
    },
  };
  const req = { user: { _id: "customer" }, body: { id } };
  await pay.create(req, res);
  assert.equal(result.order_id, "order_mock");
  req.body.razorpay_payment_id = "pay_mock";
  req.body.razorpay_signature = sign("order_mock|pay_mock", secret);
  await pay.verify(req, res);
  assert.equal(row.status, "Confirmed");
  assert.equal(row.paid, true);
  const body = Buffer.from(
    JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: payment } },
    }),
  );
  const webhook = { body, get: () => sign(body, hookKey) };
  await pay.webhook(webhook, res);
  assert.equal(row.status, "Confirmed");
  await assert.rejects(
    pay.webhook({ ...webhook, get: () => sign("invalid", hookKey) }, res),
  );
  row.status = "Cancelled";
  row.paid = false;
  await pay.webhook(webhook, res);
  assert.equal(row.status, "Refund required");
});
