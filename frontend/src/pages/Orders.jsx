import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, showError, money, photo } from "../utils/api";
import { pay } from "../utils/pay";

export default function Orders({ admin = false }) {
  const [orders, setOrders] = useState(null);
  const [busy, setBusy] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const load = useCallback(async () => {
    try {
      const result = await api.get("/orders?all=" + admin);
      setOrders(result.data);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }, [admin]);
  const startPayment = useCallback(
    (id) => {
      setBusy(true);
      pay(id, load);
    },
    [load],
  );
  useEffect(() => {
    load();
    if (location.state?.payId && !admin) {
      navigate("/orders", { replace: true, state: null });
      startPayment(location.state.payId);
    }
  }, [load, admin, navigate, location.state?.payId, startPayment]);
  async function change(id, status) {
    setBusy(true);
    try {
      await api.patch("/orders/" + id + "/status", { status });
      await load();
    } catch (error) {
      showError(error);
      setBusy(false);
    }
  }
  const steps = {
    Confirmed: "Packed",
    Packed: "Shipped",
    Shipped: "Delivered",
  };
  return (
    <>
      <div className="row">
        <h2>{admin ? "Customer orders" : "My orders"}</h2>
        <button className="underline" onClick={load}>
          Refresh
        </button>
      </div>
      {!orders ? (
        <p>Loading…</p>
      ) : !orders.length ? (
        <p>No orders yet.</p>
      ) : (
        orders.map((order) => (
          <section className="order stack" key={order._id}>
            <div className="row">
              <strong>
                #{order._id.slice(-8).toUpperCase()} ·{" "}
                {new Date(order.createdAt).toLocaleDateString("en-IN")}
              </strong>
              <b className="badge">{order.status}</b>
            </div>
            {order.items.map((item) => (
              <div className="row" key={item._id + item.size}>
                <img className="thumb" src={photo(item)} alt="" />
                <div className="grow">
                  {item.name}
                  <p>
                    Size {item.size} · Qty {item.quantity}
                  </p>
                </div>
                {money(item.price * item.quantity)}
              </div>
            ))}
            <hr />
            <div className="row">
              {order.method} · {order.paid ? "Paid" : "Unpaid"}
              <strong>Total {money(order.total)}</strong>
            </div>
            <details>
              <summary>Delivery address</summary>
              {Object.values(order.address).join(", ")}
            </details>
            {!admin && order.status === "Awaiting payment" && (
              <>
                <p>
                  Stock reserved for 30 minutes from checkout. Refresh to check
                  payment status before retrying.
                </p>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => startPayment(order._id)}
                >
                  Pay now
                </button>
              </>
            )}
            {admin && steps[order.status] && (
              <div className="row">
                <button
                  disabled={busy}
                  className="btn"
                  onClick={() => change(order._id, steps[order.status])}
                >
                  Mark {steps[order.status]}
                  {order.status === "Shipped" && !order.paid ? " & paid" : ""}
                </button>
                {order.status === "Confirmed" && !order.paid && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      confirm("Cancel this order?") &&
                      change(order._id, "Cancelled")
                    }
                  >
                    Cancel order
                  </button>
                )}
              </div>
            )}
          </section>
        ))
      )}
    </>
  );
}
