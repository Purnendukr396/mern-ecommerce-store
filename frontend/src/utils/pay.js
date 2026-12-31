import { api, showError } from "./api";
import { toast } from "react-toastify";

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () =>
      reject(new Error("Cannot load Razorpay. Retry from My orders."));
    document.head.appendChild(script);
  });
}
export async function pay(id, refresh) {
  try {
    await loadCheckout();
    const result = await api.post("/payment/create", { id });
    const checkout = new window.Razorpay({
      ...result.data,
      name: "Forever",
      description: "Test payment",
      handler: async function (response) {
        try {
          await api.post("/payment/verify", { ...response, id });
          toast.success("Payment received. Check order status.");
        } catch (error) {
          showError(error);
        }
        refresh();
      },
      modal: { ondismiss: refresh },
    });
    checkout.open();
  } catch (error) {
    showError(error);
    refresh();
  }
}
