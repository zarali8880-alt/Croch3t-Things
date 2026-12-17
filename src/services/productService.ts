import { siteConfig } from '../config/siteConfig';
import { categories } from '../data/categories';
import { products } from '../data/products';
import type { Category, Product } from '../types';

/**
 * Product & Category Service Layer.
 * Currently backed by centralized local demo data; ready to switch to
 * `siteConfig.integrations.apiBaseUrl` when a real backend API is deployed.
 */
export const productService = {
  async listProducts(): Promise<Product[]> {
    if (siteConfig.integrations.apiBaseUrl) {
      const res = await fetch(`${siteConfig.integrations.apiBaseUrl}/products`);
      if (res.ok) return (await res.json()) as Product[];
    }
    return products;
  },

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const all = await this.listProducts();
    return all.find((p) => p.slug === slug);
  },

  async listCategories(): Promise<Category[]> {
    return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  },
};
