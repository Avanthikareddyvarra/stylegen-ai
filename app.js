/* ================================================================
   I Style with AI — Complete Application JavaScript
   Features: Built-in Smart AI Fashion Stylist + Interactive Dress Selection Guide Engine
   ================================================================ */

'use strict';

// ================================================================
// STATE
// ================================================================
const APP = {
  currentTab: 'image',
  imageBase64: null,
  imageMime: null,
  imageFilename: '',
  currentResult: null,
  stepTimer: null,
  progressTimer: null,
  fabricFile: null,
};

const FABRIC = {
  file: null,
  data: null,
  objectUrl: null,
  jobs: [],
};

// ================================================================
// PARTICLES BACKGROUND
// ================================================================
(function initParticles() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const COLORS = [
    [201, 168, 76],   // gold
    [124,  58, 237],  // purple
    [236,  72, 153],  // pink
    [255, 255, 255],  // white
    [ 20, 184, 166],  // teal
  ];

  function mkParticle() {
    const c = COLORS[Math.floor(Math.random() * COLORS.length)];
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.6 + 0.2,
      vy: -(Math.random() * 0.45 + 0.08),
      vx: (Math.random() - 0.5) * 0.25,
      op: Math.random() * 0.35 + 0.05,
      color: c,
    };
  }

  for (let i = 0; i < 90; i++) particles.push(mkParticle());

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color.join(',')},${p.op})`;
      ctx.fill();
      p.y += p.vy;
      p.x += p.vx;
      if (p.y < -5) { p.y = canvas.height + 5; p.x = Math.random() * canvas.width; }
      if (p.x < -5 || p.x > canvas.width + 5) p.vx *= -1;
    });
    requestAnimationFrame(draw);
  }
  draw();
})();

// ================================================================
// NAVBAR SCROLL EFFECT
// ================================================================
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// ================================================================
// MOBILE NAV
// ================================================================
function toggleMobileNav() {
  const drawer = document.getElementById('mobile-nav-drawer');
  let overlay = document.getElementById('nav-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'nav-overlay';
    overlay.className = 'nav-overlay';
    overlay.onclick = toggleMobileNav;
    document.body.appendChild(overlay);
  }
  const isOpen = drawer.classList.toggle('open');
  overlay.classList.toggle('show', isOpen);
  document.getElementById('nav-mobile-toggle').setAttribute('aria-expanded', isOpen);
  document.body.style.overflow = isOpen ? 'hidden' : '';
}

// ================================================================
// SCROLL TO ANALYZER
// ================================================================
function scrollToAnalyzer() {
  const anz = document.getElementById('analyzer');
  if (anz) anz.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Pre-fill history on load
window.addEventListener('DOMContentLoaded', () => {
  localStorage.removeItem('istyle_api_key');
  loadHistory();
});

// ================================================================
// TAB SWITCHING
// ================================================================
function switchTab(tab) {
  APP.currentTab = tab;
  ['image', 'text', 'finder'].forEach(t => {
    const btn = document.getElementById(`tab-btn-${t}`);
    const panel = document.getElementById(`panel-${t}`);
    const active = t === tab;
    if (btn) {
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active);
    }
    if (panel) {
      panel.classList.toggle('active', active);
    }
  });

  const mainBtnText = document.getElementById('btn-analyze-main-text');
  const subBtnText = document.getElementById('btn-analyze-sub-text');
  if (mainBtnText && subBtnText) {
    if (tab === 'finder') {
      mainBtnText.textContent = "Find & Style My Ideal Dress";
      subBtnText.textContent = "Get top 5 dress recommendations & full styling guide";
    } else {
      mainBtnText.textContent = "Style Me Now";
      subBtnText.textContent = "Get your complete style report";
    }
  }
}

// ================================================================
// TEXT TEMPLATES
// ================================================================
const TEMPLATES = {
  kurti: `A vibrant coral pink cotton A-line kurti with white floral block print, knee length, boat neckline, 3/4 sleeves with small cuffs. Casual college or day-out occasion.`,
  saree: `A royal blue Banarasi silk saree with heavy gold zari border and intricate floral buti work all over. Heavy embroidered raw silk blouse with boat neckline and full sleeves. Festive wedding reception occasion.`,
  lehenga: `A deep burgundy velvet lehenga choli with heavy gold and silver embroidery and mirror work. Full flared skirt with scalloped hem. Off-shoulder blouse with backless design. Heavy bridal/wedding occasion.`,
  western: `A forest green midi wrap dress with small white polka dots, V-neckline, puff sleeves, tie waist belt. Lightweight chiffon fabric. Smart casual date night or party occasion.`,
};
function fillTemplate(type) {
  const ta = document.getElementById('outfit-textarea');
  if (!ta) return;
  ta.value = TEMPLATES[type] || '';
  updateCharCount();
  ta.focus();
  ta.style.height = 'auto';
}

function updateCharCount() {
  const ta = document.getElementById('outfit-textarea');
  const countEl = document.getElementById('char-count');
  if (ta && countEl) {
    countEl.textContent = `${ta.value.length} / 2000`;
  }
}

// ================================================================
// IMAGE UPLOAD
// ================================================================
function triggerUpload() {
  const fi = document.getElementById('file-input');
  if (fi) fi.click();
}

function onFileSelect(e) {
  const file = e.target.files[0];
  if (file) processFile(file);
}

function onDragOver(e) {
  e.preventDefault();
  const dz = document.getElementById('drop-zone');
  if (dz) dz.classList.add('drag-over');
}
function onDragLeave(e) {
  const dz = document.getElementById('drop-zone');
  if (dz) dz.classList.remove('drag-over');
}
function onDrop(e) {
  e.preventDefault();
  const dz = document.getElementById('drop-zone');
  if (dz) dz.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) processFile(file);
  else showError('Please drop a valid image file (JPG, PNG, WEBP, HEIC).');
}

function processFile(file) {
  if (file.size > 10 * 1024 * 1024) { showError('Image too large. Please use an image under 10MB.'); return; }
  APP.imageMime = file.type;
  APP.imageFilename = file.name;
  const reader = new FileReader();
  reader.onload = e => {
    const dataUrl = e.target.result;
    APP.imageBase64 = dataUrl.split(',')[1];
    const pImg = document.getElementById('preview-img');
    const pFile = document.getElementById('preview-filename');
    const pPrev = document.getElementById('img-preview');
    const dZone = document.getElementById('drop-zone');

    if (pImg) pImg.src = dataUrl;
    if (pFile) pFile.textContent = file.name;
    if (pPrev) pPrev.classList.add('show');
    if (dZone) dZone.style.display = 'none';
    hideError();
  };
  reader.readAsDataURL(file);
}

function removeImage() {
  APP.imageBase64 = null;
  APP.imageMime = null;
  APP.imageFilename = '';
  const pPrev = document.getElementById('img-preview');
  const dZone = document.getElementById('drop-zone');
  const fIn = document.getElementById('file-input');
  const pImg = document.getElementById('preview-img');

  if (pPrev) pPrev.classList.remove('show');
  if (dZone) dZone.style.display = '';
  if (fIn) fIn.value = '';
  if (pImg) pImg.src = '';
}

// ================================================================
// FABRIC-TO-DESIGN WORKFLOW
// ================================================================
const FABRIC_DESIGN_VARIATIONS = [
  { title: 'Soft volume', detail: 'Explore a softly voluminous proportion or sleeve detail appropriate to this garment type.' },
  { title: 'Clean geometry', detail: 'Use a clean, considered neckline or seam geometry appropriate to this garment type.' },
  { title: 'Easy movement', detail: 'Emphasise graceful movement and a relaxed, wearable fit appropriate to this garment type.' },
  { title: 'Modern proportion', detail: 'Create a noticeably different contemporary proportion while keeping this exact garment type.' },
];

const FABRIC_ACCESSORIES = [
  {
    title: 'Complete look',
    description: 'A head-to-toe styling study with accessories selected from the observed textile palette.',
    kind: 'look',
    prompt: 'A full-length fashion model wearing the requested garment, with refined jewellery, coordinated shoes and a compact handbag',
  },
  {
    title: 'Earrings',
    description: 'A restrained pair in a finish selected to complement the colours visible in the textile.',
    prompt: 'A pair of refined earrings, with metal and small accent stones chosen to complement the fabric colours',
  },
  {
    title: 'Footwear',
    description: 'A polished shoe colour and finish drawn from the fabric palette.',
    prompt: 'A pair of elegant occasion footwear in a colour from the fabric palette',
  },
  {
    title: 'Handbag',
    description: 'A compact bag in a quiet complementary tone that lets the textile remain the focus.',
    prompt: 'A structured small handbag in a quiet complementary tone from the fabric palette',
  },
];

function initFabricDesigner() {
  const fileInput = document.getElementById('fabric-file');
  const form = document.getElementById('fabric-form');
  if (!fileInput || !form || form.dataset.initialized === 'true') return;
  form.dataset.initialized = 'true';

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) setFabricFile(file);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    runFabricWorkflow();
  });
  document.getElementById('fabric-regenerate-all')?.addEventListener('click', regenerateAllFabricImages);
  document.getElementById('fabric-retry')?.addEventListener('click', retryFailedFabricImages);
  document.getElementById('fabric-results')?.addEventListener('click', event => {
    const button = event.target.closest('[data-regenerate-job]');
    if (button) regenerateFabricJob(Number(button.dataset.regenerateJob));
    const saveButton = event.target.closest('[data-save-job]');
    if (saveButton) saveFabricJob(Number(saveButton.dataset.saveJob), saveButton);
    const image = event.target.closest('.fabric-design-image');
    if (image) openFabricLightbox(image.src, image.alt);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') document.querySelector('.fabric-lightbox')?.remove();
  });
}
window.initFabricDesigner = initFabricDesigner;

function setFabricFile(file) {
  const error = document.getElementById('fabric-error');
  error.hidden = true;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    showFabricError('Choose a JPEG, PNG, or WEBP image.');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showFabricError('This image is larger than 10 MB. Choose a smaller image.');
    return;
  }

  FABRIC.file = file;
  FABRIC.data = null;
  FABRIC.jobs = [];
  APP.fabricFile = file;
  if (FABRIC.objectUrl) URL.revokeObjectURL(FABRIC.objectUrl);
  FABRIC.objectUrl = URL.createObjectURL(file);
  const preview = document.getElementById('fabric-upload-preview');
  preview.src = FABRIC.objectUrl;
  preview.hidden = false;
  document.getElementById('fabric-file-name').textContent = file.name;
  document.getElementById('fabric-upload').classList.add('has-image');
  document.getElementById('fabric-results').hidden = true;
}

function showFabricError(message, retry = false) {
  const box = document.getElementById('fabric-error');
  document.getElementById('fabric-error-text').textContent = message;
  document.getElementById('fabric-retry').hidden = !retry;
  box.hidden = false;
}

function setFabricStatus(message, visible = true) {
  const status = document.getElementById('fabric-status');
  status.textContent = message;
  status.hidden = !visible;
}

async function runFabricWorkflow() {
  const garment = document.getElementById('fabric-garment').value.trim();
  if (!FABRIC.file) {
    showFabricError('Choose a fabric image before starting the analysis.');
    document.getElementById('fabric-file').focus();
    return;
  }
  if (!garment) {
    showFabricError('Describe the garment you would like to make.');
    document.getElementById('fabric-garment').focus();
    return;
  }

  const submit = document.getElementById('fabric-submit');
  submit.disabled = true;
  document.getElementById('fabric-error').hidden = true;
  document.getElementById('fabric-results').hidden = true;
  setFabricStatus('Inspecting the uploaded textile…');
  try {
    const formData = new FormData();
    formData.append('image', FABRIC.file);
    const response = await fetch('/api/fabric/analyze', { method: 'POST', body: formData });
    const analysis = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(analysis.detail || `Fabric analysis failed (${response.status}).`);

    FABRIC.data = analysis;
    renderFabricAnalysis(analysis, garment);
    document.getElementById('fabric-results').hidden = false;
    document.getElementById('fabric-results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    await startFabricImageGeneration(garment);
  } catch (error) {
    setFabricStatus('', false);
    showFabricError(error.message || 'Fabric analysis failed. Please try again.');
  } finally {
    submit.disabled = false;
  }
}

function renderFabricAnalysis(data, garment) {
  const original = document.getElementById('fabric-original-image');
  original.src = FABRIC.objectUrl;
  document.getElementById('fabric-description').textContent = String(data.description || '')
    .replace(/([.!?])\s+(?=[A-Z])/g, '$1\n');
  document.getElementById('fabric-confidence').textContent = data.confidence_note || '';
  document.getElementById('fabric-styling-suitability').textContent = data.styling_suitability;

  const properties = [
    ['Fabric appearance', data.fabric_type],
    ['Texture', data.texture],
    ['Pattern', data.pattern],
    ['Visible qualities', data.characteristics],
    ['Your design', garment],
    ['Suitable garments', (data.suitable_garments || []).join(', ')],
  ];
  const propertyList = document.getElementById('fabric-properties');
  propertyList.replaceChildren(...properties.map(([label, value]) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'fabric-property';
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = value || 'Not confidently determined from this photograph.';
    wrapper.append(term, description);
    return wrapper;
  }));

  const analysisCards = [
    ['Fabric', data.fabric_type],
    ['Colour', [data.primary_colour, ...(data.secondary_colours || [])].join(' · ')],
    ['Pattern', data.pattern],
    ['Texture', data.texture],
    ['Garment ideas', (data.suitable_garments || []).join(', ')],
  ];
  const cards = document.getElementById('fabric-analysis-cards');
  cards.replaceChildren(...analysisCards.map(([title, detail]) => {
    const card = document.createElement('article');
    card.className = 'fabric-analysis-card';
    const heading = document.createElement('span');
    heading.textContent = title;
    const text = document.createElement('p');
    text.textContent = detail || 'Not clearly visible in this image.';
    card.append(heading, text);
    return card;
  }));

  const palette = document.getElementById('fabric-palette');
  palette.replaceChildren(...(data.palette || []).map(colour => {
    const swatch = document.createElement('div');
    swatch.className = 'fabric-swatch';
    const sample = document.createElement('i');
    sample.style.backgroundColor = /^#[\da-f]{6}$/i.test(colour.hex) ? colour.hex : '#d8d0c3';
    sample.title = `${colour.name} (${colour.hex})`;
    const name = document.createElement('span');
    name.textContent = colour.name;
    const role = document.createElement('span');
    role.textContent = colour.role || '';
    swatch.append(sample, name, role);
    return swatch;
  }));
}

function createFabricJobCard(job, index) {
  const card = document.createElement('article');
  card.className = job.kind === 'garment' ? 'fabric-design-card' : 'fabric-recommendation';
  card.dataset.jobIndex = index;
  const imageArea = document.createElement('div');
  imageArea.className = job.kind === 'garment' ? 'fabric-design-image-wrap' : '';
  const placeholder = document.createElement('div');
  placeholder.className = 'fabric-design-placeholder';
  placeholder.textContent = 'Creating a reference-based visual…';
  imageArea.append(placeholder);

  const copy = document.createElement('div');
  copy.className = job.kind === 'garment' ? 'fabric-design-copy' : '';
  const title = document.createElement('h4');
  title.textContent = job.title;
  const description = document.createElement('p');
  description.textContent = job.description;
  const actions = document.createElement('div');
  actions.className = 'fabric-design-actions';
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Regenerate';
  retry.dataset.regenerateJob = String(index);
  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = 'Save';
  save.dataset.saveJob = String(index);
  actions.append(retry, save);
  copy.append(title, description, actions);
  if (job.kind === 'garment') {
    card.append(imageArea, copy);
  } else {
    const recommendationImage = document.createElement('div');
    recommendationImage.className = 'fabric-design-image-wrap';
    recommendationImage.style.aspectRatio = '1';
    recommendationImage.append(placeholder);
    const recommendationCopy = document.createElement('div');
    const recommendationTitle = document.createElement('strong');
    recommendationTitle.textContent = job.title;
    const recommendationDescription = document.createElement('p');
    recommendationDescription.textContent = job.description;
    const recommendationActions = document.createElement('div');
    recommendationActions.className = 'fabric-design-actions';
    recommendationActions.append(retry, save);
    recommendationCopy.append(recommendationTitle, recommendationDescription, recommendationActions);
    card.replaceChildren(recommendationImage, recommendationCopy);
    return card;
  }
  return card;
}

function saveFabricJob(index, button) {
  const job = FABRIC.jobs[index];
  if (!job?.imageUrl) return;
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem('stylegen_saved_designs') || '[]');
    if (!Array.isArray(saved)) saved = [];
  } catch {
    saved = [];
  }
  saved.unshift({
    id: `${Date.now()}-${index}`,
    title: job.title,
    feature: 'Fabric Designer',
    imageUrl: job.imageUrl,
    savedAt: new Date().toISOString(),
  });
  localStorage.setItem('stylegen_saved_designs', JSON.stringify(saved.slice(0, 60)));
  button.textContent = 'Saved';
  button.disabled = true;
}

async function startFabricImageGeneration(garment) {
  const designJobs = FABRIC_DESIGN_VARIATIONS.map((variation, index) => ({
    kind: 'garment',
    title: `${garment[0].toUpperCase()}${garment.slice(1)} · ${variation.title}`,
    description: variation.detail,
    garment,
    variation: variation.detail,
  }));
  const accessoryJobs = FABRIC_ACCESSORIES.map(accessory => ({
    kind: accessory.kind || 'accessory',
    title: accessory.title,
    description: accessory.description,
    garment: accessory.prompt,
    variation: accessory.description,
  }));
  FABRIC.jobs = [...designJobs, ...accessoryJobs];
  const designGrid = document.getElementById('fabric-design-grid');
  designGrid.replaceChildren(...FABRIC.jobs.slice(0, 4).map(createFabricJobCard));
  const recommendationGrid = document.getElementById('fabric-recommendations');
  recommendationGrid.replaceChildren(...FABRIC.jobs.slice(4).map((job, index) => createFabricJobCard(job, index + 4)));
  document.getElementById('fabric-regenerate-all').disabled = true;
  for (let index = 0; index < FABRIC.jobs.length; index += 1) {
    await generateFabricJob(index);
  }
  document.getElementById('fabric-regenerate-all').disabled = false;
  const failures = FABRIC.jobs.filter(job => job.error).length;
  setFabricStatus(
    failures
      ? `${FABRIC.jobs.length - failures} of ${FABRIC.jobs.length} reference-based visuals created. Failed items can be retried.`
      : 'Fabric analysis and all reference-based fashion visuals are ready.'
  );
  document.getElementById('fabric-retry').hidden = failures === 0;
  if (failures) showFabricError(`${failures} image${failures === 1 ? '' : 's'} could not be generated. Your fabric analysis is saved above.`, true);
}

async function regenerateAllFabricImages() {
  if (!FABRIC.file || !FABRIC.data || !FABRIC.jobs.length) {
    showFabricError('Analyze a fabric image before regenerating designs.');
    return;
  }
  document.getElementById('fabric-regenerate-all').disabled = true;
  document.getElementById('fabric-error').hidden = true;
  for (let index = 0; index < FABRIC.jobs.length; index += 1) {
    const job = FABRIC.jobs[index];
    job.variation += ' Create a fresh and visibly distinct variation, retaining the exact reference textile.';
    await generateFabricJob(index);
  }
  document.getElementById('fabric-regenerate-all').disabled = false;
  const failures = FABRIC.jobs.filter(job => job.error).length;
  if (failures) showFabricError(`${failures} image${failures === 1 ? '' : 's'} failed to regenerate. Retry the failed images.`, true);
  else setFabricStatus('Fresh reference-based visuals are ready.');
}

async function generateFabricJob(index) {
  const job = FABRIC.jobs[index];
  const card = document.querySelector(`[data-job-index="${index}"]`);
  if (!job || !card) return;
  job.error = null;
  const imageArea = card.querySelector('.fabric-design-image-wrap');
  imageArea?.replaceChildren(Object.assign(document.createElement('div'), {
    className: 'fabric-design-placeholder',
    textContent: 'Creating a reference-based visual…',
  }));

  const formData = new FormData();
  formData.append('image', FABRIC.file);
  formData.append('garment_type', job.garment);
  formData.append('design_kind', job.kind);
  formData.append('variation', job.variation);
  formData.append('fabric_description', FABRIC.data?.description || '');
  const status = document.getElementById('fabric-status');
  status.hidden = false;
  status.textContent = `Creating ${job.title} from your uploaded fabric…`;
  try {
    const response = await fetch('/api/fabric/generate', { method: 'POST', body: formData });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.detail || `Image generation failed (${response.status}).`);
    const image = result.images?.[0];
    if (!image?.url) throw new Error('Image provider returned no image.');
    job.imageUrl = new URL(image.url, window.location.origin).href;
    const generated = document.createElement('img');
    generated.className = 'fabric-design-image';
    generated.src = job.imageUrl;
    generated.alt = job.kind === 'garment'
      ? `${job.title} made with the uploaded fabric`
      : job.kind === 'look'
        ? `${job.title} featuring the uploaded fabric`
      : `${job.title} coordinated with the uploaded fabric`;
    generated.addEventListener('error', () => {
      job.error = 'Generated image could not be loaded.';
      generated.replaceWith(Object.assign(document.createElement('div'), {
        className: 'fabric-design-placeholder',
        textContent: job.error,
      }));
    }, { once: true });
    imageArea.replaceChildren(generated);
    card.querySelector('.fabric-design-actions a[download]')?.remove();
    const download = document.createElement('a');
    download.href = job.imageUrl;
    download.download = `${job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    download.textContent = 'Download';
    card.querySelector('.fabric-design-actions').insertBefore(download, card.querySelector('[data-regenerate-job]'));
  } catch (error) {
    job.error = error.message || 'Image generation failed.';
    imageArea?.replaceChildren(Object.assign(document.createElement('div'), {
      className: 'fabric-design-placeholder',
      textContent: job.error,
    }));
  }
}

