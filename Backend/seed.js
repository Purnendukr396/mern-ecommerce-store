require("dotenv").config();
const db = require("./config/db");
const Product = require("./models/product");
const User = require("./models/User");
async function seed() {
  await db.connect();
  if (process.argv.includes("--admin")) {
    if (!process.env.ADMIN_EMAIL) throw Error("Set ADMIN_EMAIL first");
    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const result = await User.updateOne({ email }, { $set: { role: "admin" } });
    if (!result.matchedCount) throw Error("Register the account first");
    console.log("Admin role assigned");
    return;
  }
  if (!(await Product.exists({})))
    await Product.insertMany(require("./data/products"));
  // Upgrade old documents without deleting the existing catalog.
  await Product.updateMany(
    { stock: { $exists: false } },
    { $set: { stock: 20 } },
  );
  await Product.updateMany(
    { active: { $exists: false } },
    { $set: { active: true } },
  );
  console.log("Catalog ready");
}
seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
