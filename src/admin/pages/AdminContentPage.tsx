import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { useStorefront } from '../../context/StorefrontContext';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

export const AdminContentPage: React.FC = () => {
  const { refresh: refreshStorefront } = useStorefront();
  const [tab, setTab] = useState<'homepage' | 'banners' | 'gallery' | 'faqs' | 'testimonials' | 'policies'>('homepage');
  const [msg, setMsg] = useState('');

  const [annEnabled, setAnnEnabled] = useState(true);
  const [annMsg1, setAnnMsg1] = useState('');
  const [annMsg2, setAnnMsg2] = useState('');
  const [annMsg3, setAnnMsg3] = useState('');

  const [heroHeadingEn, setHeroHeadingEn] = useState('');
  const [heroSubheadingEn, setHeroSubheadingEn] = useState('');
  const [heroImageUrl, setHeroImageUrl] = useState('');
  const [heroPrimaryEn, setHeroPrimaryEn] = useState('');
  const [heroSecondaryEn, setHeroSecondaryEn] = useState('');

  const [storyTitleEn, setStoryTitleEn] = useState('');
  const [storyBodyEn, setStoryBodyEn] = useState('');
  const [customTitleEn, setCustomTitleEn] = useState('');
  const [customBodyEn, setCustomBodyEn] = useState('');

  const [policies, setPolicies] = useState({
    shippingReturnsEn: '',
    privacyPolicyEn: '',
    termsConditionsEn: '',
  });

  const [banners, setBanners] = useState<Array<Record<string, unknown>>>([]);
  const [gallery, setGallery] = useState<Array<Record<string, unknown>>>([]);
  const [faqs, setFaqs] = useState<Array<Record<string, unknown>>>([]);
  const [testimonials, setTestimonials] = useState<Array<Record<string, unknown>>>([]);

  const [newBanner, setNewBanner] = useState({ titleEn: '', descriptionEn: '', ctaLabelEn: 'Shop Now', ctaUrl: '/shop', startDate: '', endDate: '' });
  const [newFaq, setNewFaq] = useState({ category: 'General', questionEn: '', answerEn: '' });
  const [newTesti, setNewTesti] = useState({ customerName: '', location: '', quoteEn: '' });

  const load = async () => {
    const res = await adminFetch<{
      content: Record<string, Record<string, unknown>>;
      banners: Array<Record<string, unknown>>;
      gallery: Array<Record<string, unknown>>;
      faqs: Array<Record<string, unknown>>;
      testimonials: Array<Record<string, unknown>>;
    }>('/api/admin/content');

    const ann = res.content.announcement_bar || {};
    setAnnEnabled(ann.enabled !== false);
    const msgs = (ann.messages as Array<{ en: string }>) || [];
    setAnnMsg1(msgs[0]?.en || '');
    setAnnMsg2(msgs[1]?.en || '');
    setAnnMsg3(msgs[2]?.en || '');

    const h = res.content.hero || {};
    setHeroHeadingEn(String(h.headingEn || ''));
    setHeroSubheadingEn(String(h.subheadingEn || ''));
    setHeroImageUrl(String(h.imageUrl || ''));
    setHeroPrimaryEn(String(h.primaryCtaEn || ''));
    setHeroSecondaryEn(String(h.secondaryCtaEn || ''));

    const s = res.content.brand_story || {};
    setStoryTitleEn(String(s.titleEn || ''));
    setStoryBodyEn(String(s.bodyEn || ''));

    const c = res.content.custom_banner || {};
    setCustomTitleEn(String(c.titleEn || ''));
    setCustomBodyEn(String(c.bodyEn || ''));

    const pol = res.content.policies || {};
    setPolicies({
      shippingReturnsEn: String(pol.shippingReturnsEn || ''),
      privacyPolicyEn: String(pol.privacyPolicyEn || ''),
      termsConditionsEn: String(pol.termsConditionsEn || ''),
    });

    setBanners(res.banners);
    setGallery(res.gallery);
    setFaqs(res.faqs);
    setTestimonials(res.testimonials);
  };

  useEffect(() => {
    void load();
  }, []);

  const saveContentKey = async (key: string, payload: Record<string, unknown>) => {
    await adminFetch(`/api/admin/content/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ ...payload, status: 'published' }),
    });
    setMsg(`Published updates to "${key}" on the live website.`);
    await refreshStorefront();
  };

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    const res = await adminFetch<{ urls: string[] }>('/api/admin/upload', { method: 'POST', body: fd });
    if (res.urls[0]) setHeroImageUrl(res.urls[0]);
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    const res = await adminFetch<{ urls: string[] }>('/api/admin/upload', { method: 'POST', body: fd });
    if (res.urls[0]) {
      await adminFetch('/api/admin/content/gallery', {
        method: 'POST',
        body: JSON.stringify({ imageUrl: res.urls[0], captionEn: 'Handmade crochet piece', categorySlug: 'flowers' }),
      });
      await load();
      await refreshStorefront();
    }
  };

  return (
    <AdminLayout title="Website Content (CMS)">
      <div className="mb-5 flex flex-wrap gap-2">
        {(['homepage', 'banners', 'gallery', 'faqs', 'testimonials', 'policies'] as const).map((tKey) => (
          <button
            key={tKey}
            type="button"
            onClick={() => setTab(tKey)}
            className={`px-4 py-2 rounded-full text-xs font-medium capitalize cursor-pointer ${
              tab === tKey ? 'bg-[#713B13] text-[#FFFCF8]' : 'bg-[#FFFCF8] border border-[#DFC2A9] text-[#48270F]'
            }`}
          >
            {tKey}
          </button>
        ))}
      </div>

      {msg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {msg}
        </div>
      )}

      {tab === 'homepage' && (
        <div className="space-y-6 max-w-4xl">
          {/* Announcement Bar */}
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#48270F]">Announcement Bar</h2>
              <label className="inline-flex items-center gap-2 text-xs">
                <input type="checkbox" checked={annEnabled} onChange={(e) => setAnnEnabled(e.target.checked)} />
                <span>Enabled</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input value={annMsg1} onChange={(e) => setAnnMsg1(e.target.value)} placeholder="Message 1" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <input value={annMsg2} onChange={(e) => setAnnMsg2(e.target.value)} placeholder="Message 2" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <input value={annMsg3} onChange={(e) => setAnnMsg3(e.target.value)} placeholder="Message 3" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            </div>
            <button
              type="button"
              onClick={() =>
                void saveContentKey('announcement_bar', {
                  enabled: annEnabled,
                  messages: [annMsg1, annMsg2, annMsg3]
                    .filter(Boolean)
                    .map((m) => ({ en: m, bn: m })),
                })
              }
              className="rounded-full bg-[#48270F] text-[#FFFCF8] px-5 py-2 text-xs font-medium cursor-pointer"
            >
              Publish Announcement Bar
            </button>
          </div>

          {/* Hero Section */}
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Hero Section</h2>
            <input value={heroHeadingEn} onChange={(e) => setHeroHeadingEn(e.target.value)} placeholder="Hero Heading" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm" />
            <textarea rows={2} value={heroSubheadingEn} onChange={(e) => setHeroSubheadingEn(e.target.value)} placeholder="Hero Description" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input value={heroPrimaryEn} onChange={(e) => setHeroPrimaryEn(e.target.value)} placeholder="Primary Button" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <input value={heroSecondaryEn} onChange={(e) => setHeroSecondaryEn(e.target.value)} placeholder="Secondary Button" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <label className="rounded-lg bg-[#713B13] text-[#FFFCF8] px-3 py-2 text-xs text-center cursor-pointer inline-flex items-center justify-center gap-1">
                <Upload className="w-3.5 h-3.5" /> Replace Hero Image
                <input type="file" accept="image/*" onChange={handleHeroUpload} className="sr-only" />
              </label>
            </div>
            <button
              type="button"
              onClick={() =>
                void saveContentKey('hero', {
                  headingEn: heroHeadingEn,
                  subheadingEn: heroSubheadingEn,
                  imageUrl: heroImageUrl,
                  primaryCtaEn: heroPrimaryEn,
                  primaryCtaUrl: '/shop',
                  secondaryCtaEn: heroSecondaryEn,
                  secondaryCtaUrl: '/custom-orders',
                })
              }
              className="rounded-full bg-[#48270F] text-[#FFFCF8] px-5 py-2 text-xs font-medium cursor-pointer"
            >
              Publish Hero Section
            </button>
          </div>

          {/* Brand Story & Custom Banner */}
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Brand Story & Custom Banner</h2>
            <input value={storyTitleEn} onChange={(e) => setStoryTitleEn(e.target.value)} placeholder="Brand Story Title" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <textarea rows={2} value={storyBodyEn} onChange={(e) => setStoryBodyEn(e.target.value)} placeholder="Brand Story Copy" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <button
              type="button"
              onClick={() =>
                void saveContentKey('brand_story', {
                  titleEn: storyTitleEn,
                  bodyEn: storyBodyEn,
                  imageUrl: '/images/banners/story-flowers.jpg',
                  ctaEn: 'Learn More',
                })
              }
              className="rounded-full bg-[#713B13] text-[#FFFCF8] px-4 py-1.5 text-xs cursor-pointer"
            >
              Publish Brand Story
            </button>

            <div className="border-t border-[#EAD2BD] pt-3 space-y-2">
              <input value={customTitleEn} onChange={(e) => setCustomTitleEn(e.target.value)} placeholder="Custom Banner Title" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <input value={customBodyEn} onChange={(e) => setCustomBodyEn(e.target.value)} placeholder="Custom Banner Subtitle" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <button
                type="button"
                onClick={() =>
                  void saveContentKey('custom_banner', {
                    titleEn: customTitleEn,
                    bodyEn: customBodyEn,
                    ctaEn: 'Request Custom Order',
                  })
                }
                className="rounded-full bg-[#713B13] text-[#FFFCF8] px-4 py-1.5 text-xs cursor-pointer"
              >
                Publish Custom Banner
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'banners' && (
        <div className="space-y-4 max-w-4xl">
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Schedule Promotional Banner</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input placeholder="Banner Title" value={newBanner.titleEn} onChange={(e) => setNewBanner((p) => ({ ...p, titleEn: e.target.value }))} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <input placeholder="Description" value={newBanner.descriptionEn} onChange={(e) => setNewBanner((p) => ({ ...p, descriptionEn: e.target.value }))} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <input type="date" value={newBanner.startDate} onChange={(e) => setNewBanner((p) => ({ ...p, startDate: e.target.value }))} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <input type="date" value={newBanner.endDate} onChange={(e) => setNewBanner((p) => ({ ...p, endDate: e.target.value }))} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            </div>
            <button
              type="button"
              onClick={async () => {
                await adminFetch('/api/admin/content/banners', { method: 'POST', body: JSON.stringify(newBanner) });
                setNewBanner({ titleEn: '', descriptionEn: '', ctaLabelEn: 'Shop Now', ctaUrl: '/shop', startDate: '', endDate: '' });
                await load();
                await refreshStorefront();
              }}
              className="rounded-full bg-[#713B13] text-[#FFFCF8] px-5 py-2 text-xs font-medium cursor-pointer"
            >
              Add Scheduled Banner
            </button>
          </div>
          {banners.map((b) => (
            <div key={String(b.id)} className="rounded-xl bg-[#FFFCF8] border border-[#E2CBB6] p-4 flex justify-between items-center text-xs">
              <div>
                <p className="font-semibold text-[#48270F]">{String(b.title_en)}</p>
                <p>{String(b.description_en)}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/content/banners/${b.id}`, { method: 'DELETE' });
                  await load();
                  await refreshStorefront();
                }}
                className="text-red-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'gallery' && (
        <div className="space-y-4">
          <label className="inline-flex items-center gap-2 rounded-full bg-[#713B13] text-[#FFFCF8] px-5 py-2.5 text-xs font-medium cursor-pointer">
            <Upload className="w-4 h-4" /> Upload Gallery Photo
            <input type="file" accept="image/*" onChange={handleGalleryUpload} className="sr-only" />
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
            {gallery.map((g) => (
              <div key={String(g.id)} className="rounded-xl bg-[#FFFCF8] border border-[#E2CBB6] p-2.5 space-y-2 text-xs">
                <img src={String(g.image_url)} alt={String(g.alt_text)} className="w-full aspect-square object-cover rounded-lg" />
                <p className="truncate font-medium">{String(g.caption_en)}</p>
                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/content/gallery/${g.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ isActive: !g.is_active }),
                      });
                      await load();
                      await refreshStorefront();
                    }}
                    className="text-[#713B13] cursor-pointer"
                  >
                    {g.is_active ? 'Visible' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/content/gallery/${g.id}`, { method: 'DELETE' });
                      await load();
                      await refreshStorefront();
                    }}
                    className="text-red-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'faqs' && (
        <div className="space-y-4 max-w-4xl">
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-2.5">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Add FAQ</h2>
            <input placeholder="Question" value={newFaq.questionEn} onChange={(e) => setNewFaq((p) => ({ ...p, questionEn: e.target.value }))} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <textarea rows={2} placeholder="Answer" value={newFaq.answerEn} onChange={(e) => setNewFaq((p) => ({ ...p, answerEn: e.target.value }))} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <button
              type="button"
              onClick={async () => {
                await adminFetch('/api/admin/content/faqs', { method: 'POST', body: JSON.stringify(newFaq) });
                setNewFaq({ category: 'General', questionEn: '', answerEn: '' });
                await load();
                await refreshStorefront();
              }}
              className="rounded-full bg-[#713B13] text-[#FFFCF8] px-4 py-2 text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ
            </button>
          </div>
          {faqs.map((f) => (
            <div key={String(f.id)} className="rounded-xl bg-[#FFFCF8] border border-[#E2CBB6] p-4 flex justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold text-[#48270F]">{String(f.question_en)}</p>
                <p className="mt-1 text-[#493426]/85">{String(f.answer_en)}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/content/faqs/${f.id}`, { method: 'DELETE' });
                  await load();
                  await refreshStorefront();
                }}
                className="text-red-700 shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'testimonials' && (
        <div className="space-y-4 max-w-4xl">
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-2.5">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Add Verified Customer Testimonial</h2>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Customer Name" value={newTesti.customerName} onChange={(e) => setNewTesti((p) => ({ ...p, customerName: e.target.value }))} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
              <input placeholder="Location (e.g. Chattogram)" value={newTesti.location} onChange={(e) => setNewTesti((p) => ({ ...p, location: e.target.value }))} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            </div>
            <textarea rows={2} placeholder="Verified customer quote" value={newTesti.quoteEn} onChange={(e) => setNewTesti((p) => ({ ...p, quoteEn: e.target.value }))} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <button
              type="button"
              onClick={async () => {
                await adminFetch('/api/admin/content/testimonials', { method: 'POST', body: JSON.stringify(newTesti) });
                setNewTesti({ customerName: '', location: '', quoteEn: '' });
                await load();
                await refreshStorefront();
              }}
              className="rounded-full bg-[#713B13] text-[#FFFCF8] px-4 py-2 text-xs cursor-pointer"
            >
              Publish Testimonial
            </button>
          </div>
          {testimonials.map((t) => (
            <div key={String(t.id)} className="rounded-xl bg-[#FFFCF8] border border-[#E2CBB6] p-4 flex justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold">{String(t.customer_name)} ({String(t.location)})</p>
                <p className="italic mt-1">“{String(t.quote_en)}”</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/content/testimonials/${t.id}`, { method: 'DELETE' });
                  await load();
                  await refreshStorefront();
                }}
                className="text-red-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'policies' && (
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-4 max-w-4xl">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Storefront Legal & Policy Pages</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Shipping & Returns Policy</label>
            <textarea rows={3} value={policies.shippingReturnsEn} onChange={(e) => setPolicies((p) => ({ ...p, shippingReturnsEn: e.target.value }))} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Privacy Policy</label>
            <textarea rows={3} value={policies.privacyPolicyEn} onChange={(e) => setPolicies((p) => ({ ...p, privacyPolicyEn: e.target.value }))} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Terms & Conditions</label>
            <textarea rows={3} value={policies.termsConditionsEn} onChange={(e) => setPolicies((p) => ({ ...p, termsConditionsEn: e.target.value }))} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          </div>
          <button
            type="button"
            onClick={() => void saveContentKey('policies', policies)}
            className="rounded-full bg-[#48270F] text-[#FFFCF8] px-6 py-2.5 text-xs font-medium cursor-pointer"
          >
            Publish Policies
          </button>
        </div>
      )}
    </AdminLayout>
  );
};