async function regenerateFabricJob(index) {
  const job = FABRIC.jobs[index];
  if (!job) return;
  job.variation = `${job.variation} Generate a distinctly different fresh interpretation from the exact same uploaded reference.`;
  await generateFabricJob(index);
}

async function retryFailedFabricImages() {
  if (!FABRIC.file || !FABRIC.data) {
    showFabricError('Analyze a fabric image before retrying generation.');
    return;
  }
  document.getElementById('fabric-error').hidden = true;
  document.getElementById('fabric-regenerate-all').disabled = true;
  const failed = FABRIC.jobs.filter(job => job.error);
  for (const job of failed) {
    await generateFabricJob(FABRIC.jobs.indexOf(job));
  }
  document.getElementById('fabric-regenerate-all').disabled = false;
  const remaining = FABRIC.jobs.filter(job => job.error).length;
  if (remaining) showFabricError(`${remaining} image${remaining === 1 ? '' : 's'} still failed. Retry when ready.`, true);
  else {
    showFabricError('', false);
    setFabricStatus('All reference-based visuals are ready.');
  }
}

function openFabricLightbox(src, alt) {
  const overlay = document.createElement('div');
  overlay.className = 'fabric-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Larger generated design');
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close image');
  close.textContent = '×';
  close.addEventListener('click', () => overlay.remove());
  const image = document.createElement('img');
  image.src = src;
  image.alt = alt;
  overlay.addEventListener('click', event => {
    if (event.target === overlay) overlay.remove();
  });
  overlay.append(close, image);
  document.body.append(overlay);
  close.focus();
}

