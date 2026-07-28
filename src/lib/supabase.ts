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
 * Uploads a base64 or blob file to Supabase Storage bucket 'product-images'.
 * If Supabase is not configured or fails, returns the base64 / blob URL directly.
 */
export async function uploadProductImage(fileOrDataUrl: File | string, fileNamePrefix: string = 'product'): Promise<string> {
  if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:')) {
    // If Supabase is configured, convert base64 to blob and upload
    if (isSupabaseConfigured && supabase) {
      try {
        const response = await fetch(fileOrDataUrl);
        const blob = await response.blob();
        const ext = blob.type.split('/')[1] || 'jpeg';
        const filePath = `products/${fileNamePrefix}_${Date.now()}.${ext}`;

        const { error } = await supabase.storage
          .from('product-images')
          .upload(filePath, blob, {
            contentType: blob.type,
            upsert: true,
          });

        if (error) {
          console.warn('Supabase storage upload error, fallback to data URL:', error.message);
          return fileOrDataUrl;
        }

        const { data: publicUrlData } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);

        return publicUrlData.publicUrl;
      } catch (err) {
        console.warn('Storage upload error:', err);
        return fileOrDataUrl;
      }
    }
    return fileOrDataUrl;
  }

  if (fileOrDataUrl instanceof File) {
    if (isSupabaseConfigured && supabase) {
      try {
        const ext = fileOrDataUrl.name.split('.').pop() || 'jpg';
        const filePath = `products/${fileNamePrefix}_${Date.now()}.${ext}`;

        const { error } = await supabase.storage
          .from('product-images')
          .upload(filePath, fileOrDataUrl, {
            contentType: fileOrDataUrl.type,
            upsert: true,
          });

        if (!error) {
          const { data: publicUrlData } = supabase.storage
            .from('product-images')
            .getPublicUrl(filePath);
          return publicUrlData.publicUrl;
        }
      } catch (err) {
        console.warn('Supabase file upload error:', err);
      }
    }

    // Fallback: convert file to Base64 Data URL
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(fileOrDataUrl);
    });
  }

  return fileOrDataUrl;
}
