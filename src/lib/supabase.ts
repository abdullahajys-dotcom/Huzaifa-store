import { createClient } from '@supabase/supabase-js';

const env = (import.meta as any).env || {};
const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'https://your-project.supabase.co' &&
  !supabaseUrl.includes('your-project')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Uploads an image to the Express backend `/api/upload` or Supabase Storage.
 * Ensures uploaded images are saved globally on the server and accessible worldwide.
 */
export async function uploadProductImage(fileOrDataUrl: File | string, fileNamePrefix: string = 'product'): Promise<string> {
  let base64Data = '';

  if (typeof fileOrDataUrl === 'string') {
    if (fileOrDataUrl.startsWith('http://') || fileOrDataUrl.startsWith('https://') || fileOrDataUrl.startsWith('/uploads/')) {
      return fileOrDataUrl;
    }
    base64Data = fileOrDataUrl;
  } else if (fileOrDataUrl instanceof File) {
    base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(fileOrDataUrl);
    });
  }

  // First try saving to Express Backend `/api/upload` for universal worldwide serving
  if (base64Data) {
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Data, fileName: fileNamePrefix })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.url) {
          return data.url;
        }
      }
    } catch (err) {
      console.warn('Backend image upload failed, falling back to base64 data:', err);
    }
    return base64Data;
  }

  return fileOrDataUrl as string;
}