// ================================================================
// ERROR & TOAST
// ================================================================
function showError(msg) {
  const el = document.getElementById('error-box');
  if (el) {
    el.textContent = `⚠️ ${msg}`;
    el.classList.add('show');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
function hideError() {
  const el = document.getElementById('error-box');
  if (el) el.classList.remove('show');
}

let toastTimer;
function showToast(msg, duration = 3500) {
  const toast = document.getElementById('toast');
  if (toast) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
  }
}

// ================================================================
// LOADING ANIMATION
// ================================================================
function startLoading() {
  const panel = document.getElementById('loading-panel');
  if (!panel) return;
  panel.classList.add('show');
  const steps = panel.querySelectorAll('.lstep');
  steps.forEach(s => s.classList.remove('active', 'done'));
  const bar = document.getElementById('loading-bar');
  if (bar) bar.style.width = '0%';

  let idx = 0;
  if (steps[0]) steps[0].classList.add('active');
  if (bar) bar.style.width = '15%';

  APP.stepTimer = setInterval(() => {
    if (idx < steps.length - 1) {
      steps[idx].classList.remove('active');
      steps[idx].classList.add('done');
      idx++;
      steps[idx].classList.add('active');
      if (bar) bar.style.width = `${15 + (idx / (steps.length - 1)) * 75}%`;
    }
  }, 500);
}

function stopLoading() {
  clearInterval(APP.stepTimer);
  const panel = document.getElementById('loading-panel');
  if (!panel) return;
  const steps = panel.querySelectorAll('.lstep');
  steps.forEach(s => s.classList.remove('active'));
  steps.forEach(s => s.classList.add('done'));
  const bar = document.getElementById('loading-bar');
  if (bar) bar.style.width = '100%';
  setTimeout(() => panel.classList.remove('show'), 300);
}

// ================================================================
// INTERACTIVE DRESS SELECTION GUIDE ENGINE
// ================================================================
function generateDressSelectionGuide(finderCtx) {
  const cat = finderCtx.category || 'all';
  const vibe = finderCtx.colorVibe || 'jewel';
  const budget = finderCtx.budget || 'affordable';
  const fabricPref = finderCtx.fabric || 'any';
  const occ = finderCtx.occasion || 'Wedding & Festive Celebrations';
  const body = finderCtx.bodyType || 'hourglass';

  // Determine Primary Recommended Dress Choice
  let primaryTitle = "Embroidered Royal Silk Banarasi Saree";
  let primaryFab = "Pure Banarasi Silk with Zari Border";
  let primaryColors = ["Royal Sapphire Blue", "Antique Gold Zari", "Crimson Red"];
  let primaryPrimaryHex = "#002366";
  let primarySecHex = "#d4af37";
  let primaryAccHex = "#8b0000";
  let primarySilhouette = "Traditional 6-Yard Drape with Structured Elbow Blouse";

  if (cat === 'lehenga') {
    primaryTitle = "Heavy Velvet & Organza Flared Lehenga Choli";
    primaryFab = "Micro Velvet & Layered Organza";
    primaryColors = ["Deep Burgundy", "Warm Champagne Gold", "Ivory Rose"];
    primaryPrimaryHex = "#800020"; primarySecHex = "#e6c687"; primaryAccHex = "#f8f5e4";
    primarySilhouette = "High-Waisted Full Circle Skirt with Sweetheart Bodice";
  } else if (cat === 'kurti') {
    primaryTitle = "Designer Chanderi Silk A-Line Kurti Set";
    primaryFab = "Fine Chanderi Silk with Palazzo Pants";
    primaryColors = ["Emerald Green", "Burnished Gold Thread", "Blush Pink"];
    primaryPrimaryHex = "#046307"; primarySecHex = "#c5a059"; primaryAccHex = "#ffb6c1";
    primarySilhouette = "Flattering A-Line Cut with High Neckline & 3/4 Sleeves";
  } else if (cat === 'anarkali') {
    primaryTitle = "Floor-Length Zardosi Silk Anarkali Suit";
    primaryFab = "Mulberry Silk with Net Dupatta";
    primaryColors = ["Deep Crimson", "Antique Gold", "Ivory Cream"];
    primaryPrimaryHex = "#9b111e"; primarySecHex = "#d4af37"; primaryAccHex = "#fffdd0";
    primarySilhouette = "Cinched Empire Waist with 24-Panel Flared Hem";
  } else if (cat === 'western' || cat === 'gown') {
    primaryTitle = "Embellished Satin Wrap Evening Gown";
    primaryFab = "Heavy Satin Silk with Crystal Accents";
    primaryColors = ["Midnight Black", "Rose Gold Shimmer", "Emerald Sparkle"];
    primaryPrimaryHex = "#121212"; primarySecHex = "#b76e79"; primaryAccHex = "#50c878";
    primarySilhouette = "Structured V-Neck Wrap Silhouette with Thigh Slit";
  }

  // Adjust Colors based on Vibe
  if (vibe === 'pastel') {
    primaryColors = ["Soft Blush Pink", "Pearl Silver", "Lavender Mist"];
    primaryPrimaryHex = "#ffb6c1"; primarySecHex = "#e5e4e2"; primaryAccHex = "#e6e6fa";
  } else if (vibe === 'dark') {
    primaryColors = ["Midnight Burgundy", "Antique Bronze", "Deep Plum"];
    primaryPrimaryHex = "#4a0e17"; primarySecHex = "#cd7f32"; primaryAccHex = "#dda0dd";
  } else if (vibe === 'vibrant') {
    primaryColors = ["Vibrant Magenta Pink", "Turquoise Blue", "Mustard Yellow"];
    primaryPrimaryHex = "#e0115f"; primarySecHex = "#40e0d0"; primaryAccHex = "#ffdb58";
  } else if (vibe === 'earthy') {
    primaryColors = ["Terracotta Orange", "Warm Olive Green", "Rust Copper"];
    primaryPrimaryHex = "#e2725b"; primarySecHex = "#556b2f"; primaryAccHex = "#b87333";
  }

  // Generate Top 5 Dress Options Breakdown
  const top5Dresses = [
    {
      title: `1. Primary Pick: ${primaryTitle}`,
      emoji: "✨",
      description: `Best overall choice for your ${occ}. Features ${primaryFab} in a flattering ${primarySilhouette}. Crafted in ${primaryColors.join(' & ')}.`,
      occasion: `Ideal for ${occ}`,
      colorStory: primaryColors.join(' + ')
    },
    {
      title: "2. Alternative Pick: Flowy Georgette Sharara Set",
      emoji: "🌸",
      description: "A lightweight, playful alternative with multi-tier flare pants and an embroidered short tunic. Ideal for high-energy dancing and daytime celebrations.",
      occasion: "Sangeet, Mehendi & Parties",
      colorStory: "Pastel Mint + Muted Gold"
    },
    {
      title: "3. Modern Fusion Pick: Indo-Western Crop Top & Draped Skirt",
      emoji: "💫",
      description: "Features a structured hand-embellished corset top with a pre-draped satin cowl skirt. Offers effortless high-fashion red carpet flair.",
      occasion: "Cocktail Parties & Receptions",
      colorStory: "Rose Gold + Metallic Champagne"
    },
    {
      title: "4. Value Pick: Chanderi Cotton Silk Kurta Palazzo Set",
      emoji: "💚",
      description: "Combines elegance with exceptional comfort. Features delicate gota patti borders and a sheer dupatta for effortless sophisticated grace.",
      occasion: "Puja, Family Functions & Day Out",
      colorStory: "Coral Pink + Cream Ivory"
    },
    {
      title: "5. Statement Showstopper Pick: Sculpted Concept Satin Saree",
      emoji: "🔥",
      description: "Pre-stitched pleated concept saree with a metallic belt cinch and structured shoulder drape. Guaranteed to command attention.",
      occasion: "Grand Receptions & Fashion Galas",
      colorStory: "Midnight Navy + Silver Zircon"
    }
  ];

  return {
    outfitAnalysis: {
      outfitType: `Selection Guide: ${primaryTitle}`,
      colors: primaryColors,
      patterns: "Recommended: Hand-embroidery, delicate zardosi borders, or subtle metallic weave accents",
      fabric: primaryFab,
      neckline: "Recommended: Sweetheart or Boat Neckline with Zari piping",
      sleeveType: "Recommended: 3/4 Sleeves or Elbow-Length Embroidered Cuffs",
      overallStyle: "Curated AI Dress Selection",
      occasion: occ,
      detailedDescription: `Based on your preferences for ${occ}, our AI Dress Selection Guide recommends ${primaryTitle} as your #1 ideal dress choice. Below is your complete 12-section styling & shopping roadmap.`
    },
    colorPalette: {
      dupattaColor: { color: `${primaryColors[2]} Sheer Dupatta`, hex: primaryAccHex, reason: `Softens ${primaryColors[0]} and adds dimensional layered grace` },
      bottomWearColor: { color: `${primaryColors[1]} Tonal Bottom`, hex: primarySecHex, reason: "Harmonizes with waist embellishments for a tall silhouette" },
      handbagColor: { color: `${primaryColors[1]} Embellished Clutch`, hex: primarySecHex, reason: "Adds metallic accent sheen to anchor the overall look" },
      jewelleryMetal: { color: "Antique Gold / Kundan", hex: "#d4af37", reason: "Complements fabric highlights and enhances skin radiance" },
      footwearColor: { color: "Nude Gold Block Heels", hex: "#e6c687", reason: "Elongates the vertical line while keeping footwear comfortable" },
      makeupPalette: { color: "Terracotta & Rose Gold", hex: "#c86d51", reason: "Warm-toned cosmetics harmonize naturally with selected colors" },
      nailPolish: { color: `${primaryColors[0]} Gloss Polish`, hex: primaryPrimaryHex, reason: "Delivers a sleek, polished high-fashion finishing touch" },
      blazerColor: { color: "Matching Embroidered Cape", hex: primaryPrimaryHex, reason: "Optional layer for chilly evening venues" }
    },
    hairstyles: [
      { name: "Low Braided Juda with Flowers", description: "Sleek side-parted bun wrapped with fresh white jasmine or gold hair pins.", bestFor: "Weddings & Ceremonies" },
      { name: "Hollywood Soft Glam Curls", description: "Voluminous open waves with one side pinned behind the ear using a pearl slide clip.", bestFor: "Receptions & Evening Parties" },
      { name: "Royal Half-Up Crown Twist", description: "Twisted front sections pinned securely at the crown, allowing soft waves to flow down.", bestFor: "Festivals & Mehendi" },
      { name: "Sleek High Ponytail", description: "High ponytail wrapped with a strand of hair for a clean, sharp, modern edge.", bestFor: "Fusion Outfits & Night Outs" },
      { name: "Messy Textured Braid", description: "Loosely pulled braid embellished with small floral pins or delicate baby's breath.", bestFor: "Casual Day Out & Sangeet" }
    ],
    jewellery: {
      earrings: "Statement Chandbaali or Jhumkas encrusted with Kundan and pearl drops",
      necklace: "Layered choker set or a delicate pendant chain depending on neckline depth",
      bangles: "Mix of metallic antique gold bangles interspersed with matching color glass bangles",
      rings: "Single oversized statement cocktail ring on the right index finger",
      maangtika: "Teardrop Polki Maang Tikka pinned centered along the hair parting"
    },
    accessories: {
      footwear: "Embroidered 2.5-inch block heel juttis or metallic strap sandals for comfort",
      handbag: "Structured velvet box clutch with zardosi work or a handcrafted potli bag",
      belt: "Slim embroidered fabric waist belt to cinch the waist comfortably",
      dupattaStyles: [
        "Classic Single Shoulder Drape pinned securely at the shoulder seam",
        "Elbow Carry Pallu allowing front bodice embroidery to show fully",
        "Gujarati Front Pleat Drape for maximum border visibility"
      ],
      layering: "Pair with a matching sheer embroidered shrug or a rich contrast pashmina shawl"
    },
    occasions: [
      { name: "Wedding", emoji: "💍", suitability: "high", tip: "Pair with heavy Kundan jewellery and a sleek Juda for full royal impact." },
      { name: "Festival", emoji: "🪔", suitability: "high", tip: "Style with Chandbaali earrings and fresh flowers in your hair." },
      { name: "Party", emoji: "🎉", suitability: "high", tip: "Opt for open curls, bold lipstick, and a metallic clutch." },
      { name: "Date Night", emoji: "💕", suitability: "medium", tip: "Keep jewellery minimal and let the outfit silhouette speak." },
      { name: "Office", emoji: "💼", suitability: "medium", tip: "Tone down accessories to a simple stud earring and structured tote." },
      { name: "College", emoji: "🎓", suitability: "medium", tip: "Pair with casual flats and a boho sling bag." },
      { name: "Travel", emoji: "✈️", suitability: "low", tip: "Opt for flexible stretch cotton sets for long transit comfort." }
    ],
    makeup: {
      overallLook: "Radiant Goddess — glowing skin, defined eyes, and warm lip accent",
      foundation: "Semi-matte dewy foundation with liquid illuminator mixed in",
      lipstick: { shade: "Rose Velvet", hex: "#a73d56", family: "Berry Rose", why: "Echoes the warmth of the outfit without overwhelming your natural facial features" },
      eyeliner: "Precision winged black liquid liner with kohl smoked along lower lashline",
      eyeshadow: "Gold metallic shimmer on inner lid blended into warm plum crease",
      blush: "Warm peach-pink blush dusted along cheekbones",
      highlighter: "Champagne gold highlighter along high cheekbones and cupid's bow",
      nails: "Gel polish in classic ruby wine or metallic rose gold"
    },
    poses: [
      { name: "Royal Standing Pose", emoji: "🧍", how: "Stand 45 degrees to the camera, shoulders back, one hand gently touching your waist.", bestFor: "Full-length outfit silhouette shots" },
      { name: "Graceful Twirl", emoji: "🌀", how: "Hold hem gently and spin slowly while looking over your shoulder with a soft smile.", bestFor: "Showcasing flare and movement" },
      { name: "Over the Shoulder Glance", emoji: "🌅", how: "Turn your back to camera, then glance back softly over your left shoulder.", bestFor: "Highlighting back design & hairstyle" },
      { name: "Sitting Regal", emoji: "🪑", how: "Sit on a decorative chair or stairs, spread dupatta gracefully beside you.", bestFor: "Portraits and close-up jewelry shots" },
      { name: "Dupatta Hold", emoji: "🧣", how: "Gently hold the edge of your dupatta near your collarbone with eyes slightly lowered.", bestFor: "Traditional festive shots" },
      { name: "Candid Walking", emoji: "📸", how: "Walk slowly towards camera looking down and smiling naturally.", bestFor: "Dynamic lifestyle lookbook photos" },
      { name: "Traditional Namaste", emoji: "🙏", how: "Join hands in gentle Namaste gesture near chest with a warm smile.", bestFor: "Cultural ceremony photos" },
      { name: "Side Profile", emoji: "↩️", how: "Turn sideways to camera, head tilted slightly upward into the natural light.", bestFor: "Highlighting earring profile & jawline" },
      { name: "Mirror Selfie", emoji: "🤳", how: "Hold phone at chest level, tilt head softly, look at the mirror reflection.", bestFor: "Quick social media story posts" }
    ],
    inspirations: top5Dresses,
    shopping: [
      { category: "Dress Recommendation", emoji: "👗", item: primaryTitle, desc: `Available at top boutiques & online stores in ${primaryFab}`, affordable: budget === 'affordable' ? "Biba / FabIndia (₹2,500–₹4,000)" : "Meena Bazaar / Kalki (₹6,000–₹12,000)", premium: "Ritu Kumar / Anita Dongre (₹15,000+)", trending: "Custom Boutique Tailored" },
      { category: "Dupattas", emoji: "🧣", item: `${primaryColors[2]} Sheer Dupatta`, desc: "Chikankari border work or gold zari weave", affordable: "Craftsvilla / Myntra (₹600–1200)", premium: "Ritu Kumar (₹3500+)", trending: "Tissue Metallic Handloom" },
      { category: "Jewellery", emoji: "💎", item: "Kundan & Pearl Chandbaali Set", desc: "Antique gold finish with teardrop pearl drops", affordable: "Rubans / Zaveri Pearls (₹800–1800)", premium: "Tanishq / Sabyasachi (₹15000+)", trending: "Uncut Polki Chokers" },
      { category: "Footwear", emoji: "👠", item: "Hand-Embroidered Block Heel Mojri", desc: "Padded sole for 8-hour comfortable wear", affordable: "Myntra / Local Boutique (₹1200–2500)", premium: "Needledust / Fizzy Goblet (₹4500+)", trending: "Mirror Work Juttis" },
      { category: "Bags", emoji: "👜", item: "Zardosi Embroidered Box Clutch", desc: "Metallic frame closure with detachable chain strap", affordable: "Baggit / Code (₹900–1800)", premium: "Raw Mango / Sabyasachi (₹8000+)", trending: "Velvet Pearl Potli" }
    ],
    tips: {
      dos: [
        "Do steam iron silk and organza garments before wearing to remove fold creases.",
        "Do select dress fabrics that complement your event length and room temperature.",
        "Do pin dupattas at shoulder seams using fabric-matching safety pins.",
        "Do spray perfume on pulse points BEFORE putting on metallic jewellery to avoid tarnish.",
        "Do carry a touch-up lipstick and compact powder in your clutch for long events."
      ],
      donts: [
        "Don't select a dress silhouette that restricts movement if you plan on dancing.",
        "Don't mix silver and gold metals excessively unless opting for an intentional dual-tone set.",
        "Don't wear uncomfortable stilettos on grass or long festive venues — choose block heels."
      ],
      seasonal: "Opt for lightweight silk-cotton or organza in summer; select rich velvet or mulberry silk in winter.",
      bodyType: `For ${body} body types: Choose structured cinched waistlines that define your waist while allowing the skirt flare to balance your proportion.`,
      confidence: "Stand tall with relaxed shoulders! High fashion is 20% garment and 80% posture and inner confidence. Smile warmly and own your unique radiance."
    },
    ratings: {
      elegance: { score: 10, comment: "Exceptional silhouette & regal presence" },
      trendiness: { score: 9, comment: "Top trending recommendation for this occasion" },
      colorCoordination: { score: 10, comment: "Flawless palette match tailored to your vibe" },
      occasionSuitability: { score: 10, comment: "100% matched for your target occasion" },
      overall: { score: 10, comment: "Ideal #1 dress selection recommendation" }
    }
  };
}

// ================================================================
// SMART AI FASHION EXPERT ENGINE (NO KEY REQUIRED)
// ================================================================
function generateSmartFashionAnalysis(hasImage, textDesc, ctx) {
  const txt = (textDesc || '').toLowerCase();
  
  // Detect Garment Type
  let outfitType = "Ethnic Fusion Outfit";
  let fabric = "Silk Blend";
  let neckline = "Boat Neckline";
  let sleeveType = "3/4 Sleeves";
  let overallStyle = "Elegant Fusion";
  let detectedOccasion = ctx.occasion || "Festive & Party Wear";
  let primaryColor = "Royal Sapphire";
  let primaryHex = "#1d3557";
  let secondaryColor = "Antique Gold";
  let secondaryHex = "#c9a84c";
  let accentColor = "Deep Crimson";
  let accentHex = "#9b111e";

  if (txt.includes('saree') || txt.includes('sari')) {
    outfitType = "Traditional Silk Saree";
    fabric = txt.includes('banarasi') ? "Banarasi Silk" : txt.includes('georgette') ? "Chiffon Georgette" : "Kanjeevaram Silk";
    neckline = "Deep U-Neck Blouse with Zari Piping";
    sleeveType = "Elbow-Length Embroidered Sleeves";
    overallStyle = "Classic Royal Heritage";
    if (!ctx.occasion) detectedOccasion = "Wedding Reception & Festivals";
  } else if (txt.includes('kurti') || txt.includes('kurta')) {
    outfitType = "Designer A-Line Kurti";
    fabric = txt.includes('cotton') ? "Fine Chanderi Cotton" : "Georgette Silk";
    neckline = "Keyhole Collar Neckline";
    sleeveType = "3/4 Sleeves with Cuffs";
    overallStyle = "Contemporary Indo-Western";
    if (!ctx.occasion) detectedOccasion = "Casual Day Out & College";
  } else if (txt.includes('lehenga')) {
    outfitType = "Embellished Lehenga Choli";
    fabric = "Velvet & Tulle Net";
    neckline = "Sweetheart Neckline with Scalloped Border";
    sleeveType = "Cap Sleeves / Off-Shoulder";
    overallStyle = "Bridal & Glamour";
    if (!ctx.occasion) detectedOccasion = "Grand Wedding & Sangeet";
  } else if (txt.includes('dress') || txt.includes('gown') || txt.includes('western')) {
    outfitType = "Sophisticated Midi Dress";
    fabric = "Premium Satin Chiffon";
    neckline = "V-Neckline Wrap Style";
    sleeveType = "Puff Sleeves";
    overallStyle = "Modern Chic Western";
    if (!ctx.occasion) detectedOccasion = "Party Night & Date Night";
  }

  // Detect Colors from Text
  if (txt.includes('red') || txt.includes('burgundy') || txt.includes('maroon')) {
    primaryColor = "Rich Deep Crimson"; primaryHex = "#800020";
    secondaryColor = "Antique Gold Zari"; secondaryHex = "#d4af37";
    accentColor = "Ivory Cream"; accentHex = "#fffdd0";
  } else if (txt.includes('blue') || txt.includes('navy')) {
    primaryColor = "Royal Sapphire Blue"; primaryHex = "#002366";
    secondaryColor = "Champagne Metallic Gold"; secondaryHex = "#e6c687";
    accentColor = "Coral Pearl"; accentHex = "#f08080";
  } else if (txt.includes('green') || txt.includes('emerald')) {
    primaryColor = "Deep Emerald Green"; primaryHex = "#046307";
    secondaryColor = "Burnished Gold"; secondaryHex = "#c5a059";
    accentColor = "Blush Pink"; accentHex = "#ffb6c1";
  } else if (txt.includes('pink') || txt.includes('rose') || txt.includes('magenta')) {
    primaryColor = "Vibrant Rose Pink"; primaryHex = "#e0115f";
    secondaryColor = "Pearl Silver"; secondaryHex = "#e5e4e2";
    accentColor = "Deep Berry"; accentHex = "#4a0e17";
  } else if (txt.includes('black') || txt.includes('dark')) {
    primaryColor = "Midnight Black Velvet"; primaryHex = "#121212";
    secondaryColor = "Rose Gold Shimmer"; secondaryHex = "#b76e79";
    accentColor = "Emerald Sparkle"; accentHex = "#50c878";
  }

  // Personalization Adjustments
  const bodyTip = ctx.bodyType === 'pear' ? "A-line flares balance hips seamlessly while highlighting the slender waist." :
                  ctx.bodyType === 'hourglass' ? "Cinch at the waist with a thin belt or defined embroidery to celebrate natural curves." :
                  ctx.bodyType === 'petite' ? "Monochromatic color pairing with nude heels visually elongates your silhouette." :
                  ctx.bodyType === 'plus-size' ? "Vertical border designs and structured necklines create a long, graceful line." :
                  "The silhouette flows gracefully, creating balanced proportions and effortless elegance.";

  const seasonalAdvice = ctx.season === 'summer' ? "Opt for breathable cotton-silk or organza dupattas. Keep makeup dewy with waterproof setting spray." :
                         ctx.season === 'winter' ? "Layer with a rich velvet shawl, embroidered jacket, or pashmina stole for warmth and grandeur." :
                         ctx.season === 'monsoon' ? "Choose ankle-length hemlines and waterproof block heel mojris to prevent splash stains." :
                         "Transition seamlessly across weather by opting for lightweight silk layering and adaptable accessories.";

  return {
    outfitAnalysis: {
      outfitType: outfitType,
      colors: [primaryColor, secondaryColor, accentColor],
      patterns: "Handcrafted intricate border embroidery, delicate thread motifs, and subtle metallic weave accents",
      fabric: fabric,
      neckline: neckline,
      sleeveType: sleeveType,
      overallStyle: overallStyle,
      occasion: detectedOccasion,
      detailedDescription: `A breathtaking ${outfitType} rendered in ${primaryColor} with accents of ${secondaryColor}. Designed with a sophisticated ${neckline} and ${sleeveType}, this ensemble blends timeless cultural heritage with high-fashion allure.`
    },
    colorPalette: {
      dupattaColor: { color: `${accentColor} Organza`, hex: accentHex, reason: `Softens the intensity of ${primaryColor} and adds ethereal contrast` },
      bottomWearColor: { color: `${secondaryColor} Silk`, hex: secondaryHex, reason: "Harmonizes with the border embroidery for a cohesive royal aesthetic" },
      handbagColor: { color: `${secondaryColor} Metallic Clutch`, hex: secondaryHex, reason: "Adds a touch of luxury without distracting from the outfit's embroidery" },
      jewelleryMetal: { color: "Antique Gold / Polki", hex: "#d4af37", reason: "Complements warm undertones and elevates rich fabric colors" },
      footwearColor: { color: "Nude Gold Mojris", hex: "#e6c687", reason: "Elongates the leg line while maintaining traditional festive charm" },
      makeupPalette: { color: "Warm Terracotta & Gold Shimmer", hex: "#c86d51", reason: "Harmonizes perfectly with the outfit's color spectrum" },
      nailPolish: { color: `${primaryColor} Gel Polish`, hex: primaryHex, reason: "Creates a polished, high-fashion monochrome touch" },
      blazerColor: { color: "Contrast Embroidered Shrug", hex: primaryHex, reason: "Perfect for cool evenings or formal layering" }
    },
    hairstyles: [
      { name: "Low Braided Juda with Mogra", description: "Sleek side-parted low bun wrapped with fresh white jasmine or gold hair pins.", bestFor: "Weddings & Ceremonies" },
      { name: "Hollywood Soft Glam Curls", description: "Voluminous open waves with one side pinned behind the ear using a pearl slide clip.", bestFor: "Receptions & Evening Parties" },
      { name: "Royal Half-Up Crown Twist", description: "Twisted front sections pinned securely at the crown, allowing soft waves to flow down.", bestFor: "Festivals & Mehendi" },
      { name: "Sleek High Ponytail with Wrap", description: "High ponytail wrapped with a strand of hair for a clean, sharp, modern edge.", bestFor: "Fusion Outfits & Night Outs" },
      { name: "Messy Textured Side Braid", description: "Loosely pulled braid embellished with small floral pins or delicate baby's breath.", bestFor: "Casual Day Out & Sangeet" }
    ],
    jewellery: {
      earrings: "Statement Chandbaali or Jhumkas encrusted with Kundan and pearl drops",
      necklace: "Layered choker set or a delicate pendant chain depending on neckline depth",
      bangles: "Mix of metallic antique gold bangles interspersed with matching color glass bangles",
      rings: "Single oversized statement cocktail ring on the right index finger",
      maangtika: "Teardrop Polki Maang Tikka pinned centered along the hair parting"
    },
    accessories: {
      footwear: "Embroidered 2.5-inch block heel juttis or metallic strap sandals for comfort",
      handbag: "Structured velvet box clutch with zardosi work or a handcrafted potli bag",
      belt: "Slim embroidered fabric waist belt to cinch the waist comfortably",
      dupattaStyles: [
        "Classic Single Shoulder Drape pinned securely at the shoulder seam",
        "Elbow Carry Pallu allowing front bodice embroidery to show fully",
        "Gujarati Front Pleat Drape for maximum border visibility"
      ],
      layering: "Pair with a matching sheer embroidered shrug or a rich contrast pashmina shawl"
    },
    occasions: [
      { name: "Wedding", emoji: "💍", suitability: "high", tip: "Pair with heavy Kundan jewellery and a sleek Juda for full royal impact." },
      { name: "Festival", emoji: "🪔", suitability: "high", tip: "Style with Chandbaali earrings and fresh flowers in your hair." },
      { name: "Party", emoji: "🎉", suitability: "high", tip: "Opt for open curls, bold lipstick, and a metallic clutch." },
      { name: "Date Night", emoji: "💕", suitability: "medium", tip: "Keep jewellery minimal and let the outfit silhouette speak." },
      { name: "Office", emoji: "💼", suitability: "medium", tip: "Tone down accessories to a simple stud earring and structured tote." },
      { name: "College", emoji: "🎓", suitability: "medium", tip: "Pair with casual flats and a boho sling bag." },
      { name: "Travel", emoji: "✈️", suitability: "low", tip: "Opt for flexible stretch cotton sets for long transit comfort." }
    ],
    makeup: {
      overallLook: "Regal Glowing Goddess — radiant skin, defined eyes, and rich lip accent",
      foundation: "Semi-matte dewy foundation with liquid illuminator mixed in",
      lipstick: { shade: "Deep Rose Velvet", hex: "#a73d56", family: "Berry Rose", why: "Echoes the warmth of the outfit without overwhelming your natural facial features" },
      eyeliner: "Precision winged black liquid liner with kohl smoked along lower lashline",
      eyeshadow: "Gold metallic shimmer on inner lid blended into warm plum crease",
      blush: "Warm peach-pink blush dusted along cheekbones",
      highlighter: "Champagne gold highlighter along high cheekbones and cupid's bow",
      nails: "Gel polish in classic ruby wine or metallic rose gold"
    },
    poses: [
      { name: "Royal Standing Pose", emoji: "🧍", how: "Stand 45 degrees to the camera, shoulders back, one hand gently touching your waist.", bestFor: "Full-length outfit silhouette shots" },
      { name: "Graceful Twirl", emoji: "🌀", how: "Hold hem gently and spin slowly while looking over your shoulder with a soft smile.", bestFor: "Showcasing flare and movement" },
      { name: "Over the Shoulder Glance", emoji: "🌅", how: "Turn your back to camera, then glance back softly over your left shoulder.", bestFor: "Highlighting back design & hairstyle" },
      { name: "Sitting Regal", emoji: "🪑", how: "Sit on a decorative chair or stairs, spread dupatta gracefully beside you.", bestFor: "Portraits and close-up jewelry shots" },
      { name: "Dupatta Hold", emoji: "🧣", how: "Gently hold the edge of your dupatta near your collarbone with eyes slightly lowered.", bestFor: "Traditional festive shots" },
      { name: "Candid Walking", emoji: "📸", how: "Walk slowly towards camera looking down and smiling naturally.", bestFor: "Dynamic lifestyle lookbook photos" },
      { name: "Traditional Namaste", emoji: "🙏", how: "Join hands in gentle Namaste gesture near chest with a warm smile.", bestFor: "Cultural ceremony photos" },
      { name: "Side Profile", emoji: "↩️", how: "Turn sideways to camera, head tilted slightly upward into the natural light.", bestFor: "Highlighting earring profile & jawline" },
      { name: "Mirror Selfie", emoji: "🤳", how: "Hold phone at chest level, tilt head softly, look at the mirror reflection.", bestFor: "Quick social media story posts" }
    ],
    inspirations: [
      { title: "Royal Heritage Luxe", emoji: "🌸", description: "Deep jewel-toned silk paired with antique gold Polki sets and traditional mojris.", occasion: "Wedding / Gala", colorStory: `${primaryColor} + Gold` },
      { title: "Modern Indo-Western", emoji: "💫", description: "Clean structured silhouette paired with statement earrings and metallic block heels.", occasion: "Cocktail / Party", colorStory: `${secondaryColor} + Silver` },
      { title: "Festive Bloom", emoji: "✨", description: "Ethereal organza textures with floral hair pins and warm berry lip makeup.", occasion: "Puja / Festival", colorStory: `${accentColor} + Ivory` },
      { title: "Boho Chic Fusion", emoji: "🌿", description: "Layered mirror work accessories with oxidized silver jewellery and soft braided hair.", occasion: "Mehendi / Day Out", colorStory: "Earthy Neutrals" }
    ],
    shopping: [
      { category: "Dupattas", emoji: "🧣", item: `${accentColor} Organza / Silk Dupatta`, desc: "Look for chikankari border work or gold zari weave", affordable: "FabIndia / Craftsvilla (₹600–1200)", premium: "Ritu Kumar / Anita Dongre (₹3500+)", trending: "Tissue Metallic Handloom" },
      { category: "Jewellery", emoji: "💎", item: "Kundan & Pearl Chandbaali Set", desc: "Antique gold finish with teardrop pearl drops", affordable: "Rubans / Zaveri Pearls (₹800–1800)", premium: "Tanishq / Sabyasachi Jewellery (₹15000+)", trending: "Uncut Polki Chokers" },
      { category: "Footwear", emoji: "👠", item: "Hand-Embroidered Block Heel Mojri", desc: "Padded sole for 8-hour comfortable wear", affordable: "Coral Haze / Myntra (₹1200–2500)", premium: "Needledust / Fizzy Goblet (₹4500+)", trending: "Mirror Work Juttis" },
      { category: "Bags", emoji: "👜", item: "Zardosi Embroidered Box Clutch", desc: "Metallic frame closure with detachable chain strap", affordable: "Baggit / Code (₹900–1800)", premium: "Sabyasachi / Raw Mango (₹8000+)", trending: "Velvet Pearl Potli" },
      { category: "Makeup", emoji: "💄", item: "Rose Berry Lipstick & Highlight Kit", desc: "Long-lasting matte liquid lipstick with champagne highlighter", affordable: "Maybelline / SUGAR (₹700–1200)", premium: "MAC / Charlotte Tilbury (₹3500+)", trending: "Rare Beauty Soft Pinch Tint" }
    ],
    tips: {
      dos: [
        "Do steam iron silk and organza garments before wearing to remove fold creases.",
        "Do wear skin-tone innerwear for a seamless silhouette under fine fabrics.",
        "Do pin dupattas at shoulder seams using fabric-matching safety pins.",
        "Do spray perfume on pulse points BEFORE putting on metallic jewellery to avoid tarnish.",
        "Do carry a touch-up lipstick and compact powder in your clutch for long events."
      ],
      donts: [
        "Don't mix silver and gold metals excessively unless opting for an intentional dual-tone set.",
        "Don't wear uncomfortable stilettos on grass or long festive dancing venues — choose block heels.",
        "Don't over-accessorize both neck and ears if your outfit has heavy neck embroidery."
      ],
      seasonal: seasonalAdvice,
      bodyType: bodyTip,
      confidence: "Stand tall with relaxed shoulders! High fashion is 20% garment and 80% posture and inner confidence. Smile warmly and own your unique radiance."
    },
    ratings: {
      elegance: { score: 9, comment: "Regal silhouette with sophisticated detailing" },
      trendiness: { score: 9, comment: "Perfect blend of heritage craftsmanship & current trends" },
      colorCoordination: { score: 10, comment: "Harmonious palette that enhances natural skin glow" },
      occasionSuitability: { score: 9, comment: "Versatile fit for festive, party, and wedding celebrations" },
      overall: { score: 9, comment: "Stunning complete ensemble — polished & fashion-forward" }
    }
  };
}

// ================================================================
// ANALYZE OUTFIT (MAIN ENTRYPOINT - IMAGE, TEXT & DRESS FINDER)
// ================================================================
async function analyzeOutfit() {
  hideError();

  const isFinder = APP.currentTab === 'finder';
  const hasImage = APP.currentTab === 'image' && APP.imageBase64;
  const textDesc = (document.getElementById('outfit-textarea')?.value || '').trim();
  const hasText = APP.currentTab === 'text' && textDesc.length >= 10;

  if (!isFinder && !hasImage && !hasText) {
    showError(APP.currentTab === 'image'
      ? 'Please upload an outfit image first.'
      : 'Please describe your outfit (at least 10 characters).');
    return;
  }

  const ctx = {
    hasImage,
    bodyType: document.getElementById('body-type-select')?.value || '',
    season: document.getElementById('season-select')?.value || '',
    occasion: document.getElementById('occasion-prefill')?.value || '',
    stylePref: document.getElementById('style-pref')?.value || '',
  };

  const finderCtx = {
    category: document.getElementById('finder-category')?.value || 'all',
    colorVibe: document.getElementById('finder-color-vibe')?.value || 'jewel',
    budget: document.getElementById('finder-budget')?.value || 'affordable',
    fabric: document.getElementById('finder-fabric')?.value || 'any',
    bodyType: ctx.bodyType,
    season: ctx.season,
    occasion: ctx.occasion,
    stylePref: ctx.stylePref,
  };

  const btn = document.getElementById('btn-analyze');
  if (btn) btn.disabled = true;
  const resSec = document.getElementById('results-section');
  if (resSec) resSec.classList.remove('show');

  // Update loading texts dynamically
  const lTitle = document.getElementById('loading-title-text');
  const lSub = document.getElementById('loading-sub-text');
  if (lTitle && lSub) {
    if (isFinder) {
      lTitle.textContent = "Selecting Your Perfect Dress…";
      lSub.textContent = "Our AI is curating top dress recommendations & styling guide";
    } else {
      lTitle.textContent = "Styling Your Outfit…";
      lSub.textContent = "Our AI is crafting your personalized style report";
    }
  }

  startLoading();
  const loadPan = document.getElementById('loading-panel');
  if (loadPan) loadPan.scrollIntoView({ behavior: 'smooth', block: 'center' });

  setTimeout(async () => {
    try {
      let data;
      if (isFinder) {
        data = generateDressSelectionGuide(finderCtx);
      } else {
        // Secure backend Gemini call. The browser never receives the API key.
        data = await callGemini(hasImage, textDesc, ctx);
      }

      if (!data) throw new Error('The fashion service returned no analysis.');
      APP.currentResult = { data, timestamp: Date.now(), imageBase64: APP.imageBase64 };
      renderResults(data);
    } catch (error) {
      console.error('[Fashion Analysis Error]', error);
      showError(error.message || 'Fashion analysis failed. Please try again.');
    } finally {
      stopLoading();
      if (btn) btn.disabled = false;
    }
  }, 1600);
}

// ================================================================
// CALL GEMINI API (OPTIONAL)
// ================================================================
async function callGemini(hasImage, textDesc, ctx) {
  const images = hasImage ? [{
    data_url: `data:${APP.imageMime || 'image/jpeg'};base64,${APP.imageBase64}`
  }] : [];

  const resp = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      feature: 'stylist',
      prompt: buildPrompt(ctx, hasImage, textDesc),
      images,
      body_type: ctx.bodyType || null,
      season: ctx.season || null,
      occasion: ctx.occasion || null,
      style_vibe: ctx.stylePref || null
    })
  });

  if (!resp.ok) {
    const e = await resp.json().catch(() => ({}));
    throw new Error(e?.detail || e?.message || `HTTP ${resp.status}`);
  }

  const json = await resp.json();
  if (json.provider_available === false) throw new Error(json.message);
  if (json.text) throw new Error('The provider returned text instead of a complete fashion report.');
  return json;
}

