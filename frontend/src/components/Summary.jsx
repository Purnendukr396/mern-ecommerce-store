import { useContext } from "react";
import { CartContext } from "../context/useCart";
import { money, photo } from "../utils/api";

export default function Summary({ children, showItems }) {
  const { total, cart } = useContext(CartContext);
  return (
    <aside className="stack">
      <h3>Order summary</h3>
      {showItems &&
        cart.map((item) => (
          <div className="row" key={item._id + item.size}>
            <img className="thumb" src={photo(item)} alt="" />
            <div>
              {item.name}
              <p>
                {item.size} × {item.quantity}
              </p>
            </div>
            <strong>{money(item.quantity * item.price)}</strong>
          </div>
        ))}
      <div className="row">
        Subtotal <span>{money(total)}</span>
      </div>
      <div className="row">
        Delivery <span>Free</span>
      </div>
      <hr />
      <div className="row">
        <b>Total</b>
        <b>{money(total)}</b>
      </div>
      {children}
    </aside>
  );
}
