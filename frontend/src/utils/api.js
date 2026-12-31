import axios from "axios";
import { toast } from "react-toastify";

export const api = axios.create({ baseURL: "/api", timeout: 20000 });
export const money = (value) => "₹" + Number(value).toLocaleString("en-IN");
export const photo = (item) => "/uploads/" + encodeURIComponent(item.image[0]);
export function showError(error) {
  toast.error(
    error.response?.data?.message || error.message || "Please try again",
  );
}
