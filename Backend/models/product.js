const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, index: true },
    description: String,
    price: { type: Number, required: true, min: 1 },
    image: [String],
    category: { type: String, index: true },
    subCategory: String,
    sizes: [String],
    stock: { type: Number, min: 0, default: 20 },
    bestseller: Boolean,
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Product", productSchema);
