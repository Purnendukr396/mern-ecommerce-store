require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("node:path");
const crypto = require("node:crypto");
const db = require("./config/db");
const auth = require("./middleware/authMiddleware");
const admin = require("./middleware/adminMiddleware");
const orders = require("./controllers/orders");
const payment = require("./controllers/payment");
const cart = require("./controllers/cart");
const app = express();
const origin = process.env.CLIENT_URL || "http://localhost:5173";
const allowed = [origin];
if (process.env.NODE_ENV !== "production")
  allowed.push(
    "http://127.0.0.1:" + (process.env.PORT || 5000),
    "http://localhost:" + (process.env.PORT || 5000),
  );
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  next();
});
app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  payment.webhook,
);
app.use(cors({ origin: allowed, credentials: true }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.method !== "GET" &&
    req.get("origin") &&
    !allowed.includes(req.get("origin"))
  )
    return res.status(403).json({ message: "Unexpected request origin" });
  next();
});
const attempts = new Map();
setInterval(() => attempts.clear(), 60000).unref();
app.use(["/api/users/login", "/api/users/register"], (req, res, next) => {
  const count = (attempts.get(req.ip) || 0) + 1;
  attempts.set(req.ip, count);
  if (count > 20)
    return res.status(429).json({ message: "Please wait a minute" });
  next();
});
app.use(express.json({ limit: "3mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.get("/api/config", (req, res) =>
  res.json({ demo: db.demo, online: !!payment.enabled() }),
);
app.use("/api/newsletter", require("./routes/newsletter"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.get("/api/cart", auth, cart.get);
app.put("/api/cart", auth, cart.save);
app.get("/api/orders", auth, orders.list);
app.post("/api/orders", auth, orders.create);
app.patch("/api/orders/:id/status", auth, admin, orders.change);
app.post("/api/payment/create", auth, payment.create);
app.post("/api/payment/verify", auth, payment.verify);
app.use("/api", (req, res) =>
  res.status(404).json({ message: "Endpoint not found" }),
);
const dist = path.resolve(__dirname, "../frontend/dist");
app.use(express.static(dist));
app.get("/{*path}", (req, res) => res.sendFile(path.join(dist, "index.html")));
app.use((error, req, res, next) => {
  if (error.code === 11000)
    return res
      .status(409)
      .json({ message: "Already exists. Refresh and check your account." });
  const status = error.status || 500;
  res
    .status(status)
    .json({
      message: error.public
        ? error.message
        : status === 500
          ? "Server error. Check database and configuration."
          : "Invalid request",
    });
});

async function start() {
  if (db.demo) {
    if (process.env.NODE_ENV === "production")
      throw Error("Demo is local only");
    process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
    throw Error("Set a random JWT_SECRET of at least 32 characters");
  await db.connect();
  if (db.demo) {
    const bcrypt = require("bcryptjs");
    await db.insert(require("./models/User"), {
      name: "Demo Admin",
      email: "admin@example.test",
      password: await bcrypt.hash("DemoOnly123", 10),
      role: "admin",
    });
  }
  setInterval(
    () =>
      orders.expire().catch(() => console.error("Reservation cleanup failed")),
    60000,
  ).unref();
  const port = Number(process.env.PORT) || 5000;
  return app.listen(port, db.demo ? "127.0.0.1" : "0.0.0.0", () =>
    console.log("Store listening on port " + port),
  );
}
if (require.main === module)
  start().catch((error) => {
    console.error("Startup failed:", error.name);
    process.exit(1);
  });
module.exports = { app, start };
