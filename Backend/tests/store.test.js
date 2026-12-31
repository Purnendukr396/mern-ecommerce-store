process.env.NODE_ENV = "test";
process.env.PORT = "5097";
const test = require("node:test");
const assert = require("node:assert/strict");
const { start } = require("../app");
const pay = require("../controllers/payment");
const crypto = require("node:crypto");
let server;
let token = "";
let admin = "";
let product;
let order;
const address = {
  name: "Sample",
  phone: "0000000000",
  street: "Example",
  city: "Demo",
  state: "Test",
  pin: "100000",
};
const body = { address, method: "COD", requestId: crypto.randomUUID() };
test.before(async () => {
  server = await start();
  if (!server.listening) await require("events").once(server, "listening");
});
test.after(() => server.close());

async function request(method, path, data, status = 200, cookie = token) {
  const response = await fetch("http://127.0.0.1:5097/api/" + path, {
    method,
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const value = await response.json();
  assert.equal(response.status, status, JSON.stringify(value).slice(0, 100));
  return { value, cookie: response.headers.get("set-cookie")?.split(";")[0] };
}
test("register without returning password or accepting admin role", async () => {
  const result = await request("POST", "users/register", {
    name: "Example",
    email: "test@example.test",
    password: "example123",
    role: "admin",
  });
  token = result.cookie;
  assert.equal(result.value.role, "user");
  assert.equal(result.value.password, undefined);
  await request("POST", "products/add", {}, 403);
  await request("GET", "orders", undefined, 401, "");
});
test("filter catalog and read one product", async () => {
  const result = await request("GET", "products?category=Women&limit=2");
  assert.equal(result.value.products.length, 2);
  product = result.value.products[0];
  const detail = await request("GET", "products/" + product._id);
  assert.equal(detail.value.category, "Women");
});
test("cart uses server prices and preserves different sizes", async () => {
  const cart = ["S", "M"].map((size) => ({
    _id: product._id,
    price: 1,
    quantity: 1,
    size,
  }));
  const result = await request("PUT", "cart", { cart });
  assert.equal(result.value.length, 2);
  assert.equal(result.value[0].price, product.price);
  await request(
    "PUT",
    "cart",
    { cart: [{ ...cart[0], size: "invalid" }] },
    400,
  );
  body.total = product.price * 2;
});
test("rollback if order total is wrong", async () => {
  await request("POST", "orders", { ...body, total: 1 }, 409);
  const result = await request("GET", "products/" + product._id);
  assert.equal(result.value.stock, product.stock);
});
test("COD replay creates one order and decrements once", async () => {
  order = (await request("POST", "orders", body, 201)).value;
  const repeat = await request("POST", "orders", body, 201);
  assert.equal(repeat.value._id, order._id);
  assert.equal((await request("GET", "cart")).value.length, 0);
  assert.equal((await request("GET", "orders")).value.length, 1);
  assert.equal(
    (await request("GET", "products/" + product._id)).value.stock,
    product.stock - 2,
  );
});
test("order ownership and admin status changes", async () => {
  const path = "orders/" + order._id + "/status";
  await request("PATCH", path, { status: "Packed" }, 403);
  admin = (
    await request("POST", "users/login", {
      email: "admin@example.test",
      password: "DemoOnly123",
    })
  ).cookie;
  assert.equal(
    (await request("GET", "orders", undefined, 200, admin)).value.length,
    0,
  );
  await request("PATCH", path, { status: "Delivered" }, 409, admin);
  for (const status of ["Packed", "Shipped", "Delivered"])
    await request("PATCH", path, { status }, 200, admin);
  assert.equal((await request("GET", "orders")).value[0].paid, true);
});
test("cancel unpaid COD once and restore stock", async () => {
  await request("PUT", "cart", { cart: order.items });
  const result = await request(
    "POST",
    "orders",
    { ...body, requestId: crypto.randomUUID() },
    201,
  );
  const path = "orders/" + result.value._id + "/status";
  await request("PATCH", path, { status: "Cancelled" }, 200, admin);
  await request("PATCH", path, { status: "Cancelled" }, 409, admin);
  assert.equal(
    (await request("GET", "products/" + product._id)).value.stock,
    product.stock - 2,
  );
});
test("admin product lifecycle", async () => {
  const values = { ...product, name: "Updated name" };
  await request("PUT", "products/" + product._id, values, 200, admin);
  assert.equal(
    (await request("GET", "products/" + product._id)).value.name,
    values.name,
  );
  await request("DELETE", "products/" + product._id, undefined, 200, admin);
  await request("GET", "products/" + product._id, undefined, 404);
});
test("payment verification rejects tampering and uncaptured payments", () => {
  const secret = crypto.randomBytes(32);
  const signature = crypto
    .createHmac("sha256", secret)
    .update("order_test|pay_test")
    .digest("hex");
  pay.verifySignature("order_test|pay_test", signature, secret);
  assert.throws(() => pay.verifySignature("other|pay_test", signature, secret));
  const sample = { gatewayId: "order_test", total: 120 };
  const captured = {
    order_id: "order_test",
    amount: 12000,
    currency: "INR",
    captured: true,
    status: "captured",
  };
  pay.checkPayment(sample, captured);
  for (const change of [
    { amount: 100 },
    { order_id: "other" },
    { currency: "USD" },
    { status: "authorized" },
    { captured: false },
  ]) {
    assert.throws(() => pay.checkPayment(sample, { ...captured, ...change }));
  }
});

test("newsletter validates emails and allows repeat signup", async () => {
  await request("POST", "newsletter", { email: "bad" }, 400);
  for (let i = 0; i < 2; i++) {
    await request("POST", "newsletter", { email: "reader@example.test" });
  }
});
