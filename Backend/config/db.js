// Normal mode uses MongoDB. Demo mode stores only temporary records.
const mongoose = require("mongoose");
const Product = require("../models/product");
const User = require("../models/User");
const Order = require("../models/Order");
const demo = process.argv.includes("--demo") || process.env.NODE_ENV === "test";
let data = { Product: [], User: [], Order: [], Subscriber: [] };

async function connect() {
  if (!demo) {
    await mongoose.connect(process.env.MONGO_URI);
    await Promise.all([Product.init(), User.init(), Order.init()]);
    return;
  }
  const products = require("../data/products");
  for (const item of products) await insert(Product, item);
}

async function list(Model, filter = {}, session = null) {
  if (!demo) return Model.find(filter).session(session).lean();
  const rows = data[Model.modelName].filter((row) =>
    Object.keys(filter).every(
      (key) => String(row[key]) === String(filter[key]),
    ),
  );
  return structuredClone(rows);
}

async function find(Model, filter, session = null) {
  if (!demo) return Model.findOne(filter).session(session).lean();
  return (await list(Model, filter))[0];
}

async function insert(Model, values, session = null) {
  const record = new Model(values);
  if (!demo) return (await record.save({ session })).toObject();
  await record.validate();
  const row = JSON.parse(JSON.stringify(record));
  row.createdAt = new Date();
  data[Model.modelName].push(row);
  return structuredClone(row);
}

async function update(Model, id, changes, session = null) {
  if (!demo)
    return Model.findByIdAndUpdate(
      id,
      { $set: changes },
      { new: true, runValidators: true, session },
    ).lean();
  const row = data[Model.modelName].find((item) => item._id === String(id));
  Object.assign(row, changes);
  return structuredClone(row);
}

let queue = Promise.resolve();
async function transaction(work) {
  if (!demo) return mongoose.connection.transaction(work);
  // Serialize checkouts and roll back changes if a demo order fails.
  const run = queue.then(async () => {
    const before = structuredClone(data);
    try {
      return await work(null);
    } catch (error) {
      data = before;
      throw error;
    }
  });
  queue = run.catch(() => {});
  return run;
}
module.exports = { demo, connect, list, find, insert, update, transaction };
