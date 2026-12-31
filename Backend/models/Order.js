const mongoose = require("mongoose");
const schema = new mongoose.Schema(
  {
    user: { type: String, index: true },
    requestId: String,
    items: Array,
    address: Object,
    total: Number,
    method: String,
    status: String,
    paid: Boolean,
    gatewayId: String,
    paymentId: String,
  },
  { timestamps: true },
);

schema.index({ user: 1, requestId: 1 }, { unique: true });
schema.index({ gatewayId: 1 }, { unique: true, sparse: true });
schema.index({ paymentId: 1 }, { unique: true, sparse: true });
module.exports = mongoose.model("Order", schema);
