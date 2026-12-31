import portrait from "../assets/hero_img.png";
import "./Login.css";
import { useContext, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CartContext } from "../context/useCart";
import { api, showError } from "../utils/api";

export default function Login({ register = false }) {
  const { loadAccount } = useContext(CartContext);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const checkout = params.has("checkout");
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.target));
    try {
      const result = await api.post(
        register ? "/users/register" : "/users/login",
        data,
      );
      await loadAccount(result.data);
      navigate(
        checkout
          ? "/cart"
          : result.data.role === "admin"
            ? "/admin"
            : "/orders",
      );
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="auth-page">
      <div className="auth-photo">
        <img src={portrait} alt="" />
      </div>
      <form className="auth-form" onSubmit={submit}>
        <h1>{register ? "Create account" : "Welcome back"}</h1>
        <p>
          {checkout ? "Continue to your bag to finish checkout." :
            register ? "Save your favourites in your bag and track orders." :
            "Sign in to access your bag and orders."}
        </p>

        {register && (
          <label>
            Full name
            <input name="name" autoComplete="name" required maxLength={70} placeholder="Your full name" />
          </label>
        )}
        <label>
          Email address
          <input type="email" name="email" autoComplete="email" required placeholder="you@example.com" />
        </label>
        <label htmlFor="password">Password</label>
        <div className="password-field">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete={register ? "new-password" : "current-password"}
            minLength={register ? 8 : 1}
            placeholder={register ? "At least 8 characters" : "Enter your password"}
            required
          />
          <button type="button" aria-controls="password" onClick={() => setVisible(!visible)}>
            {visible ? "Hide" : "Show"}
          </button>
        </div>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
        </button>
        <div className="auth-switch">
          {register ? "Already registered? " : "New to Forever? "}
          <Link
            className="underline"
            to={(register ? "/login" : "/register") + (checkout ? "?checkout=1" : "")}
          >
            {register ? "Sign in" : "Create an account"}
          </Link>
        </div>
      </form>
    </section>
  );
}
