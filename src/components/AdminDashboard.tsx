import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Settings, 
  LogOut, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Eye, 
  EyeOff, 
  Copy, 
  Sparkles, 
  X, 
  Check, 
  Upload, 
  Tag, 
  AlertCircle,
  Database,
  CheckCircle2,
  List
} from 'lucide-react';
import { Product } from '../types';
import { Logo } from './Logo';
import { ImageCropperModal } from './ImageCropperModal';
import { uploadProductImage } from '../lib/supabase';
import { isFirebaseConfigured } from '../lib/firebase';

interface AdminDashboardProps {
  products: Product[];
  onAddProduct: (p: Omit<Product, 'id' | 'created_at'>) => Promise<void>;
  onUpdateProduct: (id: string, p: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onToggleVisibility: (id: string) => Promise<void>;
  onDuplicateProduct: (id: string) => Promise<void>;
  onLogout: () => void;
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onToggleVisibility,
  onDuplicateProduct,
  onLogout,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'orders' | 'settings'>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Product Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  // Form Fields State
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState<number>(0);
  const [formDiscount, setFormDiscount] = useState<number>(0);
  const [formQuantity, setFormQuantity] = useState<number>(15);
  const [formCategory, setFormCategory] = useState('Electronics');
  const [formShortDesc, setFormShortDesc] = useState('');
  const [formFullDesc, setFormFullDesc] = useState('');
  const [formFeatures, setFormFeatures] = useState('');
  const [formSpecs, setFormSpecs] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formIsFeatured, setFormIsFeatured] = useState(false);
  const [formIsHidden, setFormIsHidden] = useState(false);

  // Image Cropper State
  const [cropperRawSrc, setCropperRawSrc] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Stat metrics calculations
  const totalProducts = products.length;
  const discountProducts = products.filter(p => p.discount_percent > 0).length;
  const availableProducts = products.filter(p => p.quantity_available > 0).length;
  const outOfStockProducts = products.filter(p => p.quantity_available <= 0).length;
  const featuredCount = products.filter(p => p.is_featured).length;

  // Filtered product list for table search
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Final Price Auto Calculation
  const calculatedFinalPrice = Math.round(formPrice * (1 - (formDiscount || 0) / 100));

  const handleOpenAddModal = () => {
    setEditingProductId(null);
    setFormName('');
    setFormPrice(2999);
    setFormDiscount(15);
    setFormQuantity(15);
    setFormCategory('Electronics');
    setFormShortDesc('');
    setFormFullDesc('');
    setFormFeatures('Fast Bluetooth connection\nLong battery life\nHigh fidelity sound');
    setFormSpecs('Warranty: 6 Months\nColor: Black\nCompatibility: All Devices');
    setFormImageUrl('https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80');
    setFormIsFeatured(false);
    setFormIsHidden(false);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: Product) => {
    setEditingProductId(p.id);
    setFormName(p.name);
    setFormPrice(p.price);
    setFormDiscount(p.discount_percent);
    setFormQuantity(p.quantity_available);
    setFormCategory(p.category);
    setFormShortDesc(p.short_description);
    setFormFullDesc(p.description);
    setFormFeatures(p.features ? p.features.join('\n') : '');
    setFormSpecs(
      p.specifications 
        ? Object.entries(p.specifications).map(([k, v]) => `${k}: ${v}`).join('\n')
        : ''
    );
    setFormImageUrl(p.image_url);
    setFormIsFeatured(p.is_featured);
    setFormIsHidden(p.is_hidden);
    setIsModalOpen(true);
  };

