import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AdminGuard } from './admin/components/AdminGuard';
import { AdminAuthProvider } from './admin/context/AdminAuthContext';
import { AdminActivityLogsPage } from './admin/pages/AdminActivityLogsPage';
import { AdminCategoriesPage } from './admin/pages/AdminCategoriesPage';
import { AdminContentPage } from './admin/pages/AdminContentPage';
import { AdminCouponsPage } from './admin/pages/AdminCouponsPage';
import { AdminCustomersPage } from './admin/pages/AdminCustomersPage';
import { AdminCustomOrdersPage } from './admin/pages/AdminCustomOrdersPage';
import { AdminDashboardPage } from './admin/pages/AdminDashboardPage';
import { AdminInventoryPage } from './admin/pages/AdminInventoryPage';
import { AdminLoginPage } from './admin/pages/AdminLoginPage';
import { AdminOrderDetailPage } from './admin/pages/AdminOrderDetailPage';
import { AdminOrdersPage } from './admin/pages/AdminOrdersPage';
import { AdminPaymentsPage } from './admin/pages/AdminPaymentsPage';
import { AdminProductFormPage } from './admin/pages/AdminProductFormPage';
import { AdminProductsPage } from './admin/pages/AdminProductsPage';
import { AdminReportsPage } from './admin/pages/AdminReportsPage';
import { AdminNewsletterPage, AdminReviewsPage } from './admin/pages/AdminReviewsNewsletterPage';
import { AdminSettingsPage } from './admin/pages/AdminSettingsPage';
import { AdminShippingPage } from './admin/pages/AdminShippingPage';
import { AdminUsersRolesPage } from './admin/pages/AdminUsersRolesPage';
import { Layout } from './components/layout/Layout';
import { CartProvider } from './context/CartContext';
import { LanguageProvider } from './context/LanguageContext';
import { StorefrontProvider } from './context/StorefrontContext';
import { WishlistProvider } from './context/WishlistContext';
import { AboutPage } from './pages/AboutPage';
import { CartPage } from './pages/CartPage';
import { CategoryPage } from './pages/CategoryPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { CustomOrdersPage } from './pages/CustomOrdersPage';
import { FaqPage } from './pages/FaqPage';
import { HomePage } from './pages/HomePage';
import {
  NotFoundPage,
  PrivacyPolicyPage,
  ShippingReturnsPage,
  TermsConditionsPage,
} from './pages/PolicyPages';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { WishlistPage } from './pages/WishlistPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

export function App() {
  return (
    <LanguageProvider>
      <StorefrontProvider>
        <WishlistProvider>
          <CartProvider>
            <AdminAuthProvider>
              <BrowserRouter>
                <ScrollToTop />
                <Routes>
                  {/* Admin Routes (Dedicated Admin Shell — Not Storefront Layout) */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin/setup" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminGuard perm="dashboard.view"><AdminDashboardPage /></AdminGuard>} />
                  <Route path="/admin/products" element={<AdminGuard perm="products.view"><AdminProductsPage /></AdminGuard>} />
                  <Route path="/admin/products/new" element={<AdminGuard perm="products.create"><AdminProductFormPage /></AdminGuard>} />
                  <Route path="/admin/products/:id/edit" element={<AdminGuard perm="products.edit"><AdminProductFormPage /></AdminGuard>} />
                  <Route path="/admin/categories" element={<AdminGuard perm="products.view"><AdminCategoriesPage /></AdminGuard>} />
                  <Route path="/admin/inventory" element={<AdminGuard perm="inventory.view"><AdminInventoryPage /></AdminGuard>} />
                  <Route path="/admin/orders" element={<AdminGuard perm="orders.view"><AdminOrdersPage /></AdminGuard>} />
                  <Route path="/admin/orders/:id" element={<AdminGuard perm="orders.view"><AdminOrderDetailPage /></AdminGuard>} />
                  <Route path="/admin/custom-orders" element={<AdminGuard perm="custom_orders.view"><AdminCustomOrdersPage /></AdminGuard>} />
                  <Route path="/admin/customers" element={<AdminGuard perm="customers.view"><AdminCustomersPage /></AdminGuard>} />
                  <Route path="/admin/coupons" element={<AdminGuard perm="coupons.manage"><AdminCouponsPage /></AdminGuard>} />
                  <Route path="/admin/shipping" element={<AdminGuard perm="shipping.manage"><AdminShippingPage /></AdminGuard>} />
                  <Route path="/admin/payments" element={<AdminGuard perm="payments.view"><AdminPaymentsPage /></AdminGuard>} />
                  <Route path="/admin/reviews" element={<AdminGuard perm="reviews.moderate"><AdminReviewsPage /></AdminGuard>} />
                  <Route path="/admin/newsletter" element={<AdminGuard perm="newsletter.view"><AdminNewsletterPage /></AdminGuard>} />
                  <Route path="/admin/content" element={<AdminGuard perm="content.edit"><AdminContentPage /></AdminGuard>} />
                  <Route path="/admin/reports" element={<AdminGuard perm="reports.view"><AdminReportsPage /></AdminGuard>} />
                  <Route path="/admin/users" element={<AdminGuard perm="security.manage_users"><AdminUsersRolesPage /></AdminGuard>} />
                  <Route path="/admin/logs" element={<AdminGuard perm="security.view_logs"><AdminActivityLogsPage /></AdminGuard>} />
                  <Route path="/admin/settings" element={<AdminGuard perm="settings.manage"><AdminSettingsPage /></AdminGuard>} />

                  {/* Customer-Facing Storefront Routes */}
                  <Route
                    path="*"
                    element={
                      <Layout>
                        <Routes>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/shop" element={<ShopPage />} />
                          <Route path="/categories" element={<CategoryPage />} />
                          <Route path="/category/:slug" element={<CategoryPage />} />
                          <Route path="/product/:slug" element={<ProductDetailPage />} />
                          <Route path="/about" element={<AboutPage />} />
                          <Route path="/custom-orders" element={<CustomOrdersPage />} />
                          <Route path="/wishlist" element={<WishlistPage />} />
                          <Route path="/cart" element={<CartPage />} />
                          <Route path="/checkout" element={<CheckoutPage />} />
                          <Route path="/contact" element={<ContactPage />} />
                          <Route path="/faq" element={<FaqPage />} />
                          <Route path="/shipping-returns" element={<ShippingReturnsPage />} />
                          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                          <Route path="/terms-conditions" element={<TermsConditionsPage />} />
                          <Route path="*" element={<NotFoundPage />} />
                        </Routes>
                      </Layout>
                    }
                  />
                </Routes>
              </BrowserRouter>
            </AdminAuthProvider>
          </CartProvider>
        </WishlistProvider>
      </StorefrontProvider>
    </LanguageProvider>
  );
}

export default App;
