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

/* Live camera in a dialog, for computers with a webcam. Resolves to a JPEG data URL, or null if it was closed. */
async function openCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}}, audio: false});
  return new Promise(resolve => {
    const bg = modal(`<h3 class="cam-t">Take a photo</h3><video class="cam" autoplay playsinline muted></video>
      <div class="row cam-b"><button class="btn" type="button" data-close>Cancel</button>
      <button class="btn primary" type="button" data-snap disabled>${icon('camera', 'sm')} Take photo</button></div>`);
    const video = $('video', bg), snap = $('[data-snap]', bg);
    let shot = null;
    // Esc, the backdrop, Cancel and "Take photo" all remove the dialog, and the camera must stop every time
    const watch = new MutationObserver(() => {
      if (bg.isConnected) return;
      watch.disconnect(); stream.getTracks().forEach(t => t.stop()); resolve(shot);
    });
    watch.observe(document.body, {childList: true});
    video.srcObject = stream;
    video.onloadeddata = () => { snap.disabled = false; snap.focus(); };
    snap.onclick = () => { shot = photoToJpeg(video, video.videoWidth, video.videoHeight); bg.remove(); };
  });
}

/* The photo field of the report form. Returns {list()} with the chosen photos as data URLs. */
function photoField(box, max = 3) {
  let photos = [];
  box.innerHTML = `<div class="ph-grid"></div>
    <div class="row wrap ph-btns">
      <button class="btn" type="button" data-cam>${icon('camera', 'sm')} Take a photo</button>
      <button class="btn" type="button" data-up>${icon('image', 'sm')} Upload a picture</button>
      <span class="muted ph-n"></span>
    </div>
    <input type="file" accept="${PHOTO_TYPES}" multiple hidden data-file aria-label="Upload a picture">
    <input type="file" accept="image/*" capture="environment" hidden data-capture aria-label="Take a photo">`;
  const file = $('[data-file]', box), capture = $('[data-capture]', box);
  const draw = () => {
    $('.ph-grid', box).innerHTML = photos.map((p, i) => `<div class="ph"><img src="${p}" alt="Photo ${i + 1}">
      <button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}">${icon('x', 'sm')}</button></div>`).join('');
    $('.ph-n', box).textContent = `${photos.length} of ${max}`;
    $$('[data-cam],[data-up]', box).forEach(b => b.disabled = photos.length >= max);
  };
  const add = p => { if (photos.length < max) photos.push(p); draw(); };
  const addFiles = async input => {
    const files = [...input.files];
    input.value = '';                                   // so the same file can be chosen again
    if (files.length > max - photos.length) toast('Too many photos', `You can add up to ${max} photos.`, 'warn');
    for (const f of files.slice(0, max - photos.length)) {
      try { add(await shrinkPhoto(f)); }
      catch (e) { toast("Couldn't open the picture", `${f.name} isn't a JPG, PNG or WebP image.`, 'warn'); }
    }
  };
  file.onchange = () => addFiles(file);
  capture.onchange = () => addFiles(capture);
  $('[data-up]', box).onclick = () => file.click();
  $('[data-cam]', box).onclick = async e => {
    // phones and tablets have their own camera app, which works better than a web preview
    if (matchMedia('(pointer: coarse)').matches || !navigator.mediaDevices) return capture.click();
    const btn = e.currentTarget;
    btn.disabled = true;                                // one camera dialog at a time
    try { const p = await openCamera(); if (p) add(p); }
    catch (err) {
      toast("Couldn't open the camera", err.name === 'NotAllowedError' ? 'Allow camera access in your browser, or upload a picture.'
        : 'No camera is available. Upload a picture instead.', 'warn');
    }
    draw();
  };
  $('.ph-grid', box).onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { photos.splice(+b.dataset.rm, 1); draw(); } };
  draw();
  return {list: () => photos.slice()};
}

/* Opens a ticket photo at full size, with previous and next when there are several. */
function viewPhotos(ids, i) {
  const bg = modal(`<img class="ph-full" alt=""><div class="row between" style="margin-top:14px"><span class="muted" data-n></span>
    <span class="row" style="gap:8px">${ids.length > 1 ? '<button class="btn" type="button" data-go="-1">Previous</button><button class="btn" type="button" data-go="1">Next</button>' : ''}
    <button class="btn primary" type="button" data-close>Close</button></span></div>`);
  bg.firstElementChild.classList.add('modal-photo');
  const show = () => {
    const img = $('.ph-full', bg);
    img.src = '/api/photos/' + ids[i]; img.alt = `Photo ${i + 1} of the problem`;
    $('[data-n]', bg).textContent = `Photo ${i + 1} of ${ids.length}`;
  };
  bg.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { i = (i + +b.dataset.go + ids.length) % ids.length; show(); } });
  show();
}