function buildPrompt(ctx, hasImage, textDesc) {
  const source = hasImage
    ? 'Analyze only the uploaded outfit image.'
    : `Analyze the user-provided outfit description, and do not claim to have seen an image: ${textDesc}`;
  return `${source} Return one valid JSON object, no markdown, with these keys:
outfitAnalysis {outfitType, colors (array of visible colour names), patterns, fabric, neckline, sleeveType, overallStyle, occasion, detailedDescription};
colorPalette {dupattaColor, bottomWearColor, handbagColor, jewelleryMetal, footwearColor, makeupPalette, nailPolish, blazerColor}, each a {color, hex, reason} object;
hairstyles (array of {name, description, bestFor});
jewellery {earrings, necklace, bangles, ...} with short descriptive fields;
accessories {footwear, handbag, belt, dupatta, ...} with short descriptive fields;
occasions (array of {name, reason});
makeup {palette, eyes, lips, ...};
poses (array of {name, description});
inspirations (array of {title, description});
shopping (array of {category, item, desc, affordable, premium, trending});
tips {dos: string[], donts: string[], seasonal, bodyType, confidence};
ratings {elegance, trendiness, colorCoordination, occasionSuitability, overall}, each {score: integer 1-10, comment}.
Use visual observations only for the outfit's physical properties; label uncertain materials as appearance-based. Give practical styling suggestions. Preferences: body type=${ctx.bodyType || 'unspecified'}, season=${ctx.season || 'unspecified'}, occasion=${ctx.occasion || 'unspecified'}, style=${ctx.stylePref || 'unspecified'}. Keep explanations concise and fashion-focused.`;
}

