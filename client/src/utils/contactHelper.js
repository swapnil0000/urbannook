// src/utils/contactHelper.js

export const SUPPORT_EMAIL = "urbanadmin@urbannook.in";
// Support WhatsApp / phone (same number as the contact page), digits only for wa.me
export const SUPPORT_WHATSAPP = "919124081005";
export const SUPPORT_PHONE_DISPLAY = "+91 91240 81005";
export const SUPPORT_HOURS = "Mon-Sat, 9am - 7pm";
export const SUPPORT_TEL_URL = `tel:+${SUPPORT_WHATSAPP}`;
// The support number is not reachable right now, so it is not shown anywhere (no "Call" button, no number
// on the Contact / Support pages). Set to true to bring the number and the call links back.
export const SUPPORT_CALL_ENABLED = false;

/**
 * Whether someone is there to pick up a call right now — SUPPORT_HOURS in IST
 * (Mon-Sat, 9:00-19:00), whatever the shopper's own time zone. Outside it we
 * offer WhatsApp only, so nobody rings a phone no one answers.
 */
export const isSupportCallOpen = (now = new Date()) => {
    const ist = new Date(now.getTime() + 330 * 60 * 1000); // UTC+5:30
    const day = ist.getUTCDay(); // 0 = Sunday
    const hour = ist.getUTCHours();
    return day !== 0 && hour >= 9 && hour < 19;
};

/**
 * Where on the website a support chat was started. Added as a short last line of the typed message
 * ("Ref: SAMEDAY-PDP"), so the team can see in the WhatsApp inbox which button the shopper pressed.
 * Keep codes short, uppercase, no personal data. One per button; list in SEO_ANALYTICS_HANDOFF.md.
 */
export const WA_SOURCE = {
    HELP: "HELP",                 // floating Help widget
    SUPPORT_PAGE: "SUPPORT",      // /customer-support page
    CHECKOUT_HELP: "CHK-HELP",    // help line on checkout
    SAMEDAY_PDP: "SAMEDAY-PDP",   // "In Delhi NCR? Get it today" on a product page
    SAMEDAY_CHECKOUT: "SAMEDAY-CHK",
    PRODUCT_QUESTION: "PDP-Q",    // "Ask a question" on a product page
    PIN_PDP: "PIN-PDP",           // pincode check could not confirm delivery (product page)
    PIN_CHECKOUT: "PIN-CHK",      // pincode / shipping problem at checkout
    BLOG_SANTA: "BLOG-SANTA",     // urgent Secret Santa button on a blog post
    BLOG_NEW_YEAR: "BLOG-NY",     // NCR button on a New Year blog post
    STALL: "STALL",               // Gurgaon stall page
    SOCIAL: "SOCIAL",             // "Chat on WhatsApp" social link (data/constant.js socialLinks)
};

/** `text` with the source line added (unchanged when no source is given). */
export const withWhatsAppSource = (text, source) => (source ? `${text}\n\nRef: ${source}` : text);

/**
 * Click-to-chat link that opens WhatsApp with `text` already typed to our
 * support number — the shopper only has to press send. `source` (WA_SOURCE) is added as a last line.
 */
export const getSupportWhatsAppUrl = (text = "Hi Urban Nook!", source) =>
    `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(withWhatsAppSource(text, source))}`;

/**
 * Opens the support chat straight in the WhatsApp app, the same on phone and computer, with `text` already typed.
 * (Desktop used to open web.whatsapp.com, which asks the shopper to scan a QR code to log in.)
 * `whatsapp://` is handled by the installed app; if nothing took over the screen after 1.5s (no app installed) it
 * falls back to the wa.me link. Call from a click handler; keep getSupportWhatsAppUrl as the link's href so it still
 * works without JavaScript.
 */
export const openSupportWhatsApp = (text = "Hi Urban Nook!", source) => {
    const msg = encodeURIComponent(withWhatsAppSource(text, source));
    const fallback = setTimeout(() => {
        if (document.visibilityState === "visible") window.open(getSupportWhatsAppUrl(text, source), "_blank", "noopener,noreferrer");
    }, 1500);
    document.addEventListener("visibilitychange", () => clearTimeout(fallback), { once: true });
    window.addEventListener("blur", () => clearTimeout(fallback), { once: true });
    window.location.href = `whatsapp://send?phone=${SUPPORT_WHATSAPP}&text=${msg}`;
};

/** Click handler for an <a href={getSupportWhatsAppUrl(text, source)}> — opens the chat directly instead. */
export const onSupportWhatsAppClick = (text, source) => (e) => {
    e.preventDefault();
    openSupportWhatsApp(text, source);
};

/**
 * Generates a properly formatted mailto URL.
 * Usage: <a href={getSupportMailUrl("Subject Here")}>Email Us</a>
 */
export const getSupportMailUrl = (subject = "Support Request") => {
    const encodedSubject = encodeURIComponent(subject);
    return `mailto:${SUPPORT_EMAIL}?subject=${encodedSubject}`;
};

/**
 * Fallback: Copies email to clipboard if mail app fails to open
 */
export const copyEmailToClipboard = async () => {
    try {
        await navigator.clipboard.writeText(SUPPORT_EMAIL);
        return true; // Success
    } catch (err) {
        console.error("Failed to copy:", err);
        return false; // Failed
    }
};