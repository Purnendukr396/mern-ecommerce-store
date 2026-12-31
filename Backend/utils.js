function check(condition, message, status = 400) {
  if (!condition)
    throw Object.assign(new Error(message), { status, public: true });
}
function field(value, name, max = 120) {
  check(
    typeof value === "string" && value.trim() && value.length <= max,
    "Invalid " + name,
  );
  return value.trim();
}
function validId(id) {
  check(typeof id === "string" && /^[a-f0-9]{24}$/.test(id), "Invalid ID");
  return id;
}
module.exports = { check, field, validId };
