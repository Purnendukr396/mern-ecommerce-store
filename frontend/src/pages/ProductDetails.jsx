import { useContext, useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { api, money, photo } from "../utils/api";
import { CartContext } from "../context/useCart";

export default function ProductDetails() {
  const { id } = useParams();
  const { addToCart, busy } = useContext(CartContext);
  const [product, setProduct] = useState(null);
  const [size, setSize] = useState("");
  const [image, setImage] = useState("");
  useEffect(() => {
    api
      .get("/products/" + id)
      .then((res) => {
        setProduct(res.data);
        setImage(photo(res.data));
      })
      .catch(() => setProduct(false));
  }, [id]);
  if (product === false)
    return (
      <p>
        Product unavailable. <Link to="/collection">Browse collection</Link>
      </p>
    );
  if (!product) return <p>Loading…</p>;
  return (
    <div className="split detail">
      <div>
        <img className="large" src={image} alt={product.name} />
        {product.image.length > 1 &&
          product.image.map((file) => (
            <button key={file} onClick={() => setImage("/uploads/" + file)}>
              <img
                className="thumb"
                src={"/uploads/" + file}
                alt="Alternate view"
              />
            </button>
          ))}
      </div>
      <div>
        <small>
          {product.category} / {product.subCategory}
        </small>
        <h2>{product.name}</h2>
        <h3>{money(product.price)}</h3>
        <p>{product.description}</p>
        <h4>Select size</h4>
        <div className="tabs">
          {product.sizes.map((s) => (
            <button
              className={s === size ? "chosen" : ""}
              key={s}
              onClick={() => setSize(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          className="btn wide"
          disabled={busy || !product.stock}
          onClick={() => addToCart(product, size)}
        >
          {product.stock ? "Add to bag" : "Sold out"}
        </button>
        <Link className="underline" to="/cart">
          View bag
        </Link>
        <hr />
        <p>Free shipping across India · Cash on delivery available</p>
      </div>
    </div>
  );
}
