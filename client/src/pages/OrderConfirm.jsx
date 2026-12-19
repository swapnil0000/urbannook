import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useUI } from "../hooks/useRedux";
import { getApiUrl } from "../config/appUrls";
import { setShowLoginModal, setLoginCallback, setLoginPrefillEmail } from "../store/slices/uiSlice";
import GoogleLoginButton from "../component/layout/auth/GoogleLoginButton";
import { OrderDetailsView, PayOnlineOffer } from "../component/orders/OrderPage";
import { DeliveryLine, SourceSurvey, MoreProducts } from "../component/orders/GuestConfirmExtras";

// What the server's order status means for this page.
const PAID_STATUSES = ["PAID", "CONFIRMED", "SHIPPED", "DELIVERED"];
const PENDING_STATUSES = ["CREATED", "PROCESSING"];

const OrderConfirm = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showNotification } = useUI();

  const [loading, setLoading] = useState(true);
  const [orderData, setOrderData] = useState(null);

  useEffect(() => {
    if (!orderId) return;

    const fetchOrder = async () => {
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
        const status = data?.data?.status;

        // "Order Confirmed" is only ever for a paid order. This page is reachable
        // by URL, back button and bookmark, so it must check — not assume — what
        // the payment ended up as.
        if (!data?.data || !status) {
          navigate("/payment-failed", { replace: true, state: { reason: "notfound", orderId } });
          return;
        }
        if (PENDING_STATUSES.includes(status)) {
          // Not paid (yet): the processing page waits for the bank and sends the
          // customer back here only once the status is PAID.
          navigate(`/payment-processing/${orderId}`, { replace: true });
          return;
        }
        if (!PAID_STATUSES.includes(status)) {
          navigate("/payment-failed", { replace: true, state: { reason: status === "CANCELLED" ? "cancelled" : "failed", orderId } });
          return;
        }

        setOrderData(data.data);
        if (data.data.isGuestOrder) {
          dispatch(setLoginCallback("navigate:/orders"));
        }
      } catch {
        showNotification("Could not load order details.", "error");
        navigate("/payment-failed", { replace: true, state: { reason: "notfound", orderId } });
        return;
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="bg-white shadow-xl rounded-2xl p-10 flex flex-col items-center w-full max-w-md">
          <div className="w-16 h-16 border-4 border-brand/30 border-t-ink rounded-full animate-spin"></div>
          <p className="mt-6 text-brand text-center">Loading your order...</p>
        </div>
      </div>
    );
  }

  const isGuestOrder = orderData?.isGuestOrder ?? false;
  const guestEmail = orderData?.guestEmail ?? null;
  const isNewGuestAccount = orderData?.isNewGuestAccount ?? true;
  // COD balance on offer online (COD fee waived) — guests cannot open the order page, so it goes here.
  const payOnlineOffer = orderData?.payOnlineOffer ?? null;

  // Signed-in customer: the full order page (payment, tracking, items, pricing). Its data comes from one
  // owner-checked read, and it only ever shows what the order's recorded state supports.
  if (!isGuestOrder) {
    return <OrderDetailsView orderId={orderId} mode="confirmation" />;
  }

  // Guest user flow. Phone: one column, most valuable first (money offer, track the order, more products, one-tap survey).
  // Desktop: a slim confirmation bar on top, then two columns, so the page uses its width instead of one long strip.
  const openLogin = () => {
    if (guestEmail) dispatch(setLoginPrefillEmail(guestEmail));
    dispatch(setLoginCallback("navigate:/orders"));
    dispatch(setShowLoginModal(true));
  };

  return (
    <div className="min-h-screen bg-surface px-4 py-5 lg:py-10">
      <div className="mx-auto w-full max-w-md lg:max-w-5xl space-y-4">
        {/* confirmation bar: small on purpose, the useful things are below it */}
        <div className="bg-ink rounded-2xl px-5 py-4 flex items-center gap-4 text-left">
          <div className="w-11 h-11 shrink-0 rounded-full bg-white/15 flex items-center justify-center">
            <i className="fa-solid fa-circle-check text-xl text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-semibold text-white leading-tight">Order Confirmed!</h1>
            <p className="text-brand text-[13px] leading-snug">Thank you for shopping with Urban Nook.</p>
          </div>
          <div className="hidden sm:block text-right text-white/90 text-[13px] leading-snug"><DeliveryLine tone="dark" /></div>
        </div>
        <div className="sm:hidden bg-white rounded-xl px-4 py-2.5"><DeliveryLine /></div>

        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          {/* left: what to do about THIS order */}
          <div className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
            {payOnlineOffer && <PayOnlineOffer offer={payOnlineOffer} />}
            {isNewGuestAccount ? (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-left flex gap-3">
                <i className="fa-solid fa-envelope text-amber-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">Check your inbox</p>
                  <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                    Your receipt and a temporary password are on the way to{" "}
                    {guestEmail ? <span className="font-semibold text-amber-900">{guestEmail}</span> : "your email"}. Check spam if you don&apos;t see it.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-700 text-left">
                <span className="font-semibold">Track your order</span>
                {guestEmail && <span className="text-gray-500"> · {guestEmail}</span>}
              </p>
            )}

            <div className="space-y-2.5">
              <GoogleLoginButton useOneTap={false} size="large" text="continue_with" shape="rectangular" />
              <button onClick={openLogin} className="w-full py-3 bg-ink text-white rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-ink/90 transition-all">
                <i className="fa-solid fa-arrow-right-to-bracket mr-2 opacity-70" />
                {isNewGuestAccount ? "Login with Password" : "Login to Track Order"}
              </button>
              {isNewGuestAccount && (
                <p className="text-[11px] text-gray-400 text-center">
                  Didn&apos;t receive the email?{" "}
                  <button onClick={openLogin} className="text-ink font-semibold underline underline-offset-2">Use Forgot Password</button>
                </p>
              )}
            </div>
          </div>

          {/* right: more to buy, then one tap of feedback */}
          <div className="bg-white rounded-2xl shadow-sm p-5 space-y-5">
            <MoreProducts orderId={orderId} />
            <SourceSurvey orderId={orderId} />
            <button onClick={() => navigate("/products")} className="w-full py-3 border border-gray-200 text-gray-500 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-gray-50 transition-all">
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirm;
