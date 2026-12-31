const db = require("../config/db");
const Product = require("../models/product");
const User = require("../models/User");
const { check, validId } = require("../utils");

exports.get = (req, res) => res.json(req.user.cart || []);
exports.quote = async function quote(cart, session = null, reserve = false) {
  check(Array.isArray(cart) && cart.length <= 50, "Maximum 50 cart lines");
  const items = [];
  for (const line of cart) {
    const product = await db.find(
      Product,
      { _id: validId(line._id), active: true },
      session,
    );
    check(product, "Item no longer available. Remove it from your cart.", 409);
    check(product.sizes.includes(line.size), "Choose a valid size");
    const quantity = line.quantity;
    check(
      Number.isInteger(quantity) && quantity > 0 && quantity <= 99,
      "Invalid quantity",
    );
    check(
      !items.some((x) => x._id === line._id && x.size === line.size),
      "Duplicate cart entry",
    );
    check(
      !reserve || product.stock >= quantity,
      "Insufficient stock for " + product.name,
      409,
    );
    if (reserve)
      await db.update(
        Product,
        product._id,
        { stock: product.stock - quantity },
        session,
      );
    items.push({
      _id: line._id,
      name: product.name,
      image: product.image,
      size: line.size,
      quantity,
      price: product.price,
    });
  }
  return items;
};
exports.save = async (req, res) => {
  const cart = await exports.quote(req.body.cart);
  await db.update(User, req.user._id, { cart });
  res.json(cart);
};
