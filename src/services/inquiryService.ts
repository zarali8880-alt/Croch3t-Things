export interface SubmissionResult {
  sentToServer: boolean;
  message: string;
  data?: Record<string, unknown>;
}

/**
 * Inquiry & Newsletter Service Layer connected to Express + SQLite API.
 */
export const inquiryService = {
  async subscribeNewsletter(email: string): Promise<SubmissionResult> {
    const res = await fetch('/api/storefront/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Newsletter request failed');
    return { sentToServer: true, message: body.message || 'Subscribed!' };
  },

  async submitCustomOrder(formData: FormData): Promise<SubmissionResult> {
    const res = await fetch('/api/storefront/custom-orders', {
      method: 'POST',
      body: formData,
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Custom order request failed');
    return { sentToServer: true, message: 'Custom order request saved.', data: body };
  },

  async submitContactMessage(payload: Record<string, unknown>): Promise<SubmissionResult> {
    const res = await fetch('/api/storefront/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Contact request failed');
    return { sentToServer: true, message: body.message || 'Sent.' };
  },
};
