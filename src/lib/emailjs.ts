// EmailJS settings shared by every form on the site, so they all reach the same inbox.
// Contact form  -> src/components/pages/ContactView.tsx
// Hardware order -> src/components/pages/HardwareOrderView.tsx
// Website order  -> src/components/pages/WebsiteOrderView.tsx (hidden page, /website-form/)
export const EMAILJS_SERVICE_ID = '1998torch'
export const EMAILJS_TEMPLATE_ID = 'template_4sz8wrr'
export const EMAILJS_PUBLIC_KEY = 'ySb24KnaLmBW7s8BQ'
export const EMAILJS_TO = 'support@torchengineer.com'

// Hardware orders use the SAME service and template as the contact form by default, so no change is needed in the EmailJS
// dashboard: the order details are packed into the template's existing {{project_type}}, {{timeline}} and {{message}} slots.
// To get a dedicated layout, create a template from emailjs/template-hardware-order.html in the EmailJS dashboard
// (same service, same "To email") and put its ID here.
export const EMAILJS_HW_TEMPLATE_ID = EMAILJS_TEMPLATE_ID

// Website orders (the hidden /website-form/ page) also use the contact template by default: the details are packed into
// {{project_type}}, {{timeline}}, {{budget}} and {{message}}. For a dedicated layout, create a template from
// emailjs/template-website-order.html (same service, same "To email") and put its ID here. That template, like the
// form, is Indonesian only: do not translate it.
export const EMAILJS_WEB_TEMPLATE_ID = EMAILJS_TEMPLATE_ID
