const SUPABASE_URL = 'https://txnwwseshmzwwqmhadve.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_uhHAJep1phZPJ15pXuAuhg__-Bv_A7S';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const MAX_IMAGE_DIMENSION = 1280;
const TARGET_IMAGE_BYTES = 250 * 1024; // ~250 KB
const MAX_PDF_BYTES = 3 * 1024 * 1024; // 3 MB

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

async function compressMediaFile(file) {
  if (!file) throw new Error('File tidak ditemukan.');

  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(`Ukuran PDF (${formatFileSize(file.size)}) melebihi batas maksimal ${formatFileSize(MAX_PDF_BYTES)}.`);
    }
    const dataUrl = await fileToDataUrl(file);
    return { file, dataUrl, originalSize: file.size, compressedSize: file.size };
  }

  if (!file.type.startsWith('image/')) {
    const dataUrl = await fileToDataUrl(file);
    return { file, dataUrl, originalSize: file.size, compressedSize: file.size };
  }

  const sourceUrl = await fileToDataUrl(file);
  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Gagal memproses gambar.'));
    image.src = sourceUrl;
  });

  let { width, height } = img;
  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    const ratio = Math.min(MAX_IMAGE_DIMENSION / width, MAX_IMAGE_DIMENSION / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.78;
  let blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  while (blob && blob.size > TARGET_IMAGE_BYTES && quality > 0.4) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  }

  if (!blob || blob.size >= file.size) {
    return { file, dataUrl: sourceUrl, originalSize: file.size, compressedSize: file.size };
  }

  const baseName = file.name.replace(/\.[^.]+$/, '');
  const compressedFile = new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  const dataUrl = await fileToDataUrl(compressedFile);

  return {
    file: compressedFile,
    dataUrl,
    originalSize: file.size,
    compressedSize: compressedFile.size,
  };
}

const ALLOWED_UPLOAD_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);
const ALLOWED_UPLOAD_EXT = /\.(jpe?g|png|webp|gif|pdf)$/i;

async function uploadMedia(folder, file) {
  if (!file) throw new Error('File tidak ditemukan.');
  const mime = (file.type || '').toLowerCase();
  const name = file.name || '';
  if ((mime && !ALLOWED_UPLOAD_TYPES.has(mime)) || (!mime && !ALLOWED_UPLOAD_EXT.test(name))) {
    throw new Error('Format file tidak didukung. Gunakan JPG, PNG, WebP, GIF, atau PDF.');
  }
  const { file: optimizedFile } = await compressMediaFile(file);
  const safeName = `${Date.now()}-${optimizedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const path = `${folder}/${safeName}`;
  const { error } = await sb.storage
    .from('portal-rt-media')
    .upload(path, optimizedFile, { upsert: false, contentType: optimizedFile.type });
  if (error) throw error;

  const { data } = sb.storage.from('portal-rt-media').getPublicUrl(path);
  return { url: data.publicUrl, nama: optimizedFile.name };
}