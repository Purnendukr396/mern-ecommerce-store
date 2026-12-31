import { useState } from "react";
import { Link } from "react-router-dom";
import { api, showError } from "../utils/api";
import logo from "../assets/logo.png";
import exchange from "../assets/exchange_icon.png";
import quality from "../assets/quality_icon.png";
import support from "../assets/support_img.png";
import "./Footer.css";

function Footer({ demo }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function subscribe(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    try {
      await api.post("/newsletter", { email: form.elements.email.value });
      form.reset();
      setMessage(demo ? "Demo signup complete. No email will be sent." : "Thanks for joining our mailing list.");
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <footer className="forever-footer">
      <section className="policies wrap">
        <div>
          <img src={exchange} alt="" />
          <h3>Easy exchanges</h3>
          <p>Contact us to request a different size.</p>
        </div>
        <div>
          <img src={quality} alt="" />
          <h3>7-day returns</h3>
          <p>Request a return within 7 days of delivery.</p>
        </div>
        <div>
          <img src={support} alt="" />
          <h3>Customer support</h3>
          <Link to="/contact">Get help with your order</Link>
        </div>
      </section>
      <section className="newsletter">
        <h2>Stay in the loop</h2>
        <p>Sign up for new arrivals and offers from Forever.</p>
        <form onSubmit={subscribe}>
          <input required type="email" name="email" maxLength={254}
            aria-label="Newsletter email" placeholder={demo ? "Use a sample email" : "Enter your email"}
            onChange={() => setMessage("")} />
          <button className="btn" disabled={busy}>{busy ? "Saving…" : "Subscribe"}</button>
        </form>
        {message && <p role="status">{message}</p>}
      </section>
      <div className="footer-columns wrap">
        <div>
          <Link to="/"><img className="logo" src={logo} alt="Forever home" /></Link>
          <p>Everyday clothing for women, men and kids, with free delivery across India.</p>
        </div>
        <div>
          <h4>Company</h4>
          <Link to="/">Home</Link>
          <Link to="/about">About us</Link>
          <Link to="/collection">Collection</Link>
          <Link to="/orders">My orders</Link>
        </div>
        <div>
          <h4>Get in touch</h4>
          <Link to="/contact">Contact us</Link>
          <a href="tel:+12124567890">+1-212-456-7890</a>
          <a href="mailto:contact@foreveryou.com">contact@foreveryou.com</a>
          <details><summary>Delivery</summary>Shipping is free across India. Check My orders for your order status.</details>
          <details><summary>Privacy</summary>We use your account and delivery details to process orders. Newsletter signup records your email separately.</details>
        </div>
      </div>
      <p className="copyright wrap">© {new Date().getFullYear()} Forever. All rights reserved.</p>
    </footer>
  );
}
export default Footer;
