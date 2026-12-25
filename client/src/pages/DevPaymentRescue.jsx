// Dev-only preview of the "payment dismissed" rescue sheet (route exists only in `vite dev`, never in a production build).
// /dev/payment-rescue            prepaid shopper (retry + COD advance + help)
// /dev/payment-rescue?cod=1      shopper who was already paying a COD advance
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import PaymentCancelFeedbackModal from "../component/PaymentCancelFeedbackModal";

export default function DevPaymentRescue() {
  const [params] = useSearchParams();
  const cod = params.get("cod") === "1";
  const failed = params.get("failed") === "1"; // preview the "payment failed" wording
  const [open, setOpen] = useState(true);
  const [log, setLog] = useState("");
  const note = (s) => () => setLog(s);
  const rescue = cod
    ? { total: 249, codAdvance: 0, codRemaining: 0, onRetry: note("-> would retry the COD advance payment") }
    : { total: 2149, codAdvance: 249, codRemaining: 1900, onRetry: note("-> would open the payment modal again"), onCod: note("-> would open the COD advance sheet") };
  return (
    <div className="min-h-screen bg-gray-100 p-6 text-sm text-gray-600">
      <p className="font-bold text-gray-800">Preview: shopper just closed the Razorpay window</p>
      <p className="mt-1">{log || "Tap an option in the sheet."}</p>
      {!open && <button className="mt-4 px-3 py-2 rounded bg-black text-white" onClick={() => { setOpen(true); setLog(""); }}>Show sheet again</button>}
      {open && <PaymentCancelFeedbackModal razorpayOrderId="order_PREVIEW" value={rescue.total} rescue={rescue} failedMessage={failed ? "Your bank declined the payment. Try another UPI app or card." : ""} onClose={() => setOpen(false)} />}
    </div>
  );
}
