import { useState } from 'react';
import { useSubmitContactMutation } from '../../store/api/userApi';
import { useUI } from '../../hooks/useRedux';
import CustomSelect from '../../component/CustomSelect';
import { supportFaqs, subjectOptions } from '../../data/constant';
import { getSupportWhatsAppUrl, onSupportWhatsAppClick, SUPPORT_CALL_ENABLED, WA_SOURCE } from '../../utils/contactHelper';

// Opens our support chat directly (app on phones, WhatsApp Web on desktop) — no wa.me landing page.
const SUPPORT_CHAT_TEXT = 'Hi Urban Nook! I need help.';
import useFormValidation from '../../hooks/useFormValidation';

const CustomerSupportPage = () => {
    const [activeTab, setActiveTab] = useState('contact');
    const [expandedFaq, setExpandedFaq] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    });

    const [submitContact, { isLoading: isSubmitting }] = useSubmitContactMutation();
    const { showNotification } = useUI();
    
    // Use the validation hook
    const { 
        errors, 
        validateAllFields, 
        clearFieldError, 
        clearAllErrors
    } = useFormValidation();

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        
        // Clear error when user starts typing
        if (errors[name]) {
            clearFieldError(name);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validate all fields using the hook
        const isValid = validateAllFields(formData);

        if (!isValid) {
            showNotification('Please fix the errors in the form', 'error');
            return;
        }

        try {
            await submitContact(formData).unwrap();
            showNotification('Thank you for contacting us! We will get back to you soon.', 'success');
            
            // Reset form
            setFormData({ name: '', email: '', subject: '', message: '' });
            clearAllErrors();
        } catch (error) {
            console.error('Failed to submit contact form:', error);
            const errorMessage = error?.data?.message || 'Failed to submit contact form. Please try again.';
            showNotification(errorMessage, 'error');
        }
    };


    return (
        <div className="bg-paper min-h-screen font-inter text-ink selection:bg-brand selection:text-white">
            {/* --- AMBIENT BACKGROUND --- */}
            <div className="fixed top-0 left-0 w-full h-[600px] bg-gradient-to-b from-surface to-paper pointer-events-none opacity-60"></div>
            <div className="fixed -bottom-40 -left-40 w-[600px] h-[600px] bg-brand rounded-full blur-[200px] opacity-[0.04] pointer-events-none"></div>

            <main className="max-w-5xl mx-auto pt-28 pb-20 px-4 md:px-8 relative z-10">
                {/* --- HEADER --- */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-brand/20 pb-8 lg:pb-12">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <span className="h-[1px] w-8 bg-brand"></span>
                            <span className="gl-lbl text-brand text-[10px]">Support</span>
                        </div>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-archivo font-extrabold text-ink leading-tight">
                            How can we <span className="text-brand">assist you?</span>
                        </h1>
                    </div>
                </div>

                {/* --- TAB SWITCHER --- */}
                <div className="flex justify-start mb-8">
                    <div className="bg-[#f5f7f8] p-1.5 rounded-full border border-hair backdrop-blur-md flex relative shadow-inner">
                        {['contact', 'faq'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`relative px-6 md:px-8 py-2.5 md:py-3 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all z-10 ${
                                    activeTab === tab ? 'text-white' : 'text-gray-400 hover:text-gray-400'
                                }`}
                            >
                                {tab === 'contact' ? 'Message Us' : 'Common Queries'}
                                {activeTab === tab && (
                                    <div className="absolute inset-0 bg-brand rounded-full -z-10 shadow-lg shadow-brand/20" />
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* --- CONTACT FORM TAB --- */}
                {activeTab === 'contact' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                        {/* Left: Interactive Form (LIGHT BOX) */}
                        <div className="lg:col-span-8 bg-[#f5f7f8] border border-transparent rounded-[24px] p-6 md:p-8 shadow-xl">
                            <div className="mb-8 border-b border-gray-200 pb-6">
                                <h3 className="text-2xl font-archivo font-bold text-ink mb-2">Send a Request</h3>
                                <p className="text-sm text-gray-500 font-light">Our team typically responds within 2 hours.</p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] uppercase tracking-widest text-brand font-bold ml-2">Your Name</label>
                                        <input
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            type="text"
                                            required
                                            className={`w-full bg-white border rounded-xl px-5 py-4 text-ink focus:outline-none transition-colors placeholder-gray-300 shadow-sm ${
                                                errors.name ? 'border-red-500 focus:border-red-500' : 'border-gray-200 focus:border-brand'
                                            }`}
                                            placeholder="John Doe"
                                        />
                                        {errors.name && (
                                            <p className="text-red-500 text-xs ml-2">{errors.name}</p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] uppercase tracking-widest text-brand font-bold ml-2">Email Address</label>
                                        <input
                                            name="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            type="email"
                                            required
                                            className={`w-full bg-white border rounded-xl px-5 py-4 text-ink focus:outline-none transition-colors placeholder-gray-300 shadow-sm ${
                                                errors.email ? 'border-red-500 focus:border-red-500' : 'border-gray-200 focus:border-brand'
                                            }`}
                                            placeholder="john@example.com"
                                        />
                                        {errors.email && (
                                            <p className="text-red-500 text-xs ml-2">{errors.email}</p>
                                        )}
                                    </div>
                                </div>

                                <CustomSelect
                                    options={subjectOptions}
                                    value={formData.subject}
                                    onChange={handleInputChange}
                                    placeholder="Select a topic..."
                                    error={errors.subject}
                                    label="Topic"
                                    name="subject"
                                />

                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase tracking-widest text-brand font-bold ml-2">Message</label>
                                    <textarea
                                        name="message"
                                        value={formData.message}
                                        onChange={handleInputChange}
                                        required
                                        rows="4"
                                        className={`w-full bg-white border rounded-xl px-5 py-4 text-ink focus:outline-none transition-colors placeholder-gray-300 resize-none shadow-sm ${
                                            errors.message ? 'border-red-500 focus:border-red-500' : 'border-gray-200 focus:border-brand'
                                        }`}
                                        placeholder="How can we help you today?"
                                    ></textarea>
                                    {errors.message && (
                                        <p className="text-red-500 text-xs ml-2">{errors.message}</p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest text-xs transition-all shadow-lg flex items-center justify-center gap-3 ${
                                        isSubmitting 
                                            ? 'bg-gray-400 text-white cursor-not-allowed' 
                                            : 'bg-brand text-white hover:bg-brandHi'
                                    }`}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <i className="fa-solid fa-spinner fa-spin"></i>
                                            Processing...
                                        </>
                                    ) : (
                                        <>Send Message <i className="fa-solid fa-paper-plane"></i></>
                                    )}
                                </button>
                            </form>
                        </div>

                        {/* Right: Contact Cards (LIGHT BOXES) */}
                        <div className="lg:col-span-4 space-y-4">
                            {/* Call Support: hidden while the number is not reachable (SUPPORT_CALL_ENABLED) */}
                            {SUPPORT_CALL_ENABLED && (
                            <a href="tel:+919124081005" className="block p-6 rounded-2xl bg-surface border border-transparent hover:border-brand/50 hover:shadow-lg transition-all group cursor-pointer shadow-md">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-full bg-brand/10 flex items-center justify-center text-brand group-hover:bg-brand group-hover:text-white transition-all">
                                        <i className="fa-solid fa-phone"></i>
                                    </div>
                                    <div>
                                        <h4 className="text-ink font-archivo font-bold text-lg mb-1 group-hover:text-brand transition-colors">Call Support</h4>
                                        <p className="text-brand font-mono text-sm mb-2 font-bold inline-flex items-center gap-2"><i className="fa-brands fa-whatsapp" aria-hidden="true" />+91 91240 81005</p>
                                        <p className="text-xs text-gray-500">Mon-Sat, 9AM - 7PM</p>
                                    </div>
                                </div>
                            </a>
                            )}

                            {/* Email Us */}
                            <a href="mailto:urbanadmin@urbannook.in" className="block p-6 rounded-2xl bg-surface border border-transparent hover:border-brand/50 hover:shadow-lg transition-all group cursor-pointer shadow-md">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-full bg-brand/10 flex items-center justify-center text-brand group-hover:bg-brand group-hover:text-white transition-all">
                                        <i className="fa-solid fa-envelope"></i>
                                    </div>
                                    <div>
                                        <h4 className="text-ink font-archivo font-bold text-lg mb-1 group-hover:text-brand transition-colors">Email Us</h4>
                                        <p className="text-brand font-mono text-sm mb-2 hover:underline font-bold">urbanadmin@urbannook.in</p>
                                        <p className="text-xs text-gray-500">Guaranteed response in 24h</p>
                                    </div>
                                </div>
                            </a>

                            {/* WhatsApp */}
                            <a href={getSupportWhatsAppUrl(SUPPORT_CHAT_TEXT, WA_SOURCE.SUPPORT_PAGE)} onClick={onSupportWhatsAppClick(SUPPORT_CHAT_TEXT, WA_SOURCE.SUPPORT_PAGE)} rel="noreferrer" className="block p-6 rounded-2xl bg-surface border border-transparent hover:border-brand/50 hover:shadow-lg transition-all group cursor-pointer shadow-md">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-full bg-brand/10 flex items-center justify-center text-brand group-hover:bg-brand group-hover:text-white transition-all">
                                        <i className="fa-brands fa-whatsapp text-xl"></i>
                                    </div>
                                    <div>
                                        <h4 className="text-ink font-archivo font-bold text-lg mb-1 group-hover:text-brand transition-colors">Chat on WhatsApp</h4>
                                        {SUPPORT_CALL_ENABLED && <p className="text-brand font-mono text-sm mb-2 font-bold inline-flex items-center gap-2"><i className="fa-brands fa-whatsapp" aria-hidden="true" />+91 91240 81005</p>}
                                        <p className="text-xs text-gray-500">Available 24/7</p>
                                    </div>
                                </div>
                            </a>
                        </div>
                    </div>
                )}

                {/* --- FAQ TAB (LIGHT BOX) --- */}
                {activeTab === 'faq' && (
                    <div>
                        <div className="bg-[#f5f7f8] border border-transparent rounded-[24px] overflow-hidden shadow-xl">
                            {supportFaqs.map((faq, index) => (
                                <div key={faq.id} className="border-b border-gray-200 last:border-0">
                                    <button
                                        onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                                        className="w-full p-6 md:p-8 flex justify-between items-center text-left group hover:bg-white transition-colors"
                                    >
                                        <span className={`text-base md:text-lg font-archivo font-bold transition-colors ${
                                            expandedFaq === index ? 'text-brand' : 'text-ink'
                                        }`}>
                                            {faq.question}
                                        </span>
                                        <span className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-300 ${
                                            expandedFaq === index ? 'rotate-180 bg-brand text-white border-brand' : 'text-gray-400 border-gray-200'
                                        }`}>
                                            <i className="fa-solid fa-chevron-down text-xs"></i>
                                        </span>
                                    </button>
                                    <div className={`overflow-hidden bg-white transition-all duration-300 ${
                                        expandedFaq === index ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                                    }`}>
                                        <div className="px-6 md:px-8 pb-8 text-gray-500 text-sm leading-relaxed font-light">
                                            {faq.answer}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-8 text-center">
                            <p className="text-muted text-xs uppercase tracking-widest mb-4">Still need help?</p>
                            <button
                                onClick={() => setActiveTab('contact')}
                                className="text-brand border-b border-brand pb-1 hover:text-ink hover:border-ink transition-colors text-sm font-archivo"
                            >
                                Write to us directly
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default CustomerSupportPage;