// ================================================================
// DEMO DATA
// ================================================================
const DEMO_DATA = {
  outfitAnalysis: {
    outfitType: "Silk Anarkali Kurta",
    colors: ["Deep Burgundy", "Antique Gold", "Ivory"],
    patterns: "Heavy zardosi embroidery with floral and paisley motifs on bodice, gold thread work on hem",
    fabric: "Mulberry Silk",
    neckline: "Sweetheart neckline with golden scalloped trim",
    sleeveType: "Full sleeves with embroidered cuffs",
    overallStyle: "Royal Traditional",
    occasion: "Festive / Wedding Reception",
    detailedDescription: "An exquisite deep burgundy silk Anarkali that commands attention with its rich zardosi embroidery and graceful floor-length silhouette. The heavy gold thread work on the bodice creates a jewel-like shimmer under warm lighting. A masterpiece of traditional craftsmanship that blends Mughal-era opulence with modern wearability."
  },
  colorPalette: {
    dupattaColor: { color: "Ivory Net with Gold Border", hex: "#f8f5e4", reason: "Ivory softens the rich burgundy and makes gold embroidery pop elegantly" },
    bottomWearColor: { color: "Antique Gold", hex: "#c8a96e", reason: "Complements the embroidery and creates a monochromatic luxurious effect" },
    handbagColor: { color: "Deep Champagne", hex: "#b89a6a", reason: "Warm metallic tones harmonize with the golden embellishments" },
    jewelleryMetal: { color: "Antique Gold", hex: "#b8860b", reason: "Antique gold finish perfectly matches the zardosi work tone" },
    footwearColor: { color: "Deep Champagne", hex: "#c4a25a", reason: "Golden footwear grounds the look and ties all metallic elements together" },
    makeupPalette: { color: "Warm Berry & Copper", hex: "#8b2252", reason: "Deep berry tones echo the outfit's richness without competing with it" },
    nailPolish: { color: "Deep Wine Red", hex: "#722f37", reason: "A slightly deeper burgundy creates a polished tonal nail look" },
    blazerColor: { color: "Not Recommended", hex: "#3a2a2a", reason: "This festive Anarkali is best worn standalone without additional layering" }
  },
  hairstyles: [
    { name: "Braided Bun (Juda)", description: "Create a thick side braid and wrap it into a low bun, secure with pins. Decorate with gold maang tikka and mogra flowers.", bestFor: "Wedding & festive occasions" },
    { name: "Voluminous Open Curls", description: "Use a large barrel curling iron for loose Hollywood curls. Keep one side pinned back with a jewelled clip.", bestFor: "Evening receptions & parties" },
    { name: "Royal Half-Up Twist", description: "Take the top sections, twist inward, and pin at the crown. Let the rest flow in soft waves.", bestFor: "Mehendi & sangeet ceremonies" },
    { name: "Sleek Low Bun", description: "Slick hair back with a glossy serum and form a tight, polished low chignon. Add pearl pins for subtle elegance.", bestFor: "Formal receptions & dinners" },
    { name: "Accessories-Rich Blowout", description: "Blow dry for volume and straighten. Layer gold pins, a statement maang tikka, and small flower bunches along the side.", bestFor: "Daytime wedding functions" }
  ],
  jewellery: {
    earrings: "Heavy gold jhumkas (bell-shaped drops) with ruby or garnet stones. Alternatively, long gold chaandbaali earrings with enamel work would frame the face beautifully.",
    necklace: "A layered kundan or polki necklace set with deep red stones. A choker combined with a longer necklace adds royalty and dimension.",
    bangles: "A set of antique gold bangles — mix of plain gold with meenakari ones. Add 2-3 deep red glass bangles for a traditional touch.",
    rings: "A cocktail ring with a large red stone (ruby or garnet) in an antique gold setting. Keep other rings minimal.",
    maangtika: "A golden maang tikka with a teardrop ruby or garnet pendant — a must for this bridal-weight outfit."
  },
  accessories: {
    footwear: "Block heel mojris or embroidered juttis in antique gold or champagne. A 2-3 inch block heel ensures comfort during long events while adding height.",
    handbag: "A structured box clutch or potli bag in antique gold brocade or velvet. Avoid large bags — a compact embellished clutch completes the festive look.",
    belt: null,
    dupattaStyles: [
      "Classic drape: over one shoulder, pinned at the bodice — traditional and effortless",
      "Double pallu: draped over both arms from the elbows, letting the embroidery show on each side",
      "Veil-style: pin the dupatta at the crown and let it fall as a graceful veil — perfect for ceremonies"
    ],
    layering: "No layering recommended. This Anarkali is a complete statement look. A light pashmina shawl in ivory or gold can be added for cooler evenings."
  },
  occasions: [
    { name: "Wedding", emoji: "💍", suitability: "high", tip: "Perfect as a guest or bridesmaid outfit. Pair with heavy kundan jewellery and a polished bun." },
    { name: "Reception", emoji: "🥂", suitability: "high", tip: "The rich silk and embroidery shine under reception lighting. Add statement earrings." },
    { name: "Festival", emoji: "🪔", suitability: "high", tip: "Ideal for Diwali, Navratri, or Eid celebrations. Pair with chaandbaali and kolhapuri footwear." },
    { name: "Mehendi/Sangeet", emoji: "💛", suitability: "high", tip: "Perfect for function days. Keep accessories lighter for dancing comfort." },
    { name: "Party", emoji: "🎉", suitability: "medium", tip: "Works for upscale cocktail parties. Style with modern accessories for a fusion look." },
    { name: "Office", emoji: "💼", suitability: "low", tip: "Too festive for most offices. Consider a simpler kurta for professional settings." },
    { name: "Casual Outing", emoji: "☀️", suitability: "low", tip: "The weight and formality of this piece isn't suited for casual outings." }
  ],
  makeup: {
    overallLook: "A regal, glowing Indian bridal-inspired makeup look. Focus on dramatic eyes with golden highlights and a bold berry lip that echoes the outfit's richness.",
    foundation: "Full-coverage matte foundation 1-2 shades lighter than your skin, set with translucent powder to control shine through long events.",
    lipstick: { shade: "Deep Berry Rose", hex: "#7b2d5a", family: "Berry / Mauve", why: "Complements the burgundy outfit while keeping focus on the face without clashing" },
    eyeliner: "Thick, winged kajal liner on the waterline paired with a precise black liquid liner wing. Extend the wing upward for a cat-eye effect.",
    eyeshadow: "Warm copper on the lid, deep plum in the crease, gold shimmer on the inner corner. Blend outward for a smoky festive eye.",
    blush: "Rose-gold blush dusted on the cheekbones and temples. Keep it warm-toned to complement the outfit.",
    highlighter: "Apply gold liquid highlighter on the cheekbone, cupid's bow, and the bridge of the nose for that regal glow.",
    nails: "Deep wine red gel polish — Essie 'Bordeaux' or OPI 'Lincoln Park After Dark'. Keep nails oval-shaped and medium length."
  },
  poses: [
    { name: "Royal Standing", emoji: "🧍", how: "Stand straight with one hand on the hip. Turn your body 45° away from the camera. Chin slightly down.", bestFor: "Full-length outfit shots to show embroidery" },
    { name: "Twirl Pose", emoji: "🌀", how: "Hold the hem of the Anarkali and spin slowly while the photographer captures mid-twirl. Look at the camera with a slight smile.", bestFor: "Showing off the dramatic silhouette and embroidery" },
    { name: "Over-Shoulder Glance", emoji: "🌅", how: "Walk away from the camera, then look back over your shoulder. Let the dupatta trail behind.", bestFor: "Outdoor festive and wedding photography" },
    { name: "Sitting Grace", emoji: "🪑", how: "Sit on steps or a low surface with legs together at an angle. Arrange the outfit around you artistically.", bestFor: "Portraits and mehendi photography" },
    { name: "Dupatta Play", emoji: "🧣", how: "Hold the dupatta edges in both hands, extended outward. Look down or to the side softly.", bestFor: "Showcasing dupatta embroidery and draping" },
    { name: "Candid Walk", emoji: "📸", how: "Walk naturally towards or past the camera. Don't look directly at the lens — look ahead or at a friend.", bestFor: "Creating natural, magazine-style movement shots" },
    { name: "Traditional Namaste", emoji: "🙏", how: "Join hands in a gentle namaste, slight bow forward, soft smile. Dupatta lightly over head.", bestFor: "Cultural, wedding, and festive ceremony photography" },
    { name: "Side Profile", emoji: "↩️", how: "Turn completely sideways. Hands relaxed. Let the Anarkali flare show in its full glory.", bestFor: "Showing silhouette and outfit structure" },
    { name: "Mirror Selfie", emoji: "🤳", how: "Full-length mirror shot. Hold phone at chest height. Look at the mirror (not the phone) for a candid feel.", bestFor: "Instagram-worthy outfit-of-the-day shots" }
  ],
  inspirations: [
    { title: "Mughal Garden Romance", emoji: "🌸", description: "A deep teal silk Anarkali with silver thread embroidery and floral motifs, paired with a silver dupatta and antique silver jewellery. Inspired by Mughal courtly aesthetics.", occasion: "Wedding / Festive", colorStory: "Teal + Silver + Deep Green" },
    { title: "Desert Rose", emoji: "💫", description: "A rich terracotta Anarkali with gold and copper embroidery, paired with a peach dupatta, copper earrings, and caramel block heels. Earthy and regal.", occasion: "Sangeet / Mehendi", colorStory: "Terracotta + Copper + Peach" },
    { title: "Midnight Blue Majesty", emoji: "🌙", description: "A floor-length navy blue silk Anarkali with white and gold embroidery, crystal accents, and a sheer organza dupatta. Perfect for formal evenings.", occasion: "Reception / Gala", colorStory: "Navy Blue + Gold + Crystal White" },
    { title: "Jade Palace", emoji: "✨", description: "A deep emerald green raw silk Anarkali with red and gold zardosi embroidery. Gold kundan necklace, red bindi, and ivory dupatta. Rich and vibrant festive look.", occasion: "Diwali / Family Function", colorStory: "Emerald Green + Ruby Red + Gold" }
  ],
  shopping: [
    { category: "Dupattas", emoji: "🧣", item: "Ivory Net Dupatta with Gold Border", desc: "Look for chikankari or cutwork borders. Available at ethnic boutiques.", affordable: "Meena Bazaar (₹800–1500)", premium: "Ritu Kumar (₹3000+)", trending: "Handloom tissue dupattas" },
    { category: "Jewellery", emoji: "💎", item: "Kundan Choker Set with Earrings", desc: "Look for full kundan with ruby or garnet stones. Avoid overly shiny modern pieces.", affordable: "Tanishq silver-gold range (₹5000+)", premium: "Sabyasachi Jewellery or Amrapali (₹30000+)", trending: "Polki and uncut diamond sets" },
    { category: "Footwear", emoji: "👠", item: "Embroidered Block Heel Mojri", desc: "Look for antique gold or champagne with hand-embroidery. Avoid thin heels for comfort.", affordable: "Jaipur local markets or Myntra (₹1500–3000)", premium: "Needledust or Fizzy Goblet (₹5000+)", trending: "Customized hand-painted juttis" },
    { category: "Bags", emoji: "👜", item: "Gold Brocade Box Clutch", desc: "Structured clutch with clasp closure. Brocade, zardosi, or velvet fabric preferred.", affordable: "Aldo or local boutiques (₹1000–2500)", premium: "Zardozi box clutch from Delhi markets (₹4000+)", trending: "Potli bags with tassels and mirror work" },
    { category: "Makeup", emoji: "💄", item: "Berry Lip + Copper Eye Kit", desc: "Berry lipstick, warm brown eyeshadow palette, gold liner, rose gold highlighter.", affordable: "Maybelline (₹1500 total)", premium: "MAC + Charlotte Tilbury (₹8000+)", trending: "Rare Beauty Tint" }
  ],
  tips: {
    dos: [
      "Do invest in proper ironing — silk Anarkalis need professional steaming before wearing.",
      "Do wear a well-fitted strappy innerwear that matches your skin tone under the heavy blouse.",
      "Do practice walking in your footwear before the event — block heels can feel unfamiliar.",
      "Do carry a small safety pin kit — heavy embroidery can cause fabric shifts.",
      "Do apply setting spray over your makeup to keep it fresh through long events."
    ],
    donts: [
      "Don't over-accessorize — the outfit is the statement. Choose jewellery that complements, not competes.",
      "Don't wear a bulky shrug or jacket — it will hide the beautiful Anarkali silhouette.",
      "Don't choose thin stilettos — the outfit's weight and your event length require stable footwear."
    ],
    seasonal: "For summer events, opt for lighter fabrics like georgette or chiffon Anarkalis. This heavy silk version is perfect for indoor winter celebrations, air-conditioned venues, or evening outdoor events in cooler weather.",
    bodyType: "The A-line Anarkali silhouette is universally flattering. It cinches at the waist and flares outward, perfect for hourglass, pear, and plus-size figures. Petite women can opt for a shorter version to avoid looking overwhelmed.",
    confidence: "Own the grandeur of this outfit — stand tall, walk with purpose. Heavy festive clothes signal celebration, so match your energy to the outfit. A confident smile is your best accessory."
  },
  ratings: {
    elegance: { score: 9, comment: "Exceptionally regal and timeless" },
    trendiness: { score: 7, comment: "Classic traditional with modern relevance" },
    colorCoordination: { score: 9, comment: "Rich burgundy and gold is a perfect pairing" },
    occasionSuitability: { score: 10, comment: "Perfectly suited for festive and wedding events" },
    overall: { score: 9, comment: "A stunning, complete look ready to turn heads" }
  }
};

