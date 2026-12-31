import { useContext } from "react";
import { Link } from "react-router-dom";
import { CartContext } from "../context/useCart";
import { money, photo } from "../utils/api";
import Summary from "../components/Summary";

export default function Cart() {
  const { cart, user, busy, saveCart } = useContext(CartContext);
  function update(item, quantity) {
    const changed = cart.map((p) => (p === item ? { ...p, quantity } : p));
    saveCart(changed.filter((p) => p.quantity > 0));
  }
  if (!cart.length)
    return (
      <div className="empty">
        <h2>Your bag is empty</h2>
        <Link className="btn" to="/collection">
          Shop collection
        </Link>
      </div>
    );
  return (
    <>
      <h2>Shopping bag</h2>
      <div className="split">
        <div>
          {cart.map((item) => (
            <div className="bag row" key={item._id + item.size}>
              <img src={photo(item)} alt="" />
              <div className="grow">
                <Link to={"/product/" + item._id}>{item.name}</Link>
                <p>
                  Size {item.size} · {money(item.price)}
                </p>
                <div className="qty">
                  <button
                    disabled={busy || item.quantity === 1}
                    onClick={() => update(item, item.quantity - 1)}
                  >
                    −
                  </button>
                  {item.quantity}
                  <button
                    disabled={busy || item.quantity >= 99}
                    onClick={() => update(item, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
              <div>
                <b>{money(item.quantity * item.price)}</b>
                <p>
                  <button
                    className="underline"
                    disabled={busy}
                    onClick={() => update(item, 0)}
                  >
                    Remove
                  </button>
                </p>
              </div>
            </div>
          ))}
        </div>
        <Summary>
          {busy ? (
            "Updating…"
          ) : (
            <Link
              className="btn"
              to={user ? "/place-order" : "/login?checkout=1"}
            >
              {user ? "Checkout" : "Sign in to checkout"}
            </Link>
          )}
        </Summary>
      </div>
    </>
  );
}
