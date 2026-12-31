import { useState, useEffect } from "react";
import { api, showError } from "../utils/api";
import { toast } from "react-toastify";
import { CartContext } from "./useCart";

function merge(cart, item) {
  const match = cart.find((p) => p._id === item._id && p.size === item.size);
  if (!match) return [...cart, item];
  return cart.map((p) =>
    p === match ? { ...p, quantity: p.quantity + item.quantity } : p,
  );
}
export default function CartProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [busy, setBusy] = useState(false);
  const [config, setConfig] = useState(null);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function loadAccount(account) {
    const guest = JSON.parse(localStorage.getItem("guestCart") || "[]");
    if (!account) {
      setCart(guest);
      return;
    }
    setUser(account);
    const response = await api.get("/cart");
    setCart(response.data);
    if (guest.length) {
      try {
        const merged = guest.reduce(merge, response.data);
        const result = await api.put("/cart", { cart: merged });
        setCart(result.data);
        localStorage.removeItem("guestCart");
      } catch {
        toast.error("Guest items unavailable. Your saved cart was kept.");
      }
    }
  }
  async function start() {
    try {
      const result = await api.get("/config");
      const me = await api.get("/users/me").catch((error) => {
        if (error.response?.status !== 401) throw error;
        return { data: null };
      });
      await loadAccount(me.data);
      setConfig(result.data);
    } catch (error) {
      showError(error);
      setConfig({ error: true });
    }
  }
  useEffect(() => {
    start();
  }, []);
  async function saveCart(items) {
    if (busy) return false;
    setBusy(true);
    try {
      if (user) {
        const result = await api.put("/cart", { cart: items });
        setCart(result.data);
      } else {
        localStorage.setItem("guestCart", JSON.stringify(items));
        setCart(items);
      }
      sessionStorage.removeItem("checkout");
      return true;
    } catch (error) {
      showError(error);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function addToCart(product, size) {
    if (!size) return toast.error("Choose a size first");
    const items = merge(cart, { ...product, size, quantity: 1 });
    const count = items
      .filter((p) => p._id === product._id)
      .reduce((n, p) => n + p.quantity, 0);
    if (count > product.stock) return toast.error("No more stock available");
    if (await saveCart(items)) toast.success("Added to your bag");
  }
  async function logout() {
    try {
      await api.post("/users/logout");
      sessionStorage.removeItem("checkout");
      location.assign("/");
    } catch (error) {
      showError(error);
    }
  }
  if (!config) return <p className="empty">Opening Forever…</p>;
  if (config.error)
    return (
      <div className="empty">
        Store unavailable. Check the backend and{" "}
        <button onClick={start}>retry</button>.
      </div>
    );
  return (
    <CartContext.Provider
      value={{
        user,
        config,
        busy,
        cart,
        setCart,
        total,
        saveCart,
        addToCart,
        loadAccount,
        logout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
