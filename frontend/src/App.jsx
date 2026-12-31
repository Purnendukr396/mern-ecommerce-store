import Footer from "./components/Footer";
import { useContext, useEffect } from "react";
import { Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import Navbar from "./components/Navbar";
import { CartContext } from "./context/useCart";
import CartProvider from "./context/CartContext";
import Home from "./pages/Home";
import Collection from "./pages/Collection";
import Login from "./pages/Login";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import PlaceOrder from "./pages/PlaceOrder";
import AddProduct from "./pages/AddProduct";
import about from "./assets/about_img.png";
import contact from "./assets/contact_img.png";

function Store() {
  const { user, config } = useContext(CartContext);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <Navbar />
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/collection" element={<Collection />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Login register />} />
          <Route
            path="/place-order"
            element={
              user ? <PlaceOrder /> : <Navigate to="/login?checkout=1" />
            }
          />
          <Route
            path="/orders"
            element={user ? <Orders /> : <Navigate to="/login" />}
          />
          <Route path="/admin/login" element={<Navigate to="/login" />} />
          <Route
            path="/admin"
            element={
              user?.role === "admin" ? <AddProduct /> : <Navigate to="/login" />
            }
          />
          <Route
            path="/about"
            element={
              <div className="split detail">
                <img src={about} alt="Folded denim and everyday clothing" />
                <div>
                  <h2>About Forever</h2>
                  <p>
                    Everyday pieces for women, men and kids. Explore cotton
                    basics, relaxed trousers and warm layers from our
                    collection.
                  </p>
                  <Link className="btn" to="/collection">
                    Shop collection
                  </Link>
                </div>
              </div>
            }
          />
          <Route
            path="/contact"
            element={
              <div className="split detail">
                <img src={contact} alt="Store desk" />
                <div>
                  <h2>Contact us</h2>
                  <p>For order enquiries, include your order number.</p>
                  <a className="underline" href="mailto:contact@foreveryou.com">
                    contact@foreveryou.com
                  </a>
                </div>
              </div>
            }
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Footer demo={config.demo} />
    </>
  );
}
export default function App() {
  return (
    <>
      <ToastContainer autoClose={2400} position="bottom-right" />
      <CartProvider>
        <Store />
      </CartProvider>
    </>
  );
}
