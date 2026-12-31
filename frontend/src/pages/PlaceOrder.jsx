import { useContext, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { CartContext } from "../context/useCart";
import { api, showError } from "../utils/api";
import Summary from "../components/Summary";
import { toast } from "react-toastify";

export default function PlaceOrder() {
  const { cart, user, total, setCart, config, saveCart } =
    useContext(CartContext);
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState("COD");
  const navigate = useNavigate();
  if (!cart.length) return <Navigate to="/orders" replace />;
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const address = Object.fromEntries(new FormData(e.target));
    try {
      const requestId =
        sessionStorage.getItem("checkout") || crypto.randomUUID();
      sessionStorage.setItem("checkout", requestId);
      const result = await api.post("/orders", {
        method,
        address,
        total,
        requestId,
      });
      sessionStorage.removeItem("checkout");
      setCart([]);
      const order = result.data;
      navigate("/orders", {
        replace: true,
        state: {
          payId: order.status === "Awaiting payment" ? order._id : null,
        },
      });
      toast.success(
        order.method === "COD"
          ? "Order confirmed"
          : "Order saved. Complete your payment.",
      );
    } catch (error) {
      showError(error);
      if (error.response?.data?.message?.includes("Price changed")) {
        await saveCart(cart);
        navigate("/cart");
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <h2>Checkout</h2>
      <div className="split">
        <div className="stack">
          <h3>Delivery details</h3>
          <label>
            Full name
            <input name="name" defaultValue={user.name} required />
          </label>
          <label>
            Phone
            <input
              name="phone"
              pattern="[0-9]{10}"
              placeholder="10-digit mobile number"
              required
            />
          </label>
          <label>
            Address
            <input
              name="street"
              placeholder="House, street and locality"
              required
            />
          </label>
          <div className="row">
            <label>
              City
              <input name="city" required />
            </label>
            <label>
              State
              <input name="state" required />
            </label>
          </div>
          <label>
            PIN code
            <input name="pin" pattern="[1-9][0-9]{5}" required />
          </label>
          <h3>Payment</h3>
          <label className="option">
            <input
              type="radio"
              checked={method === "COD"}
              onChange={() => setMethod("COD")}
            />{" "}
            Cash on delivery
          </label>
          <label className="option">
            <input
              type="radio"
              disabled={!config.online}
              checked={method === "Razorpay"}
              onChange={() => setMethod("Razorpay")}
            />{" "}
            Razorpay · Test mode {config.online ? "" : "(not configured)"}
          </label>
        </div>
        <Summary showItems>
          <button className="btn" disabled={busy}>
            {busy
              ? "Saving…"
              : method === "COD"
                ? "Place order"
                : "Continue to payment"}
          </button>
        </Summary>
      </div>
    </form>
  );
}
