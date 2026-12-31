const router = require("express").Router();
const users = require("../controllers/userController");
const auth = require("../middleware/authMiddleware");
router.post("/register", users.registerUser);
router.post("/login", users.loginUser);
router.get("/me", auth, users.me);
router.post("/logout", (req, res) =>
  res.clearCookie("session").json({ success: true }),
);
module.exports = router;
