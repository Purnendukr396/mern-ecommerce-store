const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const User = require("../models/User");
const { check, field } = require("../utils");

function profile(user) {
  return { name: user.name, email: user.email, role: user.role, _id: user._id };
}
function signIn(res, user) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res.cookie("session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 86400000,
  });
  res.json(profile(user));
}
exports.registerUser = async (req, res) => {
  const name = field(req.body.name, "name", 70);
  const email = field(req.body.email, "email").toLowerCase();
  const password = req.body.password;
  check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), "Enter a valid email");
  check(
    typeof password === "string" &&
      password.length >= 8 &&
      Buffer.byteLength(password) <= 72,
    "Password must be 8–72 bytes with at least 8 characters",
  );
  check(!(await db.find(User, { email })), "Email already registered", 409);
  const user = await db.insert(User, {
    name,
    email,
    password: await bcrypt.hash(password, 10),
  });
  signIn(res, user);
};
exports.loginUser = async (req, res) => {
  const email = field(req.body.email, "email").toLowerCase();
  const user = await db.find(User, { email });
  check(
    user &&
      typeof req.body.password === "string" &&
      (await bcrypt.compare(req.body.password, user.password)),
    "Invalid email or password",
    401,
  );
  signIn(res, user);
};
exports.me = (req, res) => res.json(profile(req.user));
