import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

// Enable JSON body parser with increased limit for base64 images
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Ensure persistent data directory and files exist
const DATA_DIR = path.join(process.cwd(), 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(PRODUCTS_FILE)) {
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify([], null, 2), 'utf-8');
}

// Serve uploaded image assets statically
app.use('/uploads', express.static(UPLOADS_DIR));

// Helper functions for file DB operations
function readProductsFromFile(): any[] {
  try {
    if (!fs.existsSync(PRODUCTS_FILE)) return [];
    const content = fs.readFileSync(PRODUCTS_FILE, 'utf-8');
    return JSON.parse(content || '[]');
  } catch (err) {
    console.error('Error reading products.json:', err);
    return [];
  }
}

function writeProductsToFile(products: any[]) {
  try {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing products.json:', err);
  }
}

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', serverTime: new Date().toISOString() });
});

// GET all products
app.get('/api/products', (req, res) => {
  const products = readProductsFromFile();
  res.json({ success: true, products });
});

// POST new product (Admin)
app.post('/api/products', (req, res) => {
  try {
    const productData = req.body;
    if (!productData || !productData.name) {
      return res.status(400).json({ error: 'Product name is required' });
    }

    const products = readProductsFromFile();
    const finalPrice = Math.round(Number(productData.price || 0) * (1 - (Number(productData.discount_percent) || 0) / 100));
    
    const newProduct = {
      ...productData,
      id: productData.id || `prod_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      price: Number(productData.price || 0),
      discount_percent: Number(productData.discount_percent || 0),
      final_price: finalPrice,
      quantity_available: Number(productData.quantity_available || 0),
      is_featured: Boolean(productData.is_featured),
      is_hidden: Boolean(productData.is_hidden),
      created_at: new Date().toISOString()
    };

    products.unshift(newProduct);
    writeProductsToFile(products);

    console.log(`[API] Added new product worldwide: ${newProduct.name} (${newProduct.id})`);
    res.status(201).json({ success: true, product: newProduct, products });
  } catch (err: any) {
    console.error('Error adding product:', err);
    res.status(500).json({ error: err.message || 'Server error adding product' });
  }
});

// PUT update product (Admin)
app.put('/api/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const products = readProductsFromFile();
    const index = products.findIndex((p: any) => p.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const existing = products[index];
    const price = updates.price !== undefined ? Number(updates.price) : existing.price;
    const discount = updates.discount_percent !== undefined ? Number(updates.discount_percent) : existing.discount_percent;
    const finalPrice = Math.round(price * (1 - discount / 100));

    const updatedProduct = {
      ...existing,
      ...updates,
      price,
      discount_percent: discount,
      final_price: finalPrice,
      quantity_available: updates.quantity_available !== undefined ? Number(updates.quantity_available) : existing.quantity_available,
      is_featured: updates.is_featured !== undefined ? Boolean(updates.is_featured) : existing.is_featured,
      is_hidden: updates.is_hidden !== undefined ? Boolean(updates.is_hidden) : existing.is_hidden
    };

    products[index] = updatedProduct;
    writeProductsToFile(products);

    console.log(`[API] Updated product worldwide: ${updatedProduct.name} (${id})`);
    res.json({ success: true, product: updatedProduct, products });
  } catch (err: any) {
    console.error('Error updating product:', err);
    res.status(500).json({ error: err.message || 'Server error updating product' });
  }
});

// DELETE product (Admin)
app.delete('/api/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    let products = readProductsFromFile();
    const initialCount = products.length;
    products = products.filter((p: any) => p.id !== id);

    if (products.length === initialCount) {
      return res.status(404).json({ error: 'Product not found' });
    }

    writeProductsToFile(products);
    console.log(`[API] Deleted product worldwide: ${id}`);
    res.json({ success: true, id, products });
  } catch (err: any) {
    console.error('Error deleting product:', err);
    res.status(500).json({ error: err.message || 'Server error deleting product' });
  }
});

// POST Image Upload Endpoint
app.post('/api/upload', (req, res) => {
  try {
    const { imageBase64, fileName } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'imageBase64 string is required' });
    }

    // Strip base64 metadata prefix if present
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    const cleanFileName = (fileName || 'img').replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueName = `${cleanFileName}_${Date.now()}.jpg`;
    const filePath = path.join(UPLOADS_DIR, uniqueName);

    fs.writeFileSync(filePath, buffer);
    const publicUrl = `/uploads/${uniqueName}`;

    console.log(`[API] Uploaded image asset: ${publicUrl}`);
    res.json({ success: true, url: publicUrl });
  } catch (err: any) {
    console.error('Error uploading image:', err);
    res.status(500).json({ error: err.message || 'Failed to save image' });
  }
});

// Integrate Vite Middleware for dev / static serve for production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Realtime Worldwide Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