// ================================================================
// DEMO
// ================================================================
function runDemo() {
  APP.currentResult = { data: DEMO_DATA, timestamp: Date.now(), imageBase64: null, isDemo: true };
  const btn = document.getElementById('btn-analyze');
  if (btn) btn.disabled = false;
  const resSec = document.getElementById('results-section');
  if (resSec) resSec.classList.remove('show');

  startLoading();
  const anz = document.getElementById('analyzer');
  if (anz) anz.scrollIntoView({ behavior: 'smooth', block: 'start' });

  setTimeout(() => {
    stopLoading();
    renderResults(DEMO_DATA, true);
  }, 1600);
}

// ================================================================
// RENDER RESULTS
// ================================================================
function renderResults(data, isDemo = false) {
  const btn = document.getElementById('btn-analyze');
  if (btn) btn.disabled = false;
  if (isDemo) showToast('📸 Demo analysis loaded — showing sample Anarkali styling report!');

  const label = data.outfitAnalysis?.outfitType || 'Your Outfit';
  const lblEl = document.getElementById('results-outfit-label');
  if (lblEl) {
    lblEl.textContent = `${label} · ${data.outfitAnalysis?.occasion || ''} · ${new Date().toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}`;
  }

  renderRatings(data.ratings);

  const grid = document.getElementById('result-cards-grid');
  if (!grid) return;
  grid.innerHTML = '';

  const isSelectionGuide = (data.outfitAnalysis?.outfitType || '').includes('Selection Guide');

  const CARDS = [
    { emoji: '👗', title: isSelectionGuide ? 'Primary Dress Recommendation' : 'Outfit Analysis', sub: 'Fabric, colors & silhouette breakdown', delay: 0, fn: () => renderOutfitCard(data.outfitAnalysis) },
    { emoji: '🌟', title: isSelectionGuide ? 'Top 5 Recommended Dresses' : 'Style Inspirations', sub: isSelectionGuide ? 'Curated Top 5 Dress Options for you' : 'Similar outfit ideas to explore', delay: 0.06, fn: () => renderInspirationCard(data.inspirations) },
    { emoji: '🎨', title: 'Color Palette Guide', sub: '8 perfectly matched color picks', delay: 0.12, fn: () => renderColorCard(data.colorPalette) },
    { emoji: '💇', title: 'Hairstyle Ideas', sub: '5 curated hairstyle recommendations', delay: 0.18, fn: () => renderHairCard(data.hairstyles) },
    { emoji: '💎', title: 'Jewellery Guide', sub: 'Complete jewellery recommendations', delay: 0.24, fn: () => renderJewelCard(data.jewellery) },
    { emoji: '👠', title: 'Footwear & Accessories', sub: 'Footwear, bag, belt & layering', delay: 0.30, fn: () => renderAccessCard(data.accessories) },
    { emoji: '🧣', title: 'Dupatta Styling', sub: 'Draping styles & layering ideas', delay: 0.36, fn: () => renderDupattaCard(data.accessories) },
    { emoji: '📍', title: 'Best Occasions', sub: 'Where to wear this dress', delay: 0.42, fn: () => renderOccasionCard(data.occasions) },
    { emoji: '💄', title: 'Makeup Guide', sub: 'Full beauty look curated for you', delay: 0.48, fn: () => renderMakeupCard(data.makeup) },
    { emoji: '📸', title: 'Photo Pose Guide', sub: '9 poses for stunning photos', delay: 0.54, fn: () => renderPosesCard(data.poses) },
    { emoji: '🛍️', title: 'Shopping & Brand Guide', sub: 'Affordable, premium & trending picks', delay: 0.60, fn: () => renderShoppingCard(data.shopping) },
    { emoji: '💡', title: 'Fashion Tips & Selection Advice', sub: 'Do\'s, don\'ts & pro styling advice', delay: 0.66, fn: () => renderTipsCard(data.tips) },
  ];

  CARDS.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'r-card';
    el.setAttribute('role', 'listitem');
    el.style.animationDelay = `${c.delay}s`;
    el.innerHTML = `
      <div class="r-card-header" role="button" tabindex="0"
           aria-expanded="false" aria-label="Toggle ${c.title}"
           onclick="toggleCard(this)"
           onkeydown="if(event.key==='Enter'||event.key===' ')toggleCard(this)">
        <div class="r-card-hl">
          <div class="r-card-emoji" aria-hidden="true">${c.emoji}</div>
          <div>
            <div class="r-card-title">${c.title}</div>
            <div class="r-card-sub">${c.sub}</div>
          </div>
        </div>
        <div class="r-card-chevron" aria-hidden="true">⌄</div>
      </div>
      <div class="r-card-body">
        <div class="r-card-content">${c.fn()}</div>
      </div>`;
    grid.appendChild(el);
  });

  const first = grid.querySelector('.r-card-header');
  if (first) toggleCard(first);

  const section = document.getElementById('results-section');
  if (section) {
    section.classList.add('show');
    setTimeout(() => section.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }
}

function toggleCard(header) {
  const open = header.classList.toggle('open');
  header.setAttribute('aria-expanded', open);
  header.nextElementSibling.classList.toggle('open', open);
}

// ================================================================
// RATINGS RENDER
// ================================================================
const RATING_COLORS = { 9: '#c9a84c', 10: '#c9a84c', 8: '#a855f7', 7: '#ec4899', 6: '#14b8a6', 0: '#6b5f82' };
function ratingColor(s) { return RATING_COLORS[Math.min(10, Math.max(0, Math.round(s)))] || RATING_COLORS[0]; }

function renderRatings(r) {
  if (!r) return;
  const overall = r.overall?.score || r.overallStyle?.score || 8;
  const scoreEl = document.getElementById('rating-overall-score');
  if (scoreEl) scoreEl.textContent = `${overall}/10`;
  const commEl = document.getElementById('rating-comment');
  if (commEl) commEl.textContent = r.overall?.comment || '';

  const items = [
    { key: 'elegance',            label: 'Elegance',     emoji: '✨' },
    { key: 'trendiness',          label: 'Trendiness',   emoji: '🔥' },
    { key: 'colorCoordination',   label: 'Color Match',  emoji: '🎨' },
    { key: 'occasionSuitability', label: 'Occasion Fit', emoji: '🎯' },
    { key: 'overall',             label: 'Overall',      emoji: '⭐' },
  ];
  const circumference = 2 * Math.PI * 30;
  const rowEl = document.getElementById('ratings-row');
  if (!rowEl) return;

  rowEl.innerHTML = items.map(it => {
    const score = r[it.key]?.score || 8;
    const comment = r[it.key]?.comment || '';
    const color = ratingColor(score);
    const offset = circumference - (score / 10) * circumference;
    return `
      <div class="r-item" role="listitem" aria-label="${it.label}: ${score} out of 10">
        <div class="r-label">${it.label}</div>
        <div class="r-ring" title="${comment}">
          <svg viewBox="0 0 80 80">
            <circle class="r-ring-track" cx="40" cy="40" r="30"/>
            <circle class="r-ring-fill" cx="40" cy="40" r="30"
              stroke="${color}"
              stroke-dasharray="${circumference}"
              stroke-dashoffset="${offset}"/>
          </svg>
          <div class="r-score" style="color:${color}">
            <span class="r-emoji">${it.emoji}</span>
            <span>${score}</span>
          </div>
        </div>
        <div style="font-size:11px;color:var(--text3);text-align:center;max-width:90px;line-height:1.4">${safe(comment)}</div>
      </div>`;
  }).join('');
}

// ================================================================
// SVG GRAPHIC GENERATORS FOR ALL 12 CATEGORIES
// ================================================================
function getOutfitSvg(type) {
  return `<svg viewBox="0 0 100 100" class="cat-svg"><path d="M 35 20 L 50 15 L 65 20 L 75 40 L 65 45 L 65 85 L 35 85 L 35 45 L 25 40 Z" fill="none" stroke="var(--gold)" stroke-width="2.5"/><circle cx="50" cy="30" r="4" fill="var(--pink)"/><path d="M 35 45 Q 50 55 65 45" fill="none" stroke="var(--purple-lt)" stroke-width="2"/></svg>`;
}

function getJewelSvg(key) {
  const k = (key || '').toLowerCase();
  if (k.includes('earring')) {
    return `<svg viewBox="0 0 80 80" class="cat-svg"><circle cx="40" cy="20" r="5" fill="none" stroke="var(--gold)" stroke-width="2"/><path d="M 25 35 A 15 15 0 0 0 55 35 Z" fill="none" stroke="var(--gold)" stroke-width="2.5"/><circle cx="32" cy="50" r="3" fill="var(--pink)"/><circle cx="40" cy="53" r="3" fill="var(--pink)"/><circle cx="48" cy="50" r="3" fill="var(--pink)"/></svg>`;
  } else if (k.includes('neck')) {
    return `<svg viewBox="0 0 80 80" class="cat-svg"><path d="M 20 20 Q 40 55 60 20" fill="none" stroke="var(--gold)" stroke-width="3"/><path d="M 28 25 Q 40 50 52 25" fill="none" stroke="var(--purple-lt)" stroke-width="2"/><circle cx="40" cy="50" r="6" fill="var(--pink)"/></svg>`;
  } else if (k.includes('bangle')) {
    return `<svg viewBox="0 0 80 80" class="cat-svg"><ellipse cx="40" cy="30" rx="22" ry="10" fill="none" stroke="var(--gold)" stroke-width="2.5"/><ellipse cx="40" cy="40" rx="22" ry="10" fill="none" stroke="var(--purple-lt)" stroke-width="2.5"/><ellipse cx="40" cy="50" rx="22" ry="10" fill="none" stroke="var(--pink)" stroke-width="2.5"/></svg>`;
  } else if (k.includes('ring')) {
    return `<svg viewBox="0 0 80 80" class="cat-svg"><circle cx="40" cy="48" r="16" fill="none" stroke="var(--gold)" stroke-width="3"/><polygon points="40,16 52,28 28,28" fill="var(--pink)" stroke="var(--gold)" stroke-width="1.5"/></svg>`;
  } else {
    return `<svg viewBox="0 0 80 80" class="cat-svg"><line x1="40" y1="10" x2="40" y2="40" stroke="var(--gold)" stroke-width="2.5"/><circle cx="40" cy="48" r="10" fill="none" stroke="var(--pink)" stroke-width="2.5"/><circle cx="40" cy="48" r="4" fill="var(--gold)"/></svg>`;
  }
}

function getAccessorySvg(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('foot') || t.includes('shoe')) {
    return `<svg viewBox="0 0 80 80" class="cat-svg"><path d="M 15 50 Q 30 35 45 45 L 65 45 Q 70 50 65 55 L 20 55 Z" fill="none" stroke="var(--gold)" stroke-width="2.5"/><rect x="58" y="55" width="8" height="15" rx="2" fill="var(--purple-lt)"/></svg>`;
  } else if (t.includes('bag') || t.includes('clutch')) {
    return `<svg viewBox="0 0 80 80" class="cat-svg"><rect x="18" y="32" width="44" height="30" rx="6" fill="none" stroke="var(--gold)" stroke-width="2.5"/><path d="M 30 32 C 30 18, 50 18, 50 32" fill="none" stroke="var(--pink)" stroke-width="2"/><circle cx="40" cy="32" r="3" fill="var(--gold)"/></svg>`;
  } else {
    return `<svg viewBox="0 0 80 80" class="cat-svg"><rect x="15" y="35" width="50" height="10" rx="3" fill="none" stroke="var(--gold)" stroke-width="2"/><rect x="34" y="31" width="12" height="18" rx="2" fill="none" stroke="var(--pink)" stroke-width="2.5"/></svg>`;
  }
}

// ================================================================
// CARD CONTENT RENDERERS — INDIVIDUAL IMAGES PER ITEM
// ================================================================

// Image maps: each item gets its own separate image
const HAIR_IMAGES = {
  'bun':      'images/hair_braided_bun.jpg',
  'juda':     'images/hair_braided_bun.jpg',
  'curl':     'images/hair_open_curls.jpg',
  'open':     'images/hair_open_curls.jpg',
  'blowout':  'images/hair_open_curls.jpg',
  'twist':    'images/hair_half_up_twist.jpg',
  'half':     'images/hair_half_up_twist.jpg',
  'sleek':    'images/hair_sleek_low_bun.jpg',
  'chignon':  'images/hair_sleek_low_bun.jpg',
  'low':      'images/hair_sleek_low_bun.jpg',
  'ponytail': 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&h=400&fit=crop',
  'braid':    'https://images.unsplash.com/photo-1595959183082-7b570b7e1e2c?w=400&h=400&fit=crop',
  'wave':     'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=400&h=400&fit=crop',
  'default':  'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&h=400&fit=crop',
};
function getHairImg(name) {
  const n = (name||'').toLowerCase();
  for (const [key,url] of Object.entries(HAIR_IMAGES)) {
    if (n.includes(key)) return url;
  }
  return HAIR_IMAGES['default'];
}

const JEWEL_IMAGES = {
  'earrings':  'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=400&h=400&fit=crop',
  'necklace':  'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=400&h=400&fit=crop',
  'bangles':   'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=400&h=400&fit=crop',
  'rings':     'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=400&h=400&fit=crop',
  'maangtika': 'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?w=400&h=400&fit=crop',
};

