import { track } from "../../utils/analytics";
import {
  SUPPORT_CALL_ENABLED,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_TEL_URL,
  getSupportWhatsAppUrl,
  WA_SOURCE,
  isSupportCallOpen,
  onSupportWhatsAppClick,
} from "../../utils/contactHelper";

/**
 * "Get it today in Delhi NCR". Arranged by hand over chat (Rapido delivery, or the shopper picks it up), no automatic
 * promise, so the shopper gets a WhatsApp chat (message already typed) and, only while the call line is on and staffed, a call button.
 * @param {string} [productName] added to the WhatsApp message
 * @param {string} [pincode]     shown in the message when known
 * @param {string} placement     where it is shown, for tracking (pdp | checkout)
 */
export default function NcrSameDay({ productName, pincode, placement = "pdp", className = "" }) {
  const callOpen = SUPPORT_CALL_ENABLED && isSupportCallOpen();
  const message = `Hi Urban Nook, I am in Delhi NCR${pincode ? ` (pincode ${pincode})` : ""} and want${productName ? ` ${productName}` : " this"} today. Can it come by Rapido, or can I pick it up myself?`;
  const source = placement === "checkout" ? WA_SOURCE.SAMEDAY_CHECKOUT : WA_SOURCE.SAMEDAY_PDP;
  const meta = { placement, product: productName || undefined, pincode: pincode || undefined };

  return (
    <div className={`flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 ${className}`}>
      <i className="fa-solid fa-bolt text-brand" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink">
        <b>In Delhi NCR? Get it today.</b>{" "}
        <span className="text-muted">Rapido delivery or pick it up yourself, chat and we will arrange it.</span>
      </p>
      <a
        href={getSupportWhatsAppUrl(message, source)}
        onClick={(e) => { track("ncr_same_day_click", { ...meta, channel: "whatsapp" }); onSupportWhatsAppClick(message, source)(e); }}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-bold text-white hover:bg-[#1ebe5b]"
      >
        <i className="fa-brands fa-whatsapp text-[14px]" aria-hidden="true" /> Chat
      </a>
      {callOpen && (
        <a
          href={SUPPORT_TEL_URL}
          onClick={() => track("ncr_same_day_click", { ...meta, channel: "call" })}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3 text-xs font-bold text-white"
          aria-label={`Call ${SUPPORT_PHONE_DISPLAY}`}
        >
          <i className="fa-solid fa-phone text-[10px]" aria-hidden="true" /> Call
        </a>
      )}
    </div>
  );
}
