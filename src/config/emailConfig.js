/**
 * Optional browser-side email delivery via EmailJS REST API.
 * Mirrors `aurelia-medicity-main/src/config/emailConfig.js`.
 */
export const EMAIL_CONFIG = {
  emailJsServiceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || '',
  emailJsTemplateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '',
  emailJsPublicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '',
  defaultReplyTo: 'care@aureliamedicity.com',
};

export const isEmailJsEnabled = Boolean(
  EMAIL_CONFIG.emailJsServiceId &&
    EMAIL_CONFIG.emailJsTemplateId &&
    EMAIL_CONFIG.emailJsPublicKey
);

export async function dispatchViaEmailJs({ toEmail, toName, fromName, fromEmail, subject, body, priority }) {
  if (!isEmailJsEnabled) return { sent: false, reason: 'emailjs_not_configured' };
  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAIL_CONFIG.emailJsServiceId,
        template_id: EMAIL_CONFIG.emailJsTemplateId,
        user_id: EMAIL_CONFIG.emailJsPublicKey,
        template_params: {
          to_email: (toEmail || '').toLowerCase(),
          to_name: toName || toEmail,
          from_name: fromName,
          from_email: (fromEmail || '').toLowerCase(),
          reply_to: (fromEmail || EMAIL_CONFIG.defaultReplyTo).toLowerCase(),
          subject,
          message: body,
          priority: priority || 'normal',
        },
      }),
    });
    if (!res.ok) return { sent: false, reason: `http_${res.status}` };
    return { sent: true };
  } catch (err) {
    console.warn('[EmailJS] Delivery failed:', err);
    return { sent: false, reason: 'network_error' };
  }
}
