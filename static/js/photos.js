/* Photos on reports: shrink, choose, take and view pictures. */
const PHOTO_MAX_SIDE = 1600, PHOTO_TYPES = 'image/jpeg,image/png,image/webp';

/* Draws an image or a video frame at a sensible size and returns it as a JPEG data URL.
   Redrawing also drops the location and other details that phones save inside a photo. */
function photoToJpeg(source, w, h) {
  const k = Math.min(1, PHOTO_MAX_SIDE / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);   // transparent PNGs get a white background
  g.drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return photoToJpeg(img, img.naturalWidth, img.naturalHeight);
  } finally { URL.revokeObjectURL(url); }
}
