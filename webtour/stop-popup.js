// Anchor a tour card to its stop and replay its private animated WebP.
export function createStopPopup(el, map) {
  const clips = new Map();
  let current = null;
  let imageUrl = null;

  async function loadClip(path) {
    if (!clips.has(path)) {
      await window.AustinSession.ready();
      const { data, error } = await window.AustinSession.client().storage.from('tour-videos').download(path);
      if (error) throw error;
      clips.set(path, data);
    }
    return clips.get(path);
  }

  function releaseImage() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = null;
  }

  function place() {
    if (!current) return;
    const bounds = el.parentElement.getBoundingClientRect();
    const mapBox = map.getCanvas().getBoundingClientRect();
    const point = map.project(current.geometry.coordinates);
    const x = Math.min(Math.max(0, mapBox.left + point.x + 24 - bounds.left), bounds.width - el.offsetWidth);
    const y = Math.min(Math.max(0, mapBox.top + point.y - el.offsetHeight / 2 - bounds.top), bounds.height - el.offsetHeight);
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
  }

  function hide() {
    current = null;
    el.hidden = true;
    el.replaceChildren();
    releaseImage();
  }

  function show(stop, html, clipPath) {
    if (current === stop) return;
    hide();
    current = stop;
    el.innerHTML = html;
    el.querySelector('.card-close').addEventListener('click', hide);
    el.hidden = false;
    el.scrollTop = 0;
    place();
    if (!clipPath) return;

    const image = el.querySelector('.clip');
    const replay = el.querySelector('.replay');
    const caption = el.querySelector('.clip-caption');
    const originalCaption = caption.textContent;
    function showError() {
      replay.disabled = false;
      replay.textContent = 'Retry';
      caption.textContent = 'The clip could not load.';
      clips.delete(clipPath);
    }
    async function play() {
      replay.disabled = true;
      try {
        const blob = await loadClip(clipPath);
        if (!el.contains(image)) return;
        releaseImage();
        imageUrl = URL.createObjectURL(blob);
        image.src = imageUrl;
      } catch {
        if (el.contains(image)) showError();
      }
    }
    image.onload = () => {
      replay.disabled = false;
      replay.textContent = '↻ Replay';
      caption.textContent = originalCaption;
    };
    image.onerror = showError;
    replay.addEventListener('click', play);
    play();
  }

  map.on('move', place);
  const resize = new ResizeObserver(place);
  resize.observe(el);
  resize.observe(el.parentElement);
  window.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  return { get stopId() { return current?.properties.id; }, show, hide };
}