const POSE_IMAGES = {
  'standing': 'https://images.unsplash.com/photo-1583759136434-205580ad4101?w=400&h=400&fit=crop',
  'royal':    'https://images.unsplash.com/photo-1583759136434-205580ad4101?w=400&h=400&fit=crop',
  'twirl':    'https://images.unsplash.com/photo-1583759136434-205580ad4101?w=400&h=400&fit=crop',
  'spin':     'https://images.unsplash.com/photo-1583759136434-205580ad4101?w=400&h=400&fit=crop',
  'shoulder': 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=400&fit=crop',
  'glance':   'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=400&fit=crop',
  'sitting':  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=400&fit=crop',
  'dupatta':  'https://images.unsplash.com/photo-1594463750939-ebb28c3f7f75?w=400&h=400&fit=crop',
  'walk':     'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&h=400&fit=crop',
  'candid':   'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&h=400&fit=crop',
  'namaste':  'https://images.unsplash.com/photo-1594463750939-ebb28c3f7f75?w=400&h=400&fit=crop',
  'profile':  'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=400&fit=crop',
  'side':     'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=400&fit=crop',
  'selfie':   'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=400&fit=crop',
  'mirror':   'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=400&fit=crop',
  'default':  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&h=400&fit=crop',
};
function getPoseImg(name) {
  const n = (name||'').toLowerCase();
  for (const [key,url] of Object.entries(POSE_IMAGES)) {
    if (n.includes(key)) return url;
  }
  return POSE_IMAGES['default'];
}

const ACCESSORY_IMAGES = {
  'footwear':  'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=400&h=300&fit=crop',
  'handbag':   'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400&h=300&fit=crop',
  'clutch':    'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400&h=300&fit=crop',
  'belt':      'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=400&h=300&fit=crop',
  'layering':  'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=400&h=300&fit=crop',
  'jacket':    'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=400&h=300&fit=crop',
  'shawl':     'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=400&h=300&fit=crop',
};

const MAKEUP_IMAGES = {
  'lipstick':    'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=400&h=300&fit=crop',
  'foundation':  'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=300&fit=crop',
  'eyeliner':    'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400&h=300&fit=crop',
  'eyeshadow':   'https://images.unsplash.com/photo-1583241800698-e8ab01830a07?w=400&h=300&fit=crop',
  'blush':       'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=300&fit=crop',
  'highlighter': 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=400&h=300&fit=crop',
  'nails':       'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=400&h=300&fit=crop',
};

const INSPO_IMAGES = {
  'mughal':      'https://images.unsplash.com/photo-1583759136434-205580ad4101?w=400&h=400&fit=crop',
  'garden':      'https://images.unsplash.com/photo-1583759136434-205580ad4101?w=400&h=400&fit=crop',
  'desert':      'https://images.unsplash.com/photo-1594463750939-ebb28c3f7f75?w=400&h=400&fit=crop',
  'rose':        'https://images.unsplash.com/photo-1594463750939-ebb28c3f7f75?w=400&h=400&fit=crop',
  'midnight':    'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=400&fit=crop',
  'blue':        'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=400&fit=crop',
  'jade':        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&h=400&fit=crop',
  'emerald':     'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&h=400&fit=crop',
  'palace':      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&h=400&fit=crop',
  'default':     'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=400&fit=crop',
};
function getInspoImg(title) {
  const n = (title||'').toLowerCase();
  for (const [key,url] of Object.entries(INSPO_IMAGES)) {
    if (n.includes(key)) return url;
  }
  return INSPO_IMAGES['default'];
}

// ---- OUTFIT CARD ----
function renderOutfitCard(o) {
  if (!o) return err();
  return `
    <div class="cat-hero-card">
      <div class="cat-hero-icon">${getOutfitSvg(o.outfitType)}</div>
      <div class="cat-hero-text">
        <div class="tag-row">
          ${tag(o.outfitType,'gold')} ${tag(o.occasion,'purple')} ${tag(o.overallStyle,'pink')}
        </div>
        <p class="body-text" style="font-style:italic;font-size:15px;line-height:1.8;color:var(--text);margin-top:6px">"${safe(o.detailedDescription)}"</p>
      </div>
    </div>
    ${o.colors?.length ? `
      <div class="lbl">Primary Palette Detected</div>
      <div class="color-swatches">${o.colors.map(c=>`<div class="color-chip"><div class="c-dot" style="background:${c}"></div>${safe(c)}</div>`).join('')}</div>` : ''}
    <div class="divider"></div>
    <div class="lbl">Garment Specifications</div>
    <ul class="dot-list">
      <li><strong>Fabric Texture:</strong>&nbsp;${safe(o.fabric)}</li>
      <li><strong>Embroidery & Pattern:</strong>&nbsp;${safe(o.patterns)}</li>
      <li><strong>Neckline Cut:</strong>&nbsp;${safe(o.neckline)}</li>
      <li><strong>Sleeve Style:</strong>&nbsp;${safe(o.sleeveType)}</li>
    </ul>`;
}

// ---- COLOR PALETTE CARD ----
function renderColorCard(p) {
  if (!p) return err();
  const entries = [
    { key:'dupattaColor',    label:'Dupatta',        type:'🧣' },
    { key:'bottomWearColor', label:'Bottom Wear',    type:'👘' },
    { key:'handbagColor',    label:'Handbag',        type:'👜' },
    { key:'jewelleryMetal',  label:'Jewellery Metal',type:'💎' },
    { key:'footwearColor',   label:'Footwear',       type:'👠' },
    { key:'makeupPalette',   label:'Makeup Palette', type:'💄' },
    { key:'nailPolish',      label:'Nail Polish',    type:'💅' },
    { key:'blazerColor',     label:'Blazer/Jacket',  type:'🧥' },
  ];
  return `<div class="color-block-row">${entries.filter(e=>p[e.key]).map(e=>{
    const d = p[e.key];
    return `<div class="color-block">
      <div class="c-swatch" style="background:${d.hex||'#888'}"></div>
      <div class="c-info">
        <div class="c-type">${e.type} ${e.label}</div>
        <div class="c-name">${safe(d.color)}</div>
        <div class="c-reason">${safe(d.reason)}</div>
      </div>
    </div>`;
  }).join('')}</div>`;
}

// ---- HAIRSTYLE CARD — INDIVIDUAL IMAGE PER HAIRSTYLE ----
function renderHairCard(hairstyles) {
  if (!hairstyles?.length) return err();
  return `<div class="item-img-grid">${hairstyles.map((h,i) => `
    <div class="item-img-card">
      <div class="item-img-wrap">
        <img src="${getHairImg(h.name)}" alt="${safe(h.name)}" class="item-img" loading="lazy"/>
        <div class="item-img-num">${i+1}</div>
      </div>
      <div class="item-img-info">
        <div class="item-img-title">${safe(h.name)}</div>
        <div class="item-img-desc">${safe(h.description)}</div>
        <span class="tag tag-gold" style="font-size:11px">✓ Best for: ${safe(h.bestFor)}</span>
      </div>
    </div>`).join('')}</div>`;
}

// ---- JEWELLERY CARD — INDIVIDUAL IMAGE PER PIECE ----
function renderJewelCard(j) {
  if (!j) return err();
  const items = [
    { k:'earrings',  l:'Earrings',    img: JEWEL_IMAGES.earrings },
    { k:'necklace',  l:'Necklace',    img: JEWEL_IMAGES.necklace },
    { k:'bangles',   l:'Bangles',     img: JEWEL_IMAGES.bangles },
    { k:'rings',     l:'Rings',       img: JEWEL_IMAGES.rings },
    { k:'maangtika', l:'Maang Tikka', img: JEWEL_IMAGES.maangtika },
  ];
  return `<div class="item-img-grid">${items.filter(it=>j[it.k]).map(it=>`
    <div class="item-img-card">
      <div class="item-img-wrap">
        <img src="${it.img}" alt="${it.l}" class="item-img" loading="lazy"/>
      </div>
      <div class="item-img-info">
        <div class="item-img-title">${it.l}</div>
        <div class="item-img-desc">${safe(j[it.k])}</div>
      </div>
    </div>`).join('')}</div>`;
}

// ---- ACCESSORIES CARD — INDIVIDUAL IMAGE PER ACCESSORY ----
function renderAccessCard(a) {
  if (!a) return err();
  const items = [];
  if (a.footwear) items.push({ label:'👠 Footwear', text: a.footwear, img: ACCESSORY_IMAGES.footwear });
  if (a.handbag)  items.push({ label:'👜 Handbag / Clutch', text: a.handbag, img: ACCESSORY_IMAGES.handbag });
  if (a.belt)     items.push({ label:'🔗 Belt & Waist', text: a.belt, img: ACCESSORY_IMAGES.belt });
  if (a.layering) items.push({ label:'🧥 Layering Ideas', text: a.layering, img: ACCESSORY_IMAGES.layering });
  return `<div class="item-img-grid">${items.map(it=>`
    <div class="item-img-card">
      <div class="item-img-wrap item-img-wide">
        <img src="${it.img}" alt="${safe(it.label)}" class="item-img" loading="lazy"/>
      </div>
      <div class="item-img-info">
        <div class="item-img-title">${it.label}</div>
        <div class="item-img-desc">${safe(it.text)}</div>
      </div>
    </div>`).join('')}</div>`;
}

// ---- DUPATTA CARD — INDIVIDUAL IMAGE PER DRAPE STYLE ----
function renderDupattaCard(a) {
  if (!a) return err();
  const drapeImgs = [
    'https://images.unsplash.com/photo-1594463750939-ebb28c3f7f75?w=400&h=300&fit=crop',
    'https://images.unsplash.com/photo-1583759136434-205580ad4101?w=400&h=300&fit=crop',
    'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=300&fit=crop',
  ];
  let html = '';
  if (a.dupattaStyles?.length) {
    html += `<div class="item-img-grid">${a.dupattaStyles.map((s,i)=>`
      <div class="item-img-card">
        <div class="item-img-wrap item-img-wide">
          <img src="${drapeImgs[i % drapeImgs.length]}" alt="Drape Style ${i+1}" class="item-img" loading="lazy"/>
          <div class="item-img-num">Drape ${i+1}</div>
        </div>
        <div class="item-img-info">
          <div class="item-img-title">Draping Style ${i+1}</div>
          <div class="item-img-desc">${safe(s)}</div>
        </div>
      </div>`).join('')}</div>`;
  }
  if (a.layering) html += `<div class="divider"></div><div class="lbl">✦ Layering Suggestion</div><p class="body-text">${safe(a.layering)}</p>`;
  return html || err();
}

// ---- OCCASION CARD ----
function renderOccasionCard(occasions) {
  if (!occasions?.length) return err();
  const sColor = { high:'var(--green)', medium:'var(--amber)', low:'var(--red)' };
  return `
    <div class="occasion-chips">
      ${occasions.map(o=>`
        <div class="occ-chip">
          <span style="font-size:18px">${safe(o.emoji)}</span>
          <span>${safe(o.name)}</span>
          <span class="occ-suit" style="color:${sColor[o.suitability?.toLowerCase()]||'var(--text3)'}">${safe(o.suitability)} Fit</span>
        </div>`).join('')}
    </div>
    <div class="divider"></div>
    <div class="lbl">Occasion Specific Styling Guides</div>
    <ul class="dot-list">${occasions.filter(o=>o.tip).map(o=>`<li><strong>${safe(o.name)}:</strong> ${safe(o.tip)}</li>`).join('')}</ul>`;
}

// ---- MAKEUP CARD — INDIVIDUAL IMAGE PER PRODUCT ----
function renderMakeupCard(m) {
  if (!m) return err();
  const lipHex = m.lipstick?.hex || '#a73d56';
  const makeupItems = [];
  if (m.lipstick) makeupItems.push({ label:'\ud83d\udc84 Lipstick', text: `${m.lipstick.shade} (${m.lipstick.family}) \u2014 ${m.lipstick.why}`, img: MAKEUP_IMAGES.lipstick });
  if (m.foundation) makeupItems.push({ label:'\ud83c\udfad Foundation', text: m.foundation, img: MAKEUP_IMAGES.foundation });
  if (m.eyeliner) makeupItems.push({ label:'\ud83d\udc41\ufe0f Eyeliner', text: m.eyeliner, img: MAKEUP_IMAGES.eyeliner });
  if (m.eyeshadow) makeupItems.push({ label:'\u2728 Eyeshadow', text: m.eyeshadow, img: MAKEUP_IMAGES.eyeshadow });
  if (m.blush) makeupItems.push({ label:'\ud83c\udf38 Blush', text: m.blush, img: MAKEUP_IMAGES.blush });
  if (m.highlighter) makeupItems.push({ label:'\ud83d\udcab Highlighter', text: m.highlighter, img: MAKEUP_IMAGES.highlighter });
  if (m.nails) makeupItems.push({ label:'\ud83d\udc85 Nails', text: m.nails, img: MAKEUP_IMAGES.nails });

  return `
    <div class="lbl">\u2728 Overall Beauty Concept</div>
    <p class="body-text" style="color:var(--text);font-weight:500;margin-bottom:16px">${safe(m.overallLook)}</p>
    <div class="item-img-grid">${makeupItems.map(it=>`
      <div class="item-img-card">
        <div class="item-img-wrap">
          <img src="${it.img}" alt="${safe(it.label)}" class="item-img" loading="lazy"/>
        </div>
        <div class="item-img-info">
          <div class="item-img-title">${it.label}</div>
          <div class="item-img-desc">${safe(it.text)}</div>
        </div>
      </div>`).join('')}</div>`;
}

