import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearCart } from "../store/slices/cartSlice";
import { useClearCartMutation, userApi } from "../store/api/userApi";
import { useUI } from "../hooks/useRedux";
import { getApiUrl } from "../config/appUrls";
import { trackPaymentVerification } from "../utils/analytics";

const PaymentProcessing = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showNotification } = useUI();
  const { isAuthenticated } = useSelector((s) => s.auth);
  const fallbackRoute = isAuthenticated ? "/orders" : "/products";
  const [message, setMessage] = useState("Processing your payment...");
  const [clearCartApi] = useClearCartMutation();

  const clearCartApiRef = useRef(clearCartApi);
  const showNotificationRef = useRef(showNotification);
  useEffect(() => { clearCartApiRef.current = clearCartApi; }, [clearCartApi]);
  useEffect(() => { showNotificationRef.current = showNotification; }, [showNotification]);

  useEffect(() => {
    if (!orderId) return;

    let cancelled = false;
    let attempts = 0;
    // The server only answers FAILED after checking Razorpay has no captured or
    // pending payment, but a capture can still be a moment behind — so FAILED
    // must repeat before we tell someone who may have paid that they did not.
    let failedStreak = 0;
    const MAX_ATTEMPTS = 30; // 60 seconds max (30 × 2s)
    trackPaymentVerification({ orderId, status: "started" });

    const checkStatus = async () => {
      if (cancelled) return;
      attempts++;

      try {
        const token = localStorage.getItem("authToken");

        const res = await fetch(
          `${getApiUrl()}/user/order/status/${orderId}`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              ...(token && { Authorization: `Bearer ${token}` }),
            },
          }
        );

        const data = await res.json();
        if (cancelled) return;

        const status = data?.data?.status;
        const isGuestOrder = data?.data?.isGuestOrder ?? false;

        setMessage("Verifying with bank...");

        if (status === "PAID") {
          cancelled = true;
          clearInterval(interval);
          trackPaymentVerification({ orderId, status: "verified", attempts });
          dispatch(clearCart());
          // Order history is cached — drop it so My Orders shows this order as paid
          dispatch(userApi.util.invalidateTags(["Orders"]));
          localStorage.removeItem("guestCart");
          localStorage.removeItem("guestId");

          if (!isGuestOrder) {
            try {
              await clearCartApiRef.current().unwrap();
            } catch (_) {
              console.warn("[PaymentProcessing] ⚠️ Backend cart clear failed (non-critical)");
            }
          }

          navigate(`/order-confirm/${orderId}`, { replace: true });
          return;
        }

        if (status === "CANCELLED") {
          cancelled = true;
          clearInterval(interval);
          trackPaymentVerification({ orderId, status: "cancelled", attempts });
          navigate("/payment-failed", { replace: true, state: { reason: "cancelled", orderId } });
          return;
        }

        failedStreak = status === "FAILED" ? failedStreak + 1 : 0;
        if (status === "FAILED" && failedStreak >= 3) {
          cancelled = true;
          clearInterval(interval);
          trackPaymentVerification({ orderId, status: "failed", attempts });
          showNotificationRef.current("Payment failed. Please try again or contact support.", "error");
          setTimeout(() => navigate("/payment-failed", { replace: true, state: { reason: "failed", orderId } }), 2000);
          return;
        }

        if (attempts >= MAX_ATTEMPTS) {
          cancelled = true;
          clearInterval(interval);
          trackPaymentVerification({ orderId, status: "timeout", attempts });
          setMessage("Payment is taking longer than expected. Check your orders page.");
          showNotificationRef.current("Payment verification timed out. Check your orders for status.", "error");
          setTimeout(() => navigate(fallbackRoute), 4000);
        }
      } catch (err) {
        console.error("[PaymentProcessing] 💥 Status check error:", err);
        if (attempts >= MAX_ATTEMPTS) {
          cancelled = true;
          clearInterval(interval);
          setTimeout(() => navigate(fallbackRoute), 4000);
        }
      }
    };

    // Assign interval BEFORE calling checkStatus so clearInterval(interval)
    // works correctly even if the first fetch resolves with PAID/FAILED.
    const interval = setInterval(checkStatus, 2000);
    checkStatus();

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [orderId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="bg-white shadow-xl rounded-2xl p-10 flex flex-col items-center w-full max-w-md">
        <div className="w-16 h-16 border-4 border-brand/30 border-t-ink rounded-full animate-spin"></div>
        <h2 className="mt-6 text-2xl font-semibold text-ink text-center">
          Processing Payment
        </h2>
        <p className="mt-3 text-brand text-center">{message}</p>
        <p className="mt-2 text-sm text-gray-500 text-center">
          Please do not refresh or close this page.
        </p>
      </div>
    </div>
  );
};

export default PaymentProcessing;
