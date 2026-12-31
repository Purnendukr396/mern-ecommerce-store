import { Link } from "react-router-dom";
import Collection from "./Collection";
import hero from "../assets/hero_img.png";
export default function Home() {
  return (
    <>
      <section className="hero">
        <img src={hero} alt="Model wearing the new black knit collection" />
        <div>
          <small>NEW COLLECTION</small>
          <h1>
            The Everyday
            <br />
            <em>Edit</em>
          </h1>
          <Link className="btn" to="/collection">
            Shop collection
          </Link>
        </div>
      </section>
      <Collection home />
    </>
  );
}
