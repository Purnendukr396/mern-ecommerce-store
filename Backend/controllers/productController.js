const db = require("../config/db");
const Product = require("../models/product");
const { check, field, validId } = require("../utils");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

// Optional Redis REST cache. Checkout always reads fresh database prices.
async function cache(...args) {
  const { REDIS_URL, REDIS_TOKEN } = process.env;
  if (!REDIS_URL || !REDIS_TOKEN || db.demo) return;
  try {
    const response = await fetch(REDIS_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + REDIS_TOKEN },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(1000),
    });
    return (await response.json()).result;
  } catch {
    return null;
  }
}
exports.list = async (req, res) => {
  const search = String(req.query.q || "")
    .trim()
    .slice(0, 60);
  const category = String(req.query.category || "");
  const type = String(req.query.type || "");
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(req.query.limit) || 12));
  const sort = req.query.sort;
  const filter = { active: true };
  if (category) filter.category = category;
  if (type) filter.subCategory = type;
  if (search)
    filter.name = new RegExp(search.replace(/[^a-zA-Z0-9 ]/g, "."), "i");
  const order = sort === "low" ? 1 : sort === "high" ? -1 : 0;
  const skip = (page - 1) * limit;
  if (db.demo) {
    const rows = (await db.list(Product)).filter(
      (row) =>
        row.active &&
        (!category || row.category === category) &&
        (!type || row.subCategory === type) &&
        (!search || filter.name.test(row.name)),
    );
    if (order) rows.sort((a, b) => order * (a.price - b.price));
    res.json({ products: rows.slice(skip, skip + limit), total: rows.length });
    return;
  }
  const products = await Product.find(filter)
    .sort(order ? { price: order, _id: 1 } : { _id: 1 })
    .skip(skip)
    .limit(limit);
  res.json({ products, total: await Product.countDocuments(filter) });
};
exports.detail = async (req, res) => {
  const id = validId(req.params.id);
  const cached = await cache("GET", "forever:" + id);
  if (cached) return res.json(JSON.parse(cached));
  const product = await db.find(Product, { _id: id, active: true });
  check(product, "Product unavailable", 404);
  await cache("SET", "forever:" + id, JSON.stringify(product), "EX", 30);
  res.json(product);
};
exports.save = async (req, res) => {
  const b = req.body;
  const current =
    req.params.id &&
    (await db.find(Product, { _id: validId(req.params.id), active: true }));
  if (req.params.id) check(current, "Product unavailable", 404);
  const name = field(b.name, "name");
  const description = field(b.description, "description", 2000);
  check(["Men", "Women", "Kids"].includes(b.category), "Invalid category");
  check(
    ["Topwear", "Bottomwear", "Winterwear"].includes(b.subCategory),
    "Invalid type",
  );
  check(
    Number.isInteger(b.price) && b.price > 0 && b.price <= 1000000,
    "Invalid price",
  );
  check(
    Number.isInteger(b.stock) && b.stock >= 0 && b.stock <= 100000,
    "Invalid stock",
  );
  check(
    Array.isArray(b.sizes) && b.sizes.length > 0 && b.sizes.length < 20,
    "Choose sizes",
  );
  const sizes = [...new Set(b.sizes.map((s) => field(s, "size", 12)))];
  let image = current?.image;
  if (b.photo) {
    const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      b.photo,
    );
    check(match, "Upload a PNG, JPEG or WebP");
    const bytes = Buffer.from(match[2], "base64");
    const prefix = {
      png: "89504e470d0a1a0a",
      jpeg: "ffd8ff",
      webp: "52494646",
    };
    check(
      bytes.length <= 2000000 &&
        bytes.subarray(0, 8).toString("hex").startsWith(prefix[match[1]]),
      "Invalid image or larger than 2 MB",
    );
    const file = "user-" + crypto.randomUUID() + "." + match[1];
    await fs.writeFile(path.join(__dirname, "../uploads", file), bytes);
    image = [file];
  }
  check(image?.length, "Select an image");
  const values = {
    name,
    description,
    sizes,
    image,
    category: b.category,
    subCategory: b.subCategory,
    stock: b.stock,
    price: b.price,
    bestseller: b.bestseller === true,
  };
  if (!current) return res.status(201).json(await db.insert(Product, values));
  const updated = await db.update(Product, current._id, values);
  await cache("DEL", "forever:" + current._id);
  res.json(updated);
};
exports.remove = async (req, res) => {
  const id = validId(req.params.id);
  check(
    await db.find(Product, { _id: id, active: true }),
    "Already removed",
    404,
  );
  await db.update(Product, id, { active: false });
  await cache("DEL", "forever:" + id);
  res.json({ success: true });
};
