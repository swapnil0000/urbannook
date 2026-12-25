import { getSupportWhatsAppUrl, onSupportWhatsAppClick, WA_SOURCE } from '../../utils/contactHelper';

/**
 * One quiet line under the buy buttons: "Questions? Chat on WhatsApp" (short on
 * purpose: the longer wording wrapped to two lines on phones). Opens our support chat directly (no wa.me landing page) with the
 * product, variant and link already typed, so the team knows what is being
 * asked about. Those messages land in the admin WhatsApp inbox; replies reach
 * the shopper on WhatsApp.
 */
const ProductQuestions = ({ productName, variantName, url, className = '' }) => {
  const subject = `${productName}${variantName && variantName !== productName ? ` (${variantName})` : ''}`;
  const message = `Hi Urban Nook! I have a question about ${subject}:\n\n${url}`;
  return (
    <a
      href={getSupportWhatsAppUrl(message, WA_SOURCE.PRODUCT_QUESTION)}
      onClick={onSupportWhatsAppClick(message, WA_SOURCE.PRODUCT_QUESTION)}
      rel="noopener noreferrer"
      className={`group flex items-center justify-center gap-2 text-[13px] text-muted ${className}`}
    >
      <i className="fa-brands fa-whatsapp text-[17px] text-[#25D366]" aria-hidden="true" />
      <span className="whitespace-nowrap">
        Questions?{' '}
        <span className="font-bold text-ink underline decoration-[#25D366] decoration-2 underline-offset-4 group-hover:text-[#128C7E]">Chat on WhatsApp</span>
      </span>
      <i className="fa-solid fa-chevron-right text-[10px] text-ink/60 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </a>
  );
};

export default ProductQuestions;
