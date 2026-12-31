import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, money, photo } from "../utils/api";

export default function Collection({ home = false }) {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const page = Number(params.get("page")) || 1;
  const category = params.get("category") || "";
  const query = params.toString();
  function change(key, value) {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  useEffect(() => {
    let active = true;
    setFailed(false);
    setData(null);
    const timer = setTimeout(() => {
      api
        .get("/products?" + query + "&limit=" + (home ? 8 : 12))
        .then((response) => {
          if (active) setData(response.data);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, home]);
  return (
    <section className="catalog">
      <div className="row title">
        <h2>{home ? "Latest arrivals" : "Collection"}</h2>
        <div className="tabs">
          {["", "Women", "Men", "Kids"].map((name) => (
            <button
              key={name}
              className={name === category ? "chosen" : ""}
              onClick={() => change("category", name)}
            >
              {name || "All"}
            </button>
          ))}
        </div>
        {home && (
          <Link className="underline" to={"/collection?" + query}>
            View all
          </Link>
        )}
      </div>
      {!home && (
        <div className="row filter">
          <input
            aria-label="Search products"
            autoFocus={params.has("search")}
            placeholder="Search products"
            value={params.get("q") || ""}
            onChange={(e) => change("q", e.target.value)}
          />
          <select
            aria-label="Type"
            value={params.get("type") || ""}
            onChange={(e) => change("type", e.target.value)}
          >
            <option value="">All styles</option>
            <option>Topwear</option>
            <option>Bottomwear</option>
            <option>Winterwear</option>
          </select>
          <select
            aria-label="Sort"
            value={params.get("sort") || ""}
            onChange={(e) => change("sort", e.target.value)}
          >
            <option value="">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
      )}
      {failed ? (
        <p>
          Could not load products.{" "}
          <button onClick={() => location.reload()}>Retry</button>
        </p>
      ) : !data ? (
        <p>Loading products…</p>
      ) : (
        <>
          {!data.total && (
            <p>
              No matches.{" "}
              <button onClick={() => setParams({})}>Clear filters</button>
            </p>
          )}
          <div className="grid">
            {data.products.map((p) => (
              <Link className="card" key={p._id} to={"/product/" + p._id}>
                <div>
                  <img src={photo(p)} alt={p.name} />
                  {!p.stock ? (
                    <span>Sold out</span>
                  ) : (
                    p.bestseller && <span>Bestseller</span>
                  )}
                </div>
                <p>{p.name}</p>
                <strong>{money(p.price)}</strong>
              </Link>
            ))}
          </div>
          {!home && data.total > 12 && (
            <div className="row center">
              <button
                disabled={page <= 1}
                onClick={() => change("page", page - 1)}
              >
                Previous
              </button>
              {page} / {Math.ceil(data.total / 12)}
              <button
                disabled={page * 12 >= data.total}
                onClick={() => change("page", page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
