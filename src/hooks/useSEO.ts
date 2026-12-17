import { useEffect } from 'react';
import { siteConfig } from '../config/siteConfig';

interface UseSEOOptions {
  title: string;
  description: string;
  path?: string;
  image?: string;
  jsonLd?: Record<string, unknown> | null;
}

const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
};

export const useSEO = ({ title, description, path = '/', image, jsonLd }: UseSEOOptions) => {
  useEffect(() => {
    const fullTitle = title.includes(siteConfig.brand.name)
      ? title
      : `${title} | ${siteConfig.brand.name}`;
    document.title = fullTitle;

    const canonicalUrl = `${siteConfig.seo.siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const ogImage = image
      ? `${siteConfig.seo.siteUrl}${image}`
      : `${siteConfig.seo.siteUrl}/images/banners/hero-showcase.jpg`;

    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', ogImage);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const scriptId = 'croch3t-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (existingScript) existingScript.remove();

    if (jsonLd) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, path, image, jsonLd]);
};
