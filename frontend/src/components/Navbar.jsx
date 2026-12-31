import { useContext, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { CartContext } from "../context/useCart";
import logo from "../assets/logo.png";

export default function Navbar() {
  const { cart, user, logout } = useContext(CartContext);
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="announcement">Complimentary shipping across India</div>
      <header className="wrap">
        <button
          className="menu"
          aria-label="Menu"
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
        <Link to="/">
          <img className="logo" src={logo} alt="Forever" />
        </Link>
        <nav className={open ? "open" : ""} onClick={() => setOpen(false)}>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/collection">Collection</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="tools">
          <Link to="/collection?search=1" aria-label="Search">
            <svg viewBox="0 0 24 24">
              <circle cx="10" cy="10" r="7" />
              <path d="m15 15 6 6" />
            </svg>
          </Link>
          <Link
            to={user ? "/orders" : "/login"}
            aria-label={user ? "My orders" : "Sign in"}
          >
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="7" r="4" />
              <path d="M4 21a8 8 0 0 1 16 0" />
            </svg>
          </Link>
          <Link to="/cart" aria-label="Shopping bag">
            <svg viewBox="0 0 24 24">
              <path d="M4 7h16l1 15H3zM8 9V6a4 4 0 0 1 8 0v3" />
            </svg>
            <b>{cart.reduce((n, p) => n + p.quantity, 0)}</b>
          </Link>
          {user && (
            <button className="out" onClick={logout}>
              Sign out
            </button>
          )}
        </div>
      </header>
    </>
  );
}
