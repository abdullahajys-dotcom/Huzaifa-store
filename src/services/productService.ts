import { Product } from '../types';

const DB_CACHE_KEY = 'huzaifa_store_worldwide_db_v3';
const broadcastChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window 
  ? new BroadcastChannel('huzaifa_realtime_products_channel') 
  : null;

export class ProductService {
  private static subscribers: Set<(products: Product[]) => void> = new Set();
  private static pollingInterval: any = null;
  private static lastHash: string = '';

  /**
   * Subscribe to real-time product database updates worldwide.
   * Uses 2-second background polling from server API so all devices see new posts automatically.
   */
  static subscribeToChanges(callback: (products: Product[]) => void): () => void {
    this.subscribers.add(callback);

    // Start background real-time sync loop if not already running
    if (!this.pollingInterval) {
      this.pollingInterval = setInterval(async () => {
        try {
          const freshProducts = await this.fetchFromServer();
          const currentHash = JSON.stringify(freshProducts.map(p => ({ id: p.id, price: p.final_price, name: p.name, hidden: p.is_hidden, qty: p.quantity_available })));
          
          if (currentHash !== this.lastHash) {
            this.lastHash = currentHash;
            this.notifySubscribers(freshProducts);
          }
        } catch (err) {
          // silent background poll failure
        }
      }, 2000);
    }

    // Listen to cross-tab BroadcastChannel for immediate local tab sync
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
      if (this.subscribers.size === 0 && this.pollingInterval) {
        clearInterval(this.pollingInterval);
        this.pollingInterval = null;
      }
    };
  }

  private static notifySubscribers(products: Product[]) {
    this.subscribers.forEach(cb => cb(products));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('huzaifa_products_updated', { detail: products }));
    }
  }

  /**
   * Private helper to fetch products directly from backend server API.
   */
  private static async fetchFromServer(): Promise<Product[]> {
    try {
      const response = await fetch('/api/products', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        if (data.success && Array.isArray(data.products)) {
          const products: Product[] = data.products.map((item: any) => ({
            id: item.id,
            name: item.name,
            price: Number(item.price || 0),
            discount_percent: Number(item.discount_percent || 0),
            final_price: Number(item.final_price || item.price || 0),
            quantity_available: Number(item.quantity_available || 0),
            short_description: item.short_description || '',
            description: item.description || '',
            features: Array.isArray(item.features) ? item.features : [],
            specifications: typeof item.specifications === 'object' ? item.specifications : {},
            image_url: item.image_url || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
            category: item.category || 'General',
            is_featured: Boolean(item.is_featured),
            is_hidden: Boolean(item.is_hidden),
            created_at: item.created_at || new Date().toISOString()
          }));

          localStorage.setItem(DB_CACHE_KEY, JSON.stringify(products));
          return products;
        }
      }
    } catch (err) {
      console.warn('Server fetch error:', err);
    }

    // Fallback to local cache if offline or server restarting
    const cached = localStorage.getItem(DB_CACHE_KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        return [];
      }
    }

    return [];
  }

  /**
   * Fetch products from real-time worldwide server database.
   */
  static async getProducts(): Promise<Product[]> {
    return this.fetchFromServer();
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
   * Add a new product posted by admin worldwide.
   */
  static async addProduct(productData: Omit<Product, 'id' | 'created_at'>): Promise<Product> {
    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData)
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.product) {
          const freshList = await this.getProducts();
          await this.syncRealtime(freshList);
          return data.product;
        }
      }
    } catch (err) {
      console.error('Error sending product to server:', err);
    }

    // Local fallback creation if network fails
    const finalPrice = Math.round(productData.price * (1 - (productData.discount_percent || 0) / 100));
    const newProduct: Product = {
      ...productData,
      id: `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      final_price: finalPrice,
      created_at: new Date().toISOString()
    };

    const current = await this.getProducts();
    const updated = [newProduct, ...current];
    await this.syncRealtime(updated);
    return newProduct;
  }

  /**
   * Edit an existing admin product worldwide.
   */
  static async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.product) {
          const freshList = await this.getProducts();
          await this.syncRealtime(freshList);
          return data.product;
        }
      }
    } catch (err) {
      console.error('Error updating product on server:', err);
    }

    // Local fallback update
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

    current[index] = updatedProduct;
    await this.syncRealtime(current);
    return updatedProduct;
  }

  /**
   * Delete an admin product worldwide.
   */
  static async deleteProduct(id: string): Promise<boolean> {
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        const freshList = await this.getProducts();
        await this.syncRealtime(freshList);
        return true;
      }
    } catch (err) {
      console.error('Error deleting product on server:', err);
    }

    // Local fallback delete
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
