import { Product } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const DB_CACHE_KEY = 'huzaifa_store_realtime_db_v2';
const broadcastChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window 
  ? new BroadcastChannel('huzaifa_realtime_products_channel') 
  : null;

export class ProductService {
  private static subscribers: Set<(products: Product[]) => void> = new Set();
  private static realtimeChannelInitialized = false;

  /**
   * Subscribe to real-time product database updates.
   */
  static subscribeToChanges(callback: (products: Product[]) => void): () => void {
    this.subscribers.add(callback);

    // Initialize Supabase realtime channel once
    if (!this.realtimeChannelInitialized && isSupabaseConfigured && supabase) {
      this.realtimeChannelInitialized = true;
      try {
        supabase
          .channel('public:products')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, async () => {
            const freshProducts = await this.getProducts();
            this.notifySubscribers(freshProducts);
          })
          .subscribe();
      } catch (err) {
        console.warn('Supabase Realtime subscription error:', err);
      }
    }

    // Listen to cross-tab BroadcastChannel for instant local real-time sync
    if (broadcastChannel) {
      broadcastChannel.onmessage = async (event) => {
        if (event.data?.type === 'PRODUCTS_UPDATED') {
          const freshProducts = await this.getProducts();
          this.notifySubscribers(freshProducts);
        }
      };
    }

    return () => {
      this.subscribers.delete(callback);
    };
  }

  private static notifySubscribers(products: Product[]) {
    this.subscribers.forEach(cb => cb(products));
    window.dispatchEvent(new Event('huzaifa_products_updated'));
  }

  /**
   * Fetch products from real-time database or persistent cache.
   * Only returns admin-posted products.
   */
  static async getProducts(): Promise<Product[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data) {
          const formattedProducts: Product[] = data.map((item: any) => ({
            id: item.id,
            name: item.name,
            price: Number(item.price),
            discount_percent: Number(item.discount_percent || 0),
            final_price: Number(item.final_price || item.price),
            quantity_available: Number(item.quantity_available || 0),
            short_description: item.short_description || '',
            description: item.description || '',
            features: Array.isArray(item.features) ? item.features : (typeof item.features === 'string' ? JSON.parse(item.features) : []),
            specifications: typeof item.specifications === 'object' ? item.specifications : (typeof item.specifications === 'string' ? JSON.parse(item.specifications) : {}),
            image_url: item.image_url || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
            category: item.category || 'General',
            is_featured: Boolean(item.is_featured),
            is_hidden: Boolean(item.is_hidden),
            created_at: item.created_at || new Date().toISOString()
          }));

          localStorage.setItem(DB_CACHE_KEY, JSON.stringify(formattedProducts));
          return formattedProducts;
        }
      } catch (err) {
        console.warn('Supabase fetch error:', err);
      }
    }

    // Fallback to real-time database memory/storage
    const cached = localStorage.getItem(DB_CACHE_KEY);
    if (cached) {
      try {
        const items: Product[] = JSON.parse(cached);
        // Filter out legacy hardcoded demo items if any existed previously
        const adminOnlyItems = items.filter(p => !p.id.startsWith('prod-1') && !p.id.startsWith('prod-2') && !p.id.startsWith('prod-3') && !p.id.startsWith('prod-4') && !p.id.startsWith('prod-5') && !p.id.startsWith('prod-6'));
        return adminOnlyItems;
      } catch {
        // invalid cache
      }
    }

    return [];
  }

  /**
   * Broadcast database changes across active sessions.
   */
  private static async syncRealtime(products: Product[]) {
    localStorage.setItem(DB_CACHE_KEY, JSON.stringify(products));
    if (broadcastChannel) {
      broadcastChannel.postMessage({ type: 'PRODUCTS_UPDATED' });
    }
    this.notifySubscribers(products);
  }

  /**
   * Add a new product posted by admin.
   */
  static async addProduct(productData: Omit<Product, 'id' | 'created_at'>): Promise<Product> {
    const finalPrice = Math.round(productData.price * (1 - (productData.discount_percent || 0) / 100));
    const newProduct: Product = {
      ...productData,
      id: `admin_post_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      final_price: finalPrice,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('products').insert([{
          id: newProduct.id,
          name: newProduct.name,
          price: newProduct.price,
          discount_percent: newProduct.discount_percent,
          final_price: newProduct.final_price,
          quantity_available: newProduct.quantity_available,
          short_description: newProduct.short_description,
          description: newProduct.description,
          features: newProduct.features,
          specifications: newProduct.specifications,
          image_url: newProduct.image_url,
          category: newProduct.category,
          is_featured: newProduct.is_featured,
          is_hidden: newProduct.is_hidden,
          created_at: newProduct.created_at
        }]);

        if (error) console.warn('Supabase insert error:', error.message);
      } catch (err) {
        console.warn('Supabase add error:', err);
      }
    }

    const current = await this.getProducts();
    const updated = [newProduct, ...current];
    await this.syncRealtime(updated);
    return newProduct;
  }

  /**
   * Edit an existing admin product.
   */
  static async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    const current = await this.getProducts();
    const index = current.findIndex(p => p.id === id);
    if (index === -1) return null;

    const existing = current[index];
    const price = updates.price !== undefined ? updates.price : existing.price;
    const discount = updates.discount_percent !== undefined ? updates.discount_percent : existing.discount_percent;
    const finalPrice = Math.round(price * (1 - discount / 100));

    const updatedProduct: Product = {
      ...existing,
      ...updates,
      price,
      discount_percent: discount,
      final_price: finalPrice
    };

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('products').update({
          name: updatedProduct.name,
          price: updatedProduct.price,
          discount_percent: updatedProduct.discount_percent,
          final_price: updatedProduct.final_price,
          quantity_available: updatedProduct.quantity_available,
          short_description: updatedProduct.short_description,
          description: updatedProduct.description,
          features: updatedProduct.features,
          specifications: updatedProduct.specifications,
          image_url: updatedProduct.image_url,
          category: updatedProduct.category,
          is_featured: updatedProduct.is_featured,
          is_hidden: updatedProduct.is_hidden
        }).eq('id', id);
      } catch (err) {
        console.warn('Supabase update error:', err);
      }
    }

    current[index] = updatedProduct;
    await this.syncRealtime(current);
    return updatedProduct;
  }

  /**
   * Delete an admin product.
   */
  static async deleteProduct(id: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('products').delete().eq('id', id);
      } catch (err) {
        console.warn('Supabase delete error:', err);
      }
    }

    const current = await this.getProducts();
    const filtered = current.filter(p => p.id !== id);
    await this.syncRealtime(filtered);
    return true;
  }

  /**
   * Toggle visibility (Hide / Show product).
   */
  static async toggleVisibility(id: string): Promise<Product | null> {
    const current = await this.getProducts();
    const product = current.find(p => p.id === id);
    if (!product) return null;

    return this.updateProduct(id, { is_hidden: !product.is_hidden });
  }

  /**
   * Duplicate an admin product.
   */
  static async duplicateProduct(id: string): Promise<Product | null> {
    const current = await this.getProducts();
    const original = current.find(p => p.id === id);
    if (!original) return null;

    const { id: _, created_at: __, ...rest } = original;
    return this.addProduct({
      ...rest,
      name: `${rest.name} (Copy)`
    });
  }
}
