import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Sparkles, AlertCircle, Lock } from 'lucide-react';
import { Product, FilterCategory, SortOption, AdminSession } from './types';
import { ProductService } from './services/productService';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProductCard } from './components/ProductCard';
import { ProductFilters } from './components/ProductFilters';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminDashboard } from './components/AdminDashboard';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { LoadingScreen } from './components/LoadingScreen';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter & Search & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Admin Portal State
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() => {
    const saved = localStorage.getItem('huzaifa_admin_session');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  // Load products on boot and subscribe to real-time changes
  const loadProducts = async () => {
    try {
      const data = await ProductService.getProducts();
      setProducts(data);
    } catch (err) {
      console.error('Error loading products:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();

    // Subscribe to real-time database updates
    const unsubscribe = ProductService.subscribeToChanges((freshProducts) => {
      setProducts(freshProducts);
    });

    const handleUpdate = () => {
      loadProducts();
    };
    window.addEventListener('huzaifa_products_updated', handleUpdate);

    return () => {
      unsubscribe();
      window.removeEventListener('huzaifa_products_updated', handleUpdate);
    };
  }, []);

  // Login Authentication Actions
  const handleAdminLoginSuccess = (username: string) => {
    const session: AdminSession = {
      isLoggedIn: true,
      username,
      loginTime: new Date().toISOString()
    };
    setAdminSession(session);
    localStorage.setItem('huzaifa_admin_session', JSON.stringify(session));
    setIsAdminDashboardOpen(true);
  };

  const handleAdminLogout = () => {
    setAdminSession(null);
    localStorage.removeItem('huzaifa_admin_session');
    setIsAdminDashboardOpen(false);
  };

  const handleOpenAdminPortal = () => {
    if (adminSession?.isLoggedIn) {
      setIsAdminDashboardOpen(true);
    } else {
      setIsAdminModalOpen(true);
    }
  };

  // Product CRUD Handlers for Admin
  const handleAddProduct = async (p: Omit<Product, 'id' | 'created_at'>) => {
    await ProductService.addProduct(p);
    await loadProducts();
  };

  const handleUpdateProduct = async (id: string, updates: Partial<Product>) => {
    await ProductService.updateProduct(id, updates);
    await loadProducts();
  };

  const handleDeleteProduct = async (id: string) => {
    await ProductService.deleteProduct(id);
    await loadProducts();
  };

  const handleToggleVisibility = async (id: string) => {
    await ProductService.toggleVisibility(id);
    await loadProducts();
  };

  const handleDuplicateProduct = async (id: string) => {
    await ProductService.duplicateProduct(id);
    await loadProducts();
  };

  // Featured Products for Hero Section
  const featuredProducts = useMemo(() => {
    return products.filter(p => !p.is_hidden && p.is_featured);
  }, [products]);

  // Filtered & Sorted Products for Store View
  const processedProducts = useMemo(() => {
    let result = products.filter(p => !p.is_hidden); // Visitors only see unhidden items

    // Filter Category
    if (activeFilter === 'featured') {
      result = result.filter(p => p.is_featured);
    } else if (activeFilter === 'discount') {
      result = result.filter(p => p.discount_percent > 0);
    } else if (activeFilter === 'available') {
      result = result.filter(p => p.quantity_available > 0);
    } else if (activeFilter === 'out_of_stock') {
      result = result.filter(p => p.quantity_available <= 0);
    }

    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(p => 
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'price_low':
          return a.final_price - b.final_price;
        case 'price_high':
          return b.final_price - a.final_price;
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'name_desc':
          return b.name.localeCompare(a.name);
        default:
          return 0;
      }
    });

    return result;
  }, [products, activeFilter, searchQuery, sortBy]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 font-sans antialiased selection:bg-emerald-600 selection:text-white">
      
      {/* Sticky Glassmorphism Header */}
      <Header
        onOpenAdmin={handleOpenAdminPortal}
        adminSession={adminSession}
        onLogoutAdmin={handleAdminLogout}
        productCount={products.filter(p => !p.is_hidden).length}
      />

      {/* Hero Section with Auto Slider */}
      <HeroSection
        featuredProducts={featuredProducts}
        onShopNowClick={() => {
          const el = document.getElementById('products');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Main Store Catalog Container */}
      <main id="products" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Explore Products</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Our Products Collection
            </h2>
            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
              Select any product to view full details or click <strong className="text-emerald-700 font-bold">Buy on WhatsApp</strong> to order instantly.
            </p>
          </div>
        </div>

        {/* Filter, Search & Sort Bar */}
        <ProductFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          totalResults={processedProducts.length}
        />

        {/* Products Grid */}
        {processedProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6 sm:gap-8">
            <AnimatePresence>
              {processedProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-4 max-w-md mx-auto shadow-xs">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">
                {products.length === 0 ? 'No Admin Products Posted Yet' : 'No Products Found'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {products.length === 0 
                  ? 'All demo products have been removed. Log in as admin to publish new products.'
                  : 'Try adjusting your search query or reset filter category.'}
              </p>
            </div>
            {products.length === 0 ? (
              <button
                onClick={handleOpenAdminPortal}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Login & Add Product</span>
              </button>
            ) : (
              <button
                onClick={() => { setSearchQuery(''); setActiveFilter('all'); }}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}

      </main>

      {/* Floating WhatsApp Button */}
      <FloatingWhatsApp />

      {/* Footer */}
      <Footer />

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onLoginSuccess={handleAdminLoginSuccess}
      />

      {/* Admin Dashboard Drawer/Modal */}
      {isAdminDashboardOpen && adminSession?.isLoggedIn && (
        <AdminDashboard
          products={products}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onToggleVisibility={handleToggleVisibility}
          onDuplicateProduct={handleDuplicateProduct}
          onLogout={handleAdminLogout}
          onClose={() => setIsAdminDashboardOpen(false)}
        />
      )}

    </div>
  );
}
