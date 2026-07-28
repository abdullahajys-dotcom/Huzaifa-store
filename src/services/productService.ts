import { Product } from '../types';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy 
} from 'firebase/firestore';

const DB_CACHE_KEY = 'huzaifa_store_worldwide_db_v4';
const broadcastChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window 
  ? new BroadcastChannel('huzaifa_realtime_products_channel') 
  : null;

export class ProductService {
  private static subscribers: Set<(products: Product[]) => void> = new Set();
  private static unsubscribeFirestore: (() => void) | null = null;
  private static pollingInterval: any = null;
  private static lastHash: string = '';

  /**
   * Subscribe to real-time product database updates worldwide.
   * Listens directly to Firebase Firestore onSnapshot so all devices receive posts instantly!
   */
  static subscribeToChanges(callback: (products: Product[]) => void): () => void {
    this.subscribers.add(callback);

    // Initialize Firebase Firestore real-time listener
    if (!this.unsubscribeFirestore && isFirebaseConfigured && db) {
      try {
        const q = query(collection(db, 'products'), orderBy('created_at', 'desc'));
        this.unsubscribeFirestore = onSnapshot(q, (snapshot) => {
          const freshProducts: Product[] = [];
          snapshot.forEach((docSnapshot) => {
            const data = docSnapshot.data();
            freshProducts.push({
              id: docSnapshot.id,
              name: data.name || '',
              price: Number(data.price || 0),
              discount_percent: Number(data.discount_percent || 0),
              final_price: Number(data.final_price || data.price || 0),
              quantity_available: Number(data.quantity_available || 0),
              short_description: data.short_description || '',
              description: data.description || '',
              features: Array.isArray(data.features) ? data.features : [],
              specifications: typeof data.specifications === 'object' ? data.specifications : {},
              image_url: data.image_url || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
              category: data.category || 'General',
              is_featured: Boolean(data.is_featured),
              is_hidden: Boolean(data.is_hidden),
              created_at: data.created_at || new Date().toISOString()
            });
          });

          localStorage.setItem(DB_CACHE_KEY, JSON.stringify(freshProducts));
          this.notifySubscribers(freshProducts);
        }, (err) => {
          console.warn('Firebase Firestore onSnapshot error:', err);
        });
      } catch (err) {
        console.warn('Error setting up Firebase onSnapshot:', err);
      }
    }

    // Backup polling loop from server API to ensure guaranteed sync
    if (!this.pollingInterval) {
      this.pollingInterval = setInterval(async () => {
        try {
          const freshProducts = await this.getProducts();
          const currentHash = JSON.stringify(freshProducts.map(p => ({ id: p.id, price: p.final_price, name: p.name, hidden: p.is_hidden, qty: p.quantity_available })));
          
          if (currentHash !== this.lastHash) {
            this.lastHash = currentHash;
            this.notifySubscribers(freshProducts);
          }
        } catch (err) {
          // silent sync
        }
      }, 3000);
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
      if (this.subscribers.size === 0) {
        if (this.unsubscribeFirestore) {
          this.unsubscribeFirestore();
          this.unsubscribeFirestore = null;
        }
        if (this.pollingInterval) {
          clearInterval(this.pollingInterval);
          this.pollingInterval = null;
        }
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
   * Fetch products directly from Firebase Firestore, server API, or local storage.
   */
  static async getProducts(): Promise<Product[]> {
    // 1. Try Firebase Firestore
    if (isFirebaseConfigured && db) {
      try {
        const q = query(collection(db, 'products'), orderBy('created_at', 'desc'));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const products: Product[] = [];
          querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            products.push({
              id: docSnap.id,
              name: data.name || '',
              price: Number(data.price || 0),
              discount_percent: Number(data.discount_percent || 0),
              final_price: Number(data.final_price || data.price || 0),
              quantity_available: Number(data.quantity_available || 0),
              short_description: data.short_description || '',
              description: data.description || '',
              features: Array.isArray(data.features) ? data.features : [],
              specifications: typeof data.specifications === 'object' ? data.specifications : {},
              image_url: data.image_url || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
              category: data.category || 'General',
              is_featured: Boolean(data.is_featured),
              is_hidden: Boolean(data.is_hidden),
              created_at: data.created_at || new Date().toISOString()
            });
          });

          localStorage.setItem(DB_CACHE_KEY, JSON.stringify(products));
          return products;
        }
      } catch (err) {
        console.warn('Firebase getDocs failed, trying server endpoint:', err);
      }
    }

    // 2. Try Server Express API Endpoint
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

    // 3. Fallback to cached local storage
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
   * Add a new product posted by admin worldwide to Firebase Firestore & Server API.
   */
  static async addProduct(productData: Omit<Product, 'id' | 'created_at'>): Promise<Product> {
    const productId = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const finalPrice = Math.round(productData.price * (1 - (productData.discount_percent || 0) / 100));
    
    const newProduct: Product = {
      ...productData,
      id: productId,
      final_price: finalPrice,
      created_at: new Date().toISOString()
    };

    // 1. Save to Firebase Firestore
    if (isFirebaseConfigured && db) {
      try {
        const docRef = doc(db, 'products', productId);
        await setDoc(docRef, { ...newProduct });
        console.log('[Firebase] Saved new product to Firestore:', productId);
      } catch (err) {
        console.error('Firebase setDoc error:', err);
      }
    }

    // 2. Save to Server Express API
    try {
      await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProduct)
      });
    } catch (err) {
      console.warn('Server sync error:', err);
    }

    const current = await this.getProducts();
    const updated = [newProduct, ...current.filter(p => p.id !== productId)];
    await this.syncRealtime(updated);
    return newProduct;
  }

  /**
   * Edit an existing admin product worldwide.
   */
  static async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    const current = await this.getProducts();
    const existing = current.find(p => p.id === id);
    if (!existing) return null;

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

    // 1. Update Firebase Firestore
    if (isFirebaseConfigured && db) {
      try {
        const docRef = doc(db, 'products', id);
        await updateDoc(docRef, { ...updatedProduct });
        console.log('[Firebase] Updated product in Firestore:', id);
      } catch (err) {
        console.error('Firebase updateDoc error:', err);
      }
    }

    // 2. Update Server Express API
    try {
      await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProduct)
      });
    } catch (err) {
      console.warn('Server sync error:', err);
    }

    const updatedList = current.map(p => p.id === id ? updatedProduct : p);
    await this.syncRealtime(updatedList);
    return updatedProduct;
  }

  /**
   * Delete an admin product worldwide.
   */
  static async deleteProduct(id: string): Promise<boolean> {
    // 1. Delete from Firebase Firestore
    if (isFirebaseConfigured && db) {
      try {
        const docRef = doc(db, 'products', id);
        await deleteDoc(docRef);
        console.log('[Firebase] Deleted product from Firestore:', id);
      } catch (err) {
        console.error('Firebase deleteDoc error:', err);
      }
    }

    // 2. Delete from Server Express API
    try {
      await fetch(`/api/products/${id}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.warn('Server sync error:', err);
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
