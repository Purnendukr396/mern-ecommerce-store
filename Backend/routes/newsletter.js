const router = require("express").Router();
const mongoose = require("mongoose");
const db = require("../config/db");
const { check, field } = require("../utils");

const Subscriber = mongoose.model("Subscriber", new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  createdAt: { type: Date, default: Date.now }
}));

router.post("/", async (req, res) => {
  const email = field(req.body?.email, "email", 254).toLowerCase();
  check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), "Enter a valid email");
  if (!await db.find(Subscriber, { email })) {
    try {
      await db.insert(Subscriber, { email });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  res.json({ success: true });
});

module.exports = router;
