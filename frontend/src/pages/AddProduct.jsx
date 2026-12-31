import { useCallback, useEffect, useState } from "react";
import { api, money, photo, showError } from "../utils/api";
import { toast } from "react-toastify";
import Orders from "./Orders";

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Cannot read image"));
    reader.readAsDataURL(file);
  });
}

export default function AddProduct() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ products: [], total: 0 });
  const [tab, setTab] = useState("Products");
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const result = await api.get("/products?page=" + page);
      setData(result.data);
    } catch (error) {
      showError(error);
    }
  }, [page]);
  useEffect(() => {
    load();
  }, [load]);
  async function remove(product) {
    if (!confirm("Remove " + product.name + "?")) return;
    try {
      await api.delete("/products/" + product._id);
      if (page > 1 && data.products.length === 1) setPage(page - 1);
      else load();
    } catch (error) {
      showError(error);
    }
  }
  async function save(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    try {
      if (form.file.size > 2000000)
        throw new Error("Maximum image size is 2 MB");
      const product = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        sizes: form.sizes.split(",").map((s) => s.trim()),
        bestseller: !!form.bestseller,
      };
      if (form.file.size) product.photo = await readImage(form.file);
      delete product.file;
      if (edit) await api.put("/products/" + edit._id, product);
      else await api.post("/products/add", product);
      toast.success("Product saved");
      setTab("Products");
      setEdit(null);
      load();
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>Store admin</h2>
      <div className="tabs">
        {["Products", "Add product", "Orders"].map((name) => (
          <button
            key={name}
            className={tab === name ? "chosen" : ""}
            onClick={() => {
              setEdit(null);
              setTab(name);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === "Orders" ? (
        <Orders admin />
      ) : tab === "Products" ? (
        <>
          {data.products.map((p) => (
            <div className="row bag" key={p._id}>
              <img src={photo(p)} alt="" />
              <div className="grow">
                {p.name}
                <p>
                  {money(p.price)} · {p.stock} available
                </p>
              </div>
              <button
                onClick={() => {
                  setEdit(p);
                  setTab("Add product");
                  window.scrollTo(0, 0);
                }}
              >
                Edit
              </button>
              <button onClick={() => remove(p)}>Remove</button>
            </div>
          ))}
          <div className="row center">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            {page}
            <button
              disabled={page * 12 >= data.total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <form key={edit?._id || "new"} className="stack editor" onSubmit={save}>
          <h3>{edit ? "Edit product" : "New product"}</h3>
          <label>
            Name
            <input name="name" required defaultValue={edit?.name} />
          </label>
          <label>
            Description
            <textarea
              name="description"
              required
              defaultValue={edit?.description}
            />
          </label>
          <div className="row">
            <label>
              Price (₹)
              <input
                required
                name="price"
                type="number"
                min="1"
                defaultValue={edit?.price}
              />
            </label>
            <label>
              Stock across sizes
              <input
                required
                name="stock"
                type="number"
                min="0"
                defaultValue={edit?.stock ?? 20}
              />
            </label>
          </div>
          <div className="row">
            <label>
              Category
              <select name="category" defaultValue={edit?.category}>
                <option>Women</option>
                <option>Men</option>
                <option>Kids</option>
              </select>
            </label>
            <label>
              Style
              <select name="subCategory" defaultValue={edit?.subCategory}>
                <option>Topwear</option>
                <option>Bottomwear</option>
                <option>Winterwear</option>
              </select>
            </label>
          </div>
          <label>
            Sizes, separated by commas
            <input
              name="sizes"
              defaultValue={edit?.sizes.join(", ") || "S, M, L"}
              required
            />
          </label>
          <label>
            Photo · max 2 MB
            <input
              name="file"
              required={!edit}
              type="file"
              accept="image/png,image/jpeg,image/webp"
            />
          </label>
          <label>
            <input
              type="checkbox"
              name="bestseller"
              defaultChecked={edit?.bestseller}
            />{" "}
            Bestseller
          </label>
          <button className="btn" disabled={busy}>
            Save product
          </button>
        </form>
      )}
    </>
  );
}