  // Image File Upload Trigger
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setCropperRawSrc(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = async (croppedDataUrl: string) => {
    setCropperRawSrc(null);
    setIsSaving(true);
    try {
      // Upload to Supabase Storage or get URL
      const finalUrl = await uploadProductImage(croppedDataUrl, formName.replace(/\s+/g, '_') || 'prod');
      setFormImageUrl(finalUrl);
    } catch (err) {
      console.warn('Image save error:', err);
      setFormImageUrl(croppedDataUrl);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    setIsSaving(true);

    // Parse features array
    const featuresList = formFeatures
      .split('\n')
      .map(f => f.trim())
      .filter(Boolean);

    // Parse specs dictionary
    const specsObj: Record<string, string> = {};
    formSpecs.split('\n').forEach(line => {
      const parts = line.split(':');
      if (parts.length >= 2) {
        specsObj[parts[0].trim()] = parts.slice(1).join(':').trim();
      }
    });

    try {
      if (editingProductId) {
        await onUpdateProduct(editingProductId, {
          name: formName,
          price: Number(formPrice),
          discount_percent: Number(formDiscount),
          final_price: calculatedFinalPrice,
          quantity_available: Number(formQuantity),
          category: formCategory,
          short_description: formShortDesc,
          description: formFullDesc,
          features: featuresList,
          specifications: specsObj,
          image_url: formImageUrl,
          is_featured: formIsFeatured,
          is_hidden: formIsHidden
        });
      } else {
        await onAddProduct({
          name: formName,
          price: Number(formPrice),
          discount_percent: Number(formDiscount),
          final_price: calculatedFinalPrice,
          quantity_available: Number(formQuantity),
          category: formCategory,
          short_description: formShortDesc,
          description: formFullDesc,
          features: featuresList,
          specifications: specsObj,
          image_url: formImageUrl,
          is_featured: formIsFeatured,
          is_hidden: formIsHidden
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error('Save product error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-100 flex flex-col md:flex-row overflow-hidden font-sans">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col justify-between shrink-0 border-r border-slate-800">
        <div>
          {/* Logo Bar */}
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <Logo size="md" />
            <button
              onClick={onClose}
              className="md:hidden p-2 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1.5 text-xs font-bold">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard Overview</span>
            </button>

            <button
              onClick={() => setActiveTab('products')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${
                activeTab === 'products'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <div className="flex items-center gap-3">
                <Package className="w-4 h-4" />
                <span>Product Catalog</span>
              </div>
              <span className="bg-slate-800 text-emerald-400 px-2 py-0.5 rounded-full text-[10px]">
                {totalProducts}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${
                activeTab === 'orders'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingCart className="w-4 h-4" />
                <span>Orders (Future Ready)</span>
              </div>
              <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 px-1.5 py-0.5 rounded-md text-[9px]">
                WhatsApp Log
              </span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${
                activeTab === 'settings'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Store Settings</span>
            </button>
          </nav>
        </div>

        {/* Bottom Logout & Sync Status */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="p-3 bg-slate-800/80 rounded-2xl border border-slate-700/60 text-[11px] space-y-1">
            <div className="flex items-center justify-between font-bold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                Database State:
              </span>
              <span className="text-emerald-400">
                {isFirebaseConfigured ? 'Firebase Firestore (Live)' : 'Realtime DB Engine'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              {isFirebaseConfigured 
                ? 'Connected to Firebase Firestore cloud database.' 
                : 'Using cached storage engine.'}
            </p>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-3 bg-red-950/80 hover:bg-red-900 border border-red-800/60 text-red-200 rounded-2xl text-xs font-extrabold transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-50">
        
        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {activeTab === 'dashboard' && 'Control Dashboard'}
              {activeTab === 'products' && 'Manage Product Inventory'}
              {activeTab === 'orders' && 'WhatsApp Order Enquiries'}
              {activeTab === 'settings' && 'Store Configuration'}
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Huzaifa Store Portal • Logged in as <strong className="text-slate-800">huzaifa123</strong>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-5 py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold rounded-2xl shadow-md shadow-emerald-900/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-3 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold rounded-2xl transition-all"
            >
              Exit to Store
            </button>
          </div>
        </div>

        {/* TAB 1: DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Stat Cards Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Total Products */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Total Products</span>
                  <Package className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-3xl font-black text-slate-900">{totalProducts}</div>
                <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> {featuredCount} Featured Items
                </div>
              </div>

              {/* Discount Products */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>On Discount</span>
                  <Tag className="w-4 h-4 text-red-500" />
                </div>
                <div className="text-3xl font-black text-slate-900">{discountProducts}</div>
                <div className="text-[11px] text-red-600 font-semibold">Active deals</div>
              </div>

              {/* Available Stock */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Available Products</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-3xl font-black text-slate-900">{availableProducts}</div>
                <div className="text-[11px] text-emerald-600 font-semibold">Ready for dispatch</div>
              </div>

              {/* Out of Stock */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Out Of Stock</span>
                  <AlertCircle className="w-4 h-4 text-orange-500" />
                </div>
                <div className="text-3xl font-black text-slate-900">{outOfStockProducts}</div>
                <div className="text-[11px] text-orange-600 font-semibold">Needs restock</div>
              </div>

            </div>

            {/* Quick Recent Products Table */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-slate-900">Latest Added Products</h3>
                <button
                  onClick={() => setActiveTab('products')}
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  View All Products →
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="pb-3">Product</th>
                      <th className="pb-3">Category</th>
                      <th className="pb-3">Price</th>
                      <th className="pb-3">Stock</th>
                      <th className="pb-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {products.slice(0, 5).map(p => (
                      <tr key={p.id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 flex items-center gap-3">
                          <img src={p.image_url} alt="" className="w-10 h-10 rounded-xl object-cover" />
                          <div>
                            <div className="font-bold text-slate-900">{p.name}</div>
                            <div className="text-[10px] text-slate-400">ID: {p.id}</div>
                          </div>
                        </td>
                        <td className="py-3.5 font-bold text-slate-600">{p.category}</td>
                        <td className="py-3.5 font-black text-emerald-700">₨ {p.final_price.toLocaleString()} PKR</td>
                        <td className="py-3.5">
                          <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                            p.quantity_available > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {p.quantity_available > 0 ? `${p.quantity_available} Left` : 'Out of Stock'}
                          </span>
                        </td>
                        <td className="py-3.5">
                          <button
                            onClick={() => handleOpenEditModal(p)}
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS CRUD MANAGEMENT */}
        {(activeTab === 'products' || activeTab === 'dashboard') && activeTab === 'products' && (
          <div className="space-y-6">
            
            {/* Search Bar & Stats Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-200/80 shadow-2xs">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span>Total Items: <strong>{filteredProducts.length}</strong></span>
              </div>
            </div>

            {/* Products Data Table */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-extrabold uppercase tracking-wider">
                    <tr>
                      <th className="p-4">Image & Product Name</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Original Price</th>
                      <th className="p-4">Discount %</th>
                      <th className="p-4">Final Price</th>
                      <th className="p-4">Stock</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredProducts.map(p => (
                      <tr key={p.id} className={`hover:bg-slate-50/80 ${p.is_hidden ? 'opacity-60 bg-slate-50/50' : ''}`}>
                        <td className="p-4 flex items-center gap-3">
                          <img src={p.image_url} alt="" className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-slate-200" />
                          <div>
                            <div className="font-extrabold text-slate-900 text-sm">{p.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{p.id}</div>
                          </div>
                        </td>

                        <td className="p-4 font-bold text-slate-700">{p.category}</td>
                        <td className="p-4 text-slate-500 font-semibold">₨ {p.price.toLocaleString()}</td>
                        <td className="p-4 font-black text-red-600">{p.discount_percent}%</td>
                        <td className="p-4 font-black text-emerald-700 text-sm">₨ {p.final_price.toLocaleString()} PKR</td>

                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                            p.quantity_available > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {p.quantity_available > 0 ? `${p.quantity_available} Left` : 'Out Of Stock'}
                          </span>
                        </td>

                        <td className="p-4">
                          <div className="flex items-center gap-1.5">
                            {p.is_hidden ? (
                              <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-600 text-[10px] font-bold">Hidden</span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">Visible</span>
                            )}
                            {p.is_featured && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold flex items-center gap-1">
                                <Sparkles className="w-3 h-3" /> Hero
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* Toggle Hide/Show */}
                            <button
                              onClick={() => onToggleVisibility(p.id)}
                              className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl"
                              title={p.is_hidden ? 'Show Product' : 'Hide Product'}
                            >
                              {p.is_hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>

                            {/* Duplicate */}
                            <button
                              onClick={() => onDuplicateProduct(p.id)}
                              className="p-2 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-xl"
                              title="Duplicate Product"
                            >
                              <Copy className="w-4 h-4" />
                            </button>

                            {/* Edit */}
                            <button
                              onClick={() => handleOpenEditModal(p)}
                              className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl"
                              title="Edit Product"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => {
                                if (confirm(`Are you sure you want to delete "${p.name}"?`)) {
                                  onDeleteProduct(p.id);
                                }
                              }}
                              className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-xl"
                              title="Delete Product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: ORDERS READY */}
        {activeTab === 'orders' && (
          <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-100 text-emerald-800 rounded-2xl">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Direct WhatsApp Orders</h3>
                <p className="text-xs text-slate-500">Every customer click on "Buy on WhatsApp" directs to +92 315 8905707.</p>
              </div>
            </div>

            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs font-medium text-slate-700">
              <p className="font-bold text-slate-900 text-sm">How WhatsApp Order Flow Works:</p>
              <ul className="list-disc list-inside space-y-1.5 text-slate-600">
                <li>Customers click <strong>Buy on WhatsApp</strong> directly on any product card.</li>
                <li>WhatsApp app or web opens automatically with pre-filled order text containing Product Name and PKR Price.</li>
                <li>You receive their order message directly on your mobile line: <strong>+92 315 8905707</strong>.</li>
              </ul>
            </div>
          </div>
        )}

        {/* TAB 4: SETTINGS */}
        {activeTab === 'settings' && (
          <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6 max-w-2xl">
            <h3 className="text-xl font-extrabold text-slate-900">Store & Developer Details</h3>

            <div className="space-y-4 text-xs font-semibold text-slate-700">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">Store Name</div>
                <div className="text-base font-extrabold text-slate-900">Huzaifa Store</div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">Official WhatsApp Line</div>
                <div className="text-base font-extrabold text-emerald-700">+92 315 8905707</div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">Developer Email</div>
                <div className="text-base font-extrabold text-slate-900">abdullahajys@gmail.com</div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">Platform Credit</div>
                <div className="text-sm font-bold text-slate-800">Powered By NextBD • Yousafzai Developer</div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 my-8 space-y-6 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  {editingProductId ? 'Edit Product Details' : 'Add New Product to Inventory'}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingProductId ? 'Modify pricing, images, features, or stock count.' : 'Fill in the fields below to publish a new product.'}
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-6 text-xs font-bold text-slate-700">
              
              {/* Product Image Box & Upload */}
              <div className="space-y-2">
                <label className="block text-slate-800 font-extrabold">Product Image</label>
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <img
                    src={formImageUrl || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80'}
                    alt="Preview"
                    className="w-24 h-24 rounded-2xl object-cover border border-slate-200 shadow-2xs"
                  />
                  <div className="space-y-2 flex-1 w-full">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-2xs">
                        <Upload className="w-4 h-4" />
                        <span>Upload & Edit Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={formImageUrl}
                      onChange={(e) => setFormImageUrl(e.target.value)}
                      placeholder="Or paste image URL directly"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-normal"
                    />
                  </div>
                </div>
              </div>

              {/* Basic Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label>Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Wireless Smart Earbuds"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label>Category</label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="e.g. Electronics, Fashion, Smartwatches"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  />
                </div>
              </div>

              {/* Pricing & Stock Row */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100">
                <div className="space-y-1">
                  <label>Price (PKR) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label>Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formDiscount}
                    onChange={(e) => setFormDiscount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label>Final Price Auto</label>
                  <div className="px-3 py-2 bg-emerald-700 text-white rounded-xl font-black text-sm">
                    ₨ {calculatedFinalPrice.toLocaleString()} PKR
                  </div>
                </div>

                <div className="space-y-1">
                  <label>Quantity Available *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold"
                  />
                  <span className="text-[10px] text-slate-500 font-normal">
                    {formQuantity <= 0 ? 'Will show Out Of Stock' : `${formQuantity} Pieces Left`}
                  </span>
                </div>
              </div>

              {/* Short & Full Description */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label>Short Description (Card Subtitle)</label>
                  <input
                    type="text"
                    value={formShortDesc}
                    onChange={(e) => setFormShortDesc(e.target.value)}
                    placeholder="Brief 1-line overview"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label>Full Description (Expanded View)</label>
                  <textarea
                    rows={3}
                    value={formFullDesc}
                    onChange={(e) => setFormFullDesc(e.target.value)}
                    placeholder="Detailed information about the product..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  />
                </div>
              </div>

              {/* Features & Specs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label>Key Features (1 per line)</label>
                  <textarea
                    rows={3}
                    value={formFeatures}
                    onChange={(e) => setFormFeatures(e.target.value)}
                    placeholder="Feature 1&#10;Feature 2"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-normal"
                  />
                </div>

                <div className="space-y-1">
                  <label>Specifications (Key: Value per line)</label>
                  <textarea
                    rows={3}
                    value={formSpecs}
                    onChange={(e) => setFormSpecs(e.target.value)}
                    placeholder="Warranty: 6 Months&#10;Material: Leather"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-normal"
                  />
                </div>
              </div>

              {/* Options Checkboxes */}
              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsFeatured}
                    onChange={(e) => setFormIsFeatured(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>Feature in Top Banner Hero Carousel</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsHidden}
                    onChange={(e) => setFormIsHidden(e.target.checked)}
                    className="w-4 h-4 accent-red-600 rounded"
                  />
                  <span>Hide Product from Store Visitors</span>
                </label>
              </div>

              {/* Submit Row */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-7 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl shadow-md"
                >
                  {isSaving ? 'Saving...' : 'Save Product'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Image Cropper Modal */}
      {cropperRawSrc && (
        <ImageCropperModal
          imageSrc={cropperRawSrc}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropperRawSrc(null)}
        />
      )}

    </div>
  );
};
