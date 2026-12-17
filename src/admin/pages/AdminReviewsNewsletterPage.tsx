import React, { useEffect, useState } from 'react';
import { Check, Download, Star, Trash2, X } from 'lucide-react';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

export const AdminReviewsPage: React.FC = () => {
  const [reviews, setReviews] = useState<Array<Record<string, unknown>>>([]);

  const load = async () => {
    const res = await adminFetch<{ reviews: Array<Record<string, unknown>> }>('/api/admin/reviews');
    setReviews(res.reviews);
  };

  useEffect(() => {
    void load();
  }, []);

  const update = async (id: number, body: Record<string, unknown>) => {
    await adminFetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    await load();
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this review?')) return;
    await adminFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <AdminLayout title="Customer Reviews">
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F8EDE3] text-[#48270F]">
            <tr>
              <th className="p-3">Customer</th>
              <th className="p-3">Product</th>
              <th className="p-3">Rating</th>
              <th className="p-3">Review</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Moderation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {reviews.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-xs text-[#493426]/70">
                  No genuine customer reviews submitted yet.
                </td>
              </tr>
            ) : (
              reviews.map((r) => (
                <tr key={String(r.id)}>
                  <td className="p-3 font-semibold">{String(r.customer_name)}</td>
                  <td className="p-3">{String(r.product_name || 'General')}</td>
                  <td className="p-3">{String(r.rating)} / 5</td>
                  <td className="p-3 max-w-xs">{String(r.review_text)}</td>
                  <td className="p-3 capitalize">{String(r.status)}</td>
                  <td className="p-3 text-right space-x-1">
                    <button
                      type="button"
                      onClick={() => void update(Number(r.id), { status: 'approved' })}
                      className="p-1.5 rounded bg-emerald-100 text-emerald-900 cursor-pointer"
                      title="Approve"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void update(Number(r.id), { status: 'rejected' })}
                      className="p-1.5 rounded bg-amber-100 text-amber-900 cursor-pointer"
                      title="Reject"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void update(Number(r.id), { isFeatured: !r.is_featured })}
                      className={`p-1.5 rounded cursor-pointer ${r.is_featured ? 'bg-amber-300' : 'bg-[#F8EDE3]'}`}
                      title="Feature"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(Number(r.id))}
                      className="p-1.5 rounded bg-red-50 text-red-700 cursor-pointer"
                      title="Delete Spam"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};

export const AdminNewsletterPage: React.FC = () => {
  const [subscribers, setSubscribers] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    void adminFetch<{ subscribers: Array<Record<string, unknown>> }>('/api/admin/newsletter').then(
      (res) => setSubscribers(res.subscribers)
    );
  }, []);

  const exportCsv = () => {
    const rows = ['Email,Status,Consent,SubscribedAt', ...subscribers.map((s) => `${s.email},${s.status},${s.consent_given},${s.subscribed_at}`)];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `croch3t-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="Newsletter Subscribers">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-[#493426]/80">
          {subscribers.length} consented subscriber(s). Connect an email marketing provider in Settings before sending campaigns.
        </p>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3.5 py-2 text-xs font-medium cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F8EDE3]">
            <tr>
              <th className="p-3">Email</th>
              <th className="p-3">Status</th>
              <th className="p-3">Consent</th>
              <th className="p-3">Subscribed Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {subscribers.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-xs text-[#493426]/70">No subscribers yet.</td></tr>
            ) : (
              subscribers.map((s) => (
                <tr key={String(s.id)}>
                  <td className="p-3 font-medium">{String(s.email)}</td>
                  <td className="p-3 capitalize">{String(s.status)}</td>
                  <td className="p-3">{s.consent_given ? 'Opted In' : 'No'}</td>
                  <td className="p-3">{String(s.subscribed_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};