function getPoseSvg(name) {
  const n = (name || '').toLowerCase();
  if (n.includes('standing') || n.includes('royal')) {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><line x1="10" y1="90" x2="90" y2="90" stroke="rgba(255,255,255,0.1)" stroke-width="2"/><circle cx="50" cy="24" r="9" fill="none" stroke="var(--gold)" stroke-width="2.5"/><path d="M 50 33 L 50 65 L 42 85 M 50 65 L 58 85 M 50 42 L 35 55 M 50 42 L 65 50" fill="none" stroke="var(--purple-lt)" stroke-width="2.5" stroke-linecap="round"/><path d="M 25 75 L 75 75" stroke="var(--pink)" stroke-dasharray="3,3" stroke-width="1.5"/></svg>`;
  } else if (n.includes('twirl') || n.includes('spin')) {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><path d="M 25 70 A 30 20 0 1 1 75 70" fill="none" stroke="var(--gold)" stroke-width="2" stroke-dasharray="4,4"/><path d="M 72 63 L 78 70 L 70 74" fill="none" stroke="var(--gold)" stroke-width="2"/><circle cx="50" cy="24" r="9" fill="none" stroke="var(--pink)" stroke-width="2.5"/><path d="M 50 33 L 50 60 L 30 78 M 50 60 L 70 78 M 50 40 L 25 45 M 50 40 L 75 45" fill="none" stroke="var(--purple-lt)" stroke-width="2.5"/></svg>`;
  } else if (n.includes('shoulder') || n.includes('glance') || n.includes('look away')) {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><circle cx="45" cy="24" r="9" fill="none" stroke="var(--gold)" stroke-width="2.5"/><path d="M 55 24 L 75 20" stroke="var(--teal)" stroke-width="2" marker-end="url(#arr)"/><path d="M 45 33 L 45 65 L 38 85 M 45 65 L 52 85 M 45 42 L 30 58" fill="none" stroke="var(--purple-lt)" stroke-width="2.5"/></svg>`;
  } else if (n.includes('sitting') || n.includes('chair')) {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><path d="M 20 60 L 60 60 L 60 88" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="3"/><circle cx="40" cy="28" r="9" fill="none" stroke="var(--gold)" stroke-width="2.5"/><path d="M 40 37 L 40 60 L 65 60 L 65 85 M 40 45 L 55 52" fill="none" stroke="var(--pink)" stroke-width="2.5"/></svg>`;
  } else if (n.includes('dupatta') || n.includes('hold')) {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><path d="M 20 40 Q 50 70 80 40" fill="none" stroke="var(--gold)" stroke-width="3"/><circle cx="50" cy="24" r="9" fill="none" stroke="var(--purple-lt)" stroke-width="2.5"/><path d="M 50 33 L 50 70 M 50 42 L 30 45 M 50 42 L 70 45" fill="none" stroke="var(--pink)" stroke-width="2.5"/></svg>`;
  } else if (n.includes('walk') || n.includes('candid')) {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><circle cx="55" cy="22" r="9" fill="none" stroke="var(--gold)" stroke-width="2.5"/><path d="M 55 31 L 50 60 L 30 82 M 50 60 L 65 82 M 50 40 L 35 55 M 50 40 L 68 50" fill="none" stroke="var(--teal)" stroke-width="2.5"/><line x1="20" y1="88" x2="80" y2="88" stroke="var(--pink)" stroke-dasharray="4,4" stroke-width="2"/></svg>`;
  } else if (n.includes('namaste') || n.includes('traditional')) {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><circle cx="50" cy="24" r="9" fill="none" stroke="var(--gold)" stroke-width="2.5"/><path d="M 50 33 L 50 68 L 42 88 M 50 68 L 58 88" fill="none" stroke="var(--purple-lt)" stroke-width="2.5"/><path d="M 50 48 L 42 38 M 50 48 L 58 38" stroke="var(--gold)" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="38" r="3" fill="var(--pink)"/></svg>`;
  } else if (n.includes('side') || n.includes('profile')) {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><path d="M 45 20 Q 55 24 55 30 L 45 32" stroke="var(--gold)" stroke-width="2.5" fill="none"/><circle cx="45" cy="24" r="9" fill="none" stroke="var(--purple-lt)" stroke-width="2"/><path d="M 45 33 L 45 68 L 40 88 M 45 68 L 50 88 M 45 42 L 52 58" fill="none" stroke="var(--teal)" stroke-width="2.5"/></svg>`;
  } else {
    return `<svg viewBox="0 0 100 100" class="pose-svg"><rect x="35" y="25" width="30" height="50" rx="4" fill="none" stroke="var(--gold)" stroke-width="2"/><circle cx="50" cy="45" r="8" fill="none" stroke="var(--pink)" stroke-width="2"/><circle cx="50" cy="20" r="6" fill="none" stroke="var(--purple-lt)" stroke-width="2"/><path d="M 42 68 L 58 68" stroke="var(--teal)" stroke-width="2"/></svg>`;
  }
}

// ---- POSES CARD — INDIVIDUAL IMAGE PER POSE ----
function renderPosesCard(poses) {
  if (!poses?.length) return err();
  return `
    <div class="item-img-grid item-img-grid-3">${poses.map(p=>`
      <div class="item-img-card">
        <div class="item-img-wrap">
          <img src="${getPoseImg(p.name)}" alt="${safe(p.name)}" class="item-img" loading="lazy"/>
          <div class="item-img-badge">${safe(p.emoji)}</div>
        </div>
        <div class="item-img-info">
          <div class="item-img-title">${safe(p.name)}</div>
          <div class="item-img-desc">${safe(p.how)}</div>
          <span class="tag tag-gold" style="font-size:11px">\u2713 Best for: ${safe(p.bestFor)}</span>
        </div>
      </div>`).join('')}
    </div>`;
}

// ---- INSPIRATION CARD — INDIVIDUAL IMAGE PER LOOK ----
function renderInspirationCard(inspirations) {
  if (!inspirations?.length) return err();
  return `<div class="item-img-grid">${inspirations.map(ins=>`
    <div class="item-img-card">
      <div class="item-img-wrap">
        <img src="${getInspoImg(ins.title)}" alt="${safe(ins.title)}" class="item-img" loading="lazy"/>
        <div class="item-img-badge">${safe(ins.emoji)}</div>
      </div>
      <div class="item-img-info">
        <div class="item-img-title">${safe(ins.title)}</div>
        <div class="item-img-desc">${safe(ins.description)}</div>
        <div class="tag-row" style="margin-top:8px">
          <span class="tag tag-purple" style="font-size:11px">${safe(ins.occasion)}</span>
          <span class="tag tag-gold" style="font-size:11px">${safe(ins.colorStory)}</span>
        </div>
      </div>
    </div>`).join('')}</div>`;
}

function renderShoppingCard(shopping) {
  if (!shopping?.length) return err();
  return shopping.map(s=>`
    <div class="shop-row">
      <div class="shop-icon">${safe(s.emoji)||'🛍️'}</div>
      <div class="shop-info">
        <div class="shop-name">${safe(s.category)}: ${safe(s.item)}</div>
        <div class="shop-desc">${safe(s.desc)}</div>
        <div class="price-row">
          ${s.affordable?`<span class="price-pill price-affordable">💚 ${safe(s.affordable)}</span>`:''}
          ${s.premium?`<span class="price-pill price-premium">⭐ ${safe(s.premium)}</span>`:''}
          ${s.trending?`<span class="price-pill price-trending">🔥 ${safe(s.trending)}</span>`:''}
        </div>
      </div>
    </div>`).join('');
}

function renderTipsCard(t) {
  if (!t) return err();
  let html = '';
  if (t.dos?.length) html += `<div class="lbl">✅ Do's</div><ul class="dot-list">${t.dos.map(d=>`<li>${safe(d)}</li>`).join('')}</ul><div class="divider"></div>`;
  if (t.donts?.length) html += `<div class="lbl">🚫 Don'ts</div><ul class="dot-list">${t.donts.map(d=>`<li>${safe(d)}</li>`).join('')}</ul><div class="divider"></div>`;
  if (t.seasonal) html += `<div class="lbl">🌤️ Seasonal Advice</div><p class="body-text">${safe(t.seasonal)}</p><div class="divider"></div>`;
  if (t.bodyType) html += `<div class="lbl">👤 Body Type Tips</div><p class="body-text">${safe(t.bodyType)}</p><div class="divider"></div>`;
  if (t.confidence) html += `<div class="lbl">💪 Confidence Tips</div><p class="body-text">${safe(t.confidence)}</p>`;
  return html || err();
}

// ================================================================
// REPORT EXPORT
// ================================================================
function buildTextReport(data) {
  const d = data;
  const lines = [
    '╔══════════════════════════════════════╗',
    '║       I STYLE WITH AI — STYLE REPORT       ║',
    '╚══════════════════════════════════════╝',
    `Generated: ${new Date().toLocaleString('en-IN')}`,
    '',
    '━━━ OUTFIT / DRESS SELECTION ANALYSIS ━━━',
    `Type: ${d.outfitAnalysis?.outfitType}`,
    `Colors: ${d.outfitAnalysis?.colors?.join(', ')}`,
    `Fabric: ${d.outfitAnalysis?.fabric}`,
    `Pattern: ${d.outfitAnalysis?.patterns}`,
    `Neckline: ${d.outfitAnalysis?.neckline}`,
    `Sleeves: ${d.outfitAnalysis?.sleeveType}`,
    `Style: ${d.outfitAnalysis?.overallStyle}`,
    `Occasion: ${d.outfitAnalysis?.occasion}`,
    `\n"${d.outfitAnalysis?.detailedDescription}"`,
    '',
    '━━━ COLOR PALETTE ━━━',
    ...(Object.entries(d.colorPalette || {}).map(([k,v]) => `${k}: ${v?.color} — ${v?.reason}`)),
    '',
    '━━━ HAIRSTYLE IDEAS ━━━',
    ...(d.hairstyles || []).map((h,i) => `${i+1}. ${h.name}\n   ${h.description}\n   Best for: ${h.bestFor}`),
    '',
    '━━━ JEWELLERY GUIDE ━━━',
    ...(Object.entries(d.jewellery || {}).filter(([,v])=>v).map(([k,v]) => `${k}: ${v}`)),
    '',
    '━━━ MAKEUP GUIDE ━━━',
    `Look: ${d.makeup?.overallLook}`,
    `Lipstick: ${d.makeup?.lipstick?.shade} (${d.makeup?.lipstick?.family})`,
    `Eyeliner: ${d.makeup?.eyeliner}`,
    `Eyeshadow: ${d.makeup?.eyeshadow}`,
    `Blush: ${d.makeup?.blush}`,
    `Highlighter: ${d.makeup?.highlighter}`,
    `Nails: ${d.makeup?.nails}`,
    '',
    '━━━ FASHION TIPS ━━━',
    "DO'S:",
    ...(d.tips?.dos || []).map(t => `  • ${t}`),
    "DON'TS:",
    ...(d.tips?.donts || []).map(t => `  ✗ ${t}`),
    `Seasonal: ${d.tips?.seasonal}`,
    `Body Type: ${d.tips?.bodyType}`,
    `Confidence: ${d.tips?.confidence}`,
    '',
    '━━━ STYLE RATINGS ━━━',
    ...(Object.entries(d.ratings || {}).map(([k,v]) => `${k}: ${v?.score}/10 — ${v?.comment}`)),
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Generated by I Style with AI · Instant AI Fashion Consultant',
  ];
  return lines.join('\n');
}

function copyReport() {
  if (!APP.currentResult) return;
  const text = buildTextReport(APP.currentResult.data);
  navigator.clipboard.writeText(text)
    .then(() => showToast('📋 Style report copied to clipboard!'))
    .catch(() => showToast('❌ Copy failed. Please try again.'));
}

function downloadReport() {
  if (!APP.currentResult) return;
  const text = buildTextReport(APP.currentResult.data);
  const type = APP.currentResult.data.outfitAnalysis?.outfitType?.replace(/\s+/g,'_') || 'outfit';
  const filename = `StyleReport_${type}_${Date.now()}.txt`;
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  showToast('⬇️ Style report downloaded!');
}

// ================================================================
// HISTORY
// ================================================================
const HISTORY_KEY = 'istyle_history';

function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
  catch { return []; }
}

function saveHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
}

function saveToHistory() {
  if (!APP.currentResult) return;
  const history = getHistory();
  const entry = {
    id: Date.now(),
    timestamp: APP.currentResult.timestamp,
    outfitType: APP.currentResult.data.outfitAnalysis?.outfitType || 'Outfit',
    occasion: APP.currentResult.data.outfitAnalysis?.occasion || '',
    overallScore: APP.currentResult.data.ratings?.overall?.score || 9,
    imageBase64: APP.currentResult.imageBase64 || null,
    data: APP.currentResult.data,
  };
  history.unshift(entry);
  saveHistory(history);
  loadHistory();
  showToast('💾 Saved to history!');
}

function loadHistory() {
  const history = getHistory();
  const grid = document.getElementById('history-grid');
  const empty = document.getElementById('history-empty');
  if (!grid) return;

  if (!history.length) {
    if (empty) empty.style.display = '';
    grid.querySelectorAll('.history-card').forEach(c => c.remove());
    return;
  }

  if (empty) empty.style.display = 'none';
  grid.querySelectorAll('.history-card').forEach(c => c.remove());

  history.forEach(entry => {
    const card = document.createElement('div');
    card.className = 'history-card';
    card.dataset.id = entry.id;
    const date = new Date(entry.timestamp).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });

    card.innerHTML = `
      <div class="hc-thumb">
        ${entry.imageBase64
          ? `<img src="data:image/jpeg;base64,${entry.imageBase64}" alt="${safe(entry.outfitType)}" loading="lazy" />`
          : '<span style="font-size:52px;opacity:0.4">👗</span>'
        }
      </div>
      <div class="hc-body">
        <div class="hc-outfit-type">${safe(entry.outfitType)}</div>
        <div class="hc-date">${date}</div>
        <div class="hc-score">
          <span class="hc-score-badge">⭐ ${entry.overallScore}/10</span>
          <span style="font-size:12px;color:var(--text3)">${safe(entry.occasion)}</span>
        </div>
      </div>
      <div class="hc-actions">
        <button class="hc-btn" onclick="loadHistoryEntry(${entry.id})" aria-label="View report">👁 View</button>
        <button class="hc-btn" onclick="downloadHistoryEntry(${entry.id})" aria-label="Download report">⬇ Download</button>
        <button class="hc-btn del" onclick="deleteHistoryEntry(${entry.id})" aria-label="Delete">🗑 Delete</button>
      </div>`;
    grid.appendChild(card);
  });
}

function loadHistoryEntry(id) {
  const history = getHistory();
  const entry = history.find(e => e.id === id);
  if (!entry) return;
  APP.currentResult = { data: entry.data, timestamp: entry.timestamp, imageBase64: entry.imageBase64 };
  renderResults(entry.data);
  const rSec = document.getElementById('results-section');
  if (rSec) rSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('📖 Loaded from history!');
}

function downloadHistoryEntry(id) {
  const history = getHistory();
  const entry = history.find(e => e.id === id);
  if (!entry) return;
  const text = buildTextReport(entry.data);
  const filename = `StyleReport_${entry.outfitType.replace(/\s+/g,'_')}_${entry.id}.txt`;
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function deleteHistoryEntry(id) {
  const history = getHistory().filter(e => e.id !== id);
  saveHistory(history);
  loadHistory();
  showToast('🗑️ Entry deleted.');
}

function clearHistory() {
  if (!confirm('Clear all saved analyses? This cannot be undone.')) return;
  localStorage.removeItem(HISTORY_KEY);
  loadHistory();
  showToast('🗑️ History cleared.');
}

// ================================================================
// RESET
// ================================================================
function resetAnalysis() {
  const rSec = document.getElementById('results-section');
  if (rSec) rSec.classList.remove('show');
  removeImage();
  const ta = document.getElementById('outfit-textarea');
  if (ta) ta.value = '';
  updateCharCount();
  hideError();
  const btn = document.getElementById('btn-analyze');
  if (btn) btn.disabled = false;
  const lPan = document.getElementById('loading-panel');
  if (lPan) lPan.classList.remove('show');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(() => {
    const anz = document.getElementById('analyzer');
    if (anz) anz.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 300);
}

// ================================================================
// FAQ TOGGLE
// ================================================================
function toggleFaq(btn) {
  const open = btn.getAttribute('aria-expanded') === 'true';
  btn.setAttribute('aria-expanded', !open);
  const ans = btn.nextElementSibling;
  if (ans) ans.classList.toggle('open', !open);
}

// ================================================================
// UTILITIES
// ================================================================
function safe(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

function tag(text, type='purple') {
  return text ? `<span class="tag tag-${type}">${safe(text)}</span>` : '';
}

function err() {
  return '<p class="body-text">No data available for this section.</p>';
}
