const jwt = require("jsonwebtoken");
const db = require("../config/db");
const User = require("../models/User");
const { check } = require("../utils");

module.exports = async function verifyToken(req, res, next) {
  const token = req.headers.cookie?.match(/(?:^|; *)session=([^;]+)/)?.[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return res.status(401).json({ message: "Please sign in again" });
  }
  req.user = await db.find(User, { _id: payload.id });
  check(req.user, "Account unavailable", 401);
  next();
};
