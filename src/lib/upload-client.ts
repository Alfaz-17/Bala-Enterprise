/**
 * Helper to compress an image file client-side using HTML5 Canvas.
 * Resizes the image to a maximum dimension of 1600px and compresses with 0.8 quality.
 */
function compressImage(file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.82): Promise<File> {
  if (typeof window === 'undefined') {
    return Promise.resolve(file);
  }

  // Only attempt to compress JPEG, PNG, or WebP images
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return Promise.resolve(file);
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate aspect-ratio preserving dimensions
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        // Draw image to canvas with new dimensions
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob || blob.type !== 'image/webp') {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product-image';
            const compressedFile = new File([blob], `${baseName}.webp`, {
              type: 'image/webp',
              lastModified: Date.now(),
            });

            // Keep the resized WebP when dimensions were reduced; otherwise avoid a larger upload.
            if (compressedFile.size < file.size || width !== img.width || height !== img.height) {
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          },
          'image/webp',
          quality
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
}

/**
 * Client-side helper to upload a File to the backend /api/upload endpoint.
 * Returns the secure Cloudinary URL.
 */
export interface UploadedImage {
  url: string;
  width?: number;
  height?: number;
}

export async function uploadImage(file: File, filename?: string): Promise<UploadedImage> {
  // Compress image client-side before upload to speed up transmission
  let fileToUpload = file;
  try {
    fileToUpload = await compressImage(file);
  } catch (err) {
    console.warn('Image compression failed, using original file:', err);
  }

  const formData = new FormData();
  formData.append('file', fileToUpload);
  if (filename) formData.append('filename', filename);
  let width: number | undefined;
  let height: number | undefined;
  try {
    const bitmap = await createImageBitmap(fileToUpload);
    width = bitmap.width;
    height = bitmap.height;
    bitmap.close();
    formData.append('width', String(width));
    formData.append('height', String(height));
  } catch {
    // Dimensions are optional when the browser cannot decode an image format.
  }

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  const json = await res.json();
  if (!json.success || !json.data?.url) {
    throw new Error(json.error?.message || 'Failed to upload image file.');
  }

  return {
    url: json.data.url,
    width: json.data.width || width,
    height: json.data.height || height,
  };
}
