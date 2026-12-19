import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';

const SAVED_KEY = 'stylegen_saved_designs';
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const FABRIC_STUDIO = [
  {
    id: 'cotton',
    name: 'Cotton',
    note: 'Breathable and easy to wear',
    description: 'A versatile natural-fibre fabric often chosen for everyday comfort. Its finish and drape vary by weave and weight, so match the silhouette to the cloth in hand.',
    properties: ['Breathable feel', 'Many weights and weaves', 'Easy everyday care'],
    garments: ['Kurta sets', 'Shirt dresses', 'A-line skirts', 'Relaxed co-ords'],
    colours: [
      { name: 'Warm ivory', hex: '#e8dfcf' },
      { name: 'Terracotta', hex: '#b66d50' },
      { name: 'Sage', hex: '#89927b' },
      { name: 'Indigo', hex: '#536a85' },
    ],
    designs: [
      { id: 'cotton-kurta', title: 'Printed straight kurta', mood: 'Traditional', description: 'A clean straight cut with side slits and a softly shaped hem for an easy day-to-evening staple.', neckline: 'Round or shallow V', sleeves: 'Three-quarter straight sleeve', embroidery: 'Fine running stitch at the neckline', border: 'Narrow contrast piping at cuffs and hem', image: '/images/dress_styles.jpg', alt: 'Traditional and contemporary kurta silhouettes' },
      { id: 'cotton-shirt', title: 'Relaxed shirt dress', mood: 'Modern', description: 'A gently tailored shirt dress with a self-fabric belt; keep the construction simple so a print can lead.', neckline: 'Point collar or open notch', sleeves: 'Roll-tab sleeve', embroidery: 'Small tonal pocket detail', border: 'Clean turned hem', image: '/images/inspiration_ref.jpg', alt: 'Modern relaxed fashion styling inspiration' },
      { id: 'cotton-coord', title: 'Easy co-ord set', mood: 'Modern', description: 'Pair a boxy top with a straight trouser for a polished set that is comfortable through the day.', neckline: 'Band collar with short placket', sleeves: 'Short kimono sleeve', embroidery: 'Optional tiny motifs at the yoke', border: 'Slim piping on the top only', image: '/images/dupatta_ref.jpg', alt: 'Coordinated outfit styling reference' },
    ],
  },
  {
    id: 'silk',
    name: 'Silk',
    note: 'Lustrous and occasion-ready',
    description: 'Silk ranges from fluid to structured, with a natural lustre that can make colour feel especially rich. Choose construction and embellishment to suit the weight and surface of your particular silk.',
    properties: ['Natural lustre', 'Can be fluid or structured', 'Often suited to occasion wear'],
    garments: ['Saree blouses', 'Anarkalis', 'Draped skirts', 'Occasion jackets'],
    colours: [
      { name: 'Antique gold', hex: '#b49a67' },
      { name: 'Deep berry', hex: '#754456' },
      { name: 'Peacock teal', hex: '#356d70' },
      { name: 'Soft rose', hex: '#c69a9b' },
    ],
    designs: [
      { id: 'silk-blouse', title: 'Sculpted saree blouse', mood: 'Traditional', description: 'A tailored blouse with considered seams and a clean back detail lets the silk’s sheen feel intentional.', neckline: 'Sweetheart or square', sleeves: 'Elbow-length fitted sleeve', embroidery: 'Fine zari or tonal thread at the sleeve edge', border: 'Use a narrow woven border at the sleeve hem', image: '/images/dress_styles.jpg', alt: 'Occasion blouse and dress design inspiration' },
      { id: 'silk-anarkali', title: 'Panelled occasion Anarkali', mood: 'Traditional', description: 'Vertical panels create graceful movement; keep the bodice fitted and the flare balanced to the fabric weight.', neckline: 'Soft U-neck with a modest slit', sleeves: 'Full sleeve with a neat cuff', embroidery: 'Focused neckline and cuff embroidery', border: 'A coordinated hem border, scaled to the flare', image: '/images/dupatta_ref.jpg', alt: 'Traditional outfit styling inspiration' },
      { id: 'silk-slip', title: 'Minimal draped evening dress', mood: 'Modern', description: 'A simple column or bias-inspired silhouette gives a fluid silk room to move without competing details.', neckline: 'Draped cowl or clean boat neck', sleeves: 'Sleeveless or slim cap sleeve', embroidery: 'Keep embellishment minimal', border: 'Clean facing or narrow self-fabric finish', image: '/images/inspiration_ref.jpg', alt: 'Modern eveningwear styling inspiration' },
    ],
  },
  {
    id: 'georgette',
    name: 'Georgette',
    note: 'Light with soft movement',
    description: 'Georgette is commonly lightweight with a softly textured surface and fluid movement. It can be sheer, so consider lining and seam finishing when planning the garment.',
    properties: ['Lightweight hand', 'Fluid movement', 'May need a lining'],
    garments: ['Anarkalis', 'Layered skirts', 'Sarees', 'Soft blouses'],
    colours: [
      { name: 'Dusty mauve', hex: '#ad8993' },
      { name: 'Moss green', hex: '#74816a' },
      { name: 'Champagne', hex: '#d8c6a5' },
      { name: 'Ink blue', hex: '#394d68' },
    ],
    designs: [
      { id: 'georgette-anarkali', title: 'Flowing layered Anarkali', mood: 'Traditional', description: 'A light, layered skirt adds movement; use a comfortable lining and keep layers in scale with the fabric.', neckline: 'Rounded V with a small keyhole', sleeves: 'Sheer full sleeve over lining', embroidery: 'Scattered motifs on the yoke', border: 'Lightweight embroidered hem trim', image: '/images/dupatta_ref.jpg', alt: 'Layered traditional outfit design reference' },
      { id: 'georgette-wrap', title: 'Soft wrap dress', mood: 'Modern', description: 'A wrap shape follows the drape naturally and can be adjusted for a comfortable, flattering fit.', neckline: 'Wrap V-neck', sleeves: 'Soft bishop sleeve with cuff', embroidery: 'Tonal detail at the waist tie', border: 'Narrow rolled hem', image: '/images/inspiration_ref.jpg', alt: 'Fluid modern dress styling reference' },
      { id: 'georgette-skirt', title: 'Tiered evening skirt', mood: 'Modern', description: 'Subtle tiers create gentle volume; pair with a simpler top and ensure the waistband is well supported.', neckline: 'Pair with a clean square-neck blouse', sleeves: 'Short fitted sleeve for balance', embroidery: 'Small motifs concentrated at one tier', border: 'Fine trim at the final tier', image: '/images/dress_styles.jpg', alt: 'Skirt and blouse silhouette inspiration' },
    ],
  },
  {
    id: 'chiffon',
    name: 'Chiffon',
    note: 'Airy and softly sheer',
    description: 'Chiffon is a light, sheer fabric with a delicate hand. It is often used in overlays and flowing layers; plan for careful handling, lining, and finished edges.',
    properties: ['Very lightweight', 'Sheer appearance', 'Best with gentle finishing'],
    garments: ['Dupattas', 'Overlay sleeves', 'Layered dresses', 'Soft scarves'],
    colours: [
      { name: 'Blush', hex: '#d7aaa9' },
      { name: 'Lilac', hex: '#aaa0bd' },
      { name: 'Pearl', hex: '#e8dfd1' },
      { name: 'Blue grey', hex: '#8094a1' },
    ],
    designs: [
      { id: 'chiffon-dupatta', title: 'Scalloped dupatta', mood: 'Traditional', description: 'A light overlay with a restrained edge detail adds softness without weighing down the fabric.', neckline: 'Style over a simple round-neck suit', sleeves: 'Pair with fitted sleeves underneath', embroidery: 'Small spaced motifs or delicate butis', border: 'Fine scalloped or satin edge', image: '/images/dupatta_ref.jpg', alt: 'Dupatta and border styling reference' },
      { id: 'chiffon-overlay', title: 'Sheer overlay dress', mood: 'Modern', description: 'Use chiffon as a top layer over an opaque base for depth while keeping coverage and movement comfortable.', neckline: 'Clean high neck or shallow V', sleeves: 'Soft flutter overlay sleeve', embroidery: 'Sparse thread accents on the overlay', border: 'Narrow rolled edge', image: '/images/dress_styles.jpg', alt: 'Layered dress silhouette inspiration' },
      { id: 'chiffon-blouse', title: 'Soft-drape blouse', mood: 'Modern', description: 'A softly gathered blouse works well as a light layer; include an opaque camisole or lining as needed.', neckline: 'Gentle boat neck', sleeves: 'Light gathered sleeve with a narrow cuff', embroidery: 'Tiny tonal neckline accents', border: 'Minimal cuff finish', image: '/images/inspiration_ref.jpg', alt: 'Soft blouse styling inspiration' },
    ],
  },
  {
    id: 'linen',
    name: 'Linen',
    note: 'Textured and naturally relaxed',
    description: 'Linen is valued for its breathable feel and visible natural texture. Its relaxed character suits easy silhouettes; the amount of structure depends on the fabric weight and blend.',
    properties: ['Distinct natural texture', 'Breathable feel', 'Relaxed, lived-in character'],
    garments: ['Shirt dresses', 'Wide-leg trousers', 'Tunic tops', 'Unstructured jackets'],
    colours: [
      { name: 'Oatmeal', hex: '#bcae91' },
      { name: 'Olive', hex: '#777c56' },
      { name: 'Clay', hex: '#b7775e' },
      { name: 'Chalk', hex: '#eee8dc' },
    ],
    designs: [
      { id: 'linen-tunic', title: 'Easy everyday tunic', mood: 'Traditional', description: 'A straight tunic with side slits works with trousers or leggings and complements linen’s relaxed texture.', neckline: 'Split neck with a short placket', sleeves: 'Three-quarter cuffed sleeve', embroidery: 'Geometric running stitch at the placket', border: 'Contrast topstitching at hem and cuff', image: '/images/dress_styles.jpg', alt: 'Everyday tunic silhouette reference' },
      { id: 'linen-jumpsuit', title: 'Utility-inspired jumpsuit', mood: 'Modern', description: 'A relaxed jumpsuit with a defined waist offers a modern, practical shape; allow ease for movement.', neckline: 'Open collar or square neck', sleeves: 'Short sleeve or sleeveless', embroidery: 'Keep details minimal; use patch pockets', border: 'Clean turned hems with visible topstitch', image: '/images/inspiration_ref.jpg', alt: 'Modern relaxed outfit inspiration' },
      { id: 'linen-coord', title: 'Wide-leg co-ord', mood: 'Modern', description: 'Pair a simple boxy top and fluid wide-leg trousers in a tonal palette for an easy, polished set.', neckline: 'Boat neck or band collar', sleeves: 'Relaxed elbow sleeve', embroidery: 'Small tonal detail at the pocket', border: 'Simple hems with narrow contrast piping', image: '/images/accessories_ref.jpg', alt: 'Coordinated contemporary outfit inspiration' },
    ],
  },
  {
    id: 'velvet',
    name: 'Velvet',
    note: 'Plush with a rich surface',
    description: 'Velvet has a raised pile that catches light and gives colour depth. Its thickness and stretch vary, so choose a silhouette and seam finish that suit the particular velvet.',
    properties: ['Soft raised pile', 'Light changes across the surface', 'Often used for cooler-weather occasions'],
    garments: ['Jackets', 'Blouses', 'Lehengas', 'Evening dresses'],
    colours: [
      { name: 'Burgundy', hex: '#6f2f43' },
      { name: 'Forest', hex: '#315345' },
      { name: 'Midnight', hex: '#303b57' },
      { name: 'Antique brass', hex: '#a58552' },
    ],
    designs: [
      { id: 'velvet-jacket', title: 'Embroidered short jacket', mood: 'Traditional', description: 'A cropped jacket brings velvet’s depth into a festive look; concentrate embroidery where it frames the face.', neckline: 'Band collar or shallow V', sleeves: 'Full fitted sleeve', embroidery: 'Fine metallic thread at neckline and cuffs', border: 'Narrow woven trim at front opening', image: '/images/dress_styles.jpg', alt: 'Occasion jacket design inspiration' },
      { id: 'velvet-gown', title: 'Clean-lined evening gown', mood: 'Modern', description: 'A simple column or gently flared gown lets the plush surface stand out; avoid adding bulk to already thick seams.', neckline: 'Square or softly draped neck', sleeves: 'Long slim sleeve or sleeveless', embroidery: 'Minimal tonal embellishment', border: 'Clean hem with suitable pile direction', image: '/images/inspiration_ref.jpg', alt: 'Evening gown styling inspiration' },
      { id: 'velvet-skirt', title: 'Festive wrap skirt', mood: 'Modern', description: 'A wrap or gently A-line skirt creates an easy occasion piece when paired with a lighter, simpler blouse.', neckline: 'Pair with a simple V-neck blouse', sleeves: 'Short sleeve with clean cuff', embroidery: 'Small motifs near the waistband', border: 'Subtle contrast piping at the wrap edge', image: '/images/dupatta_ref.jpg', alt: 'Festive skirt and blouse inspiration' },
    ],
  },
];

function Logo() {
  return (
    <Link className="brand" to="/" aria-label="StyleGen AI home">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <span className="brand-copy"><strong>StyleGen <em>AI</em></strong><small>PERSONAL FASHION STUDIO</small></span>
    </Link>
  );
}

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const closeMenu = () => setMenuOpen(false);
  const goCategories = event => {
    event.preventDefault();
    closeMenu();
    if (location.pathname !== '/') {
      navigate('/');
      window.setTimeout(() => document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' }), 60);
    } else {
      document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
    }
  };
  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo />
        <button className="mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen}>
          <span /><span />
        </button>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
          <a href="/#categories" onClick={goCategories}>Categories</a>
          <NavLink to="/ai-stylist" onClick={closeMenu}>Features</NavLink>
          <NavLink to="/my-designs" onClick={closeMenu}>My Designs</NavLink>
        </nav>
        <Link className="header-cta" to="/fabric-designer">Open Studio <span>↗</span></Link>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <Logo />
      <span>Thoughtful fashion, made personal.</span>
      <span>© {new Date().getFullYear()} StyleGen AI</span>
    </footer>
  );
}

function HomePage() {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="hero-copy">
          <p className="eyebrow"><span /> YOUR PERSONAL FASHION STUDIO</p>
          <h1>Your Style,<br /><em>Reimagined</em> with AI</h1>
          <p className="hero-subtitle">Explore fabric ideas, thoughtful outfit guidance, and colour pairings for your next design.</p>
          <div className="hero-actions">
            <Link className="button button-dark" to="/fabric-designer">Explore Fashion Studio <span>↗</span></Link>
            <Link className="button button-outline" to="/fabric-designer">Start Designing <span>→</span></Link>
          </div>
          <div className="hero-note"><span className="note-line" /> A more considered way to get dressed.</div>
        </div>
        <div className="hero-art" aria-label="Fashion inspiration collage">
          <div className="hero-photo hero-photo-main"><img src="/images/inspiration_ref.jpg" alt="Fashion inspiration and garment details" /></div>
          <div className="hero-photo hero-photo-detail"><img src="/images/dress_styles.jpg" alt="Dress silhouettes and fabric ideas" /></div>
          <div className="hero-caption"><span>THE STYLE EDIT</span><strong>Made for your<br />point of view.</strong></div>
          <span className="hero-orbit" aria-hidden="true">S · G</span>
        </div>
      </section>

      <section className="category-section" id="categories">
        <div className="category-heading">
          <div><p className="eyebrow">CHOOSE YOUR CREATIVE DIRECTION</p><h2>Enter your <em>studio</em></h2></div>
          <p>Two ways to make fashion feel more like you.</p>
        </div>
        <div className="category-grid">
          <article className="category-card">
            <Link className="category-image" to="/fabric-designer" aria-label="Explore Fabric Designer">
              <img src="/images/dress_styles.jpg" alt="Fabric and dress design ideas" />
              <span className="image-index">01 / DESIGN</span><span className="image-arrow">↗</span>
            </Link>
            <div className="category-info">
              <div><p className="eyebrow">FROM TEXTILE TO SILHOUETTE</p><h3>Fabric Designer</h3></div>
              <p>Explore fabric properties and curated traditional and modern design ideas.</p>
              <Link className="text-link" to="/fabric-designer">Explore Fabric Designer <span>→</span></Link>
            </div>
          </article>
          <article className="category-card">
            <Link className="category-image category-image-stylist" to="/ai-stylist" aria-label="Explore AI Personal Stylist">
              <img src="/images/accessories_ref.jpg" alt="Fashion styling and accessories inspiration" />
              <span className="image-index">02 / STYLE</span><span className="image-arrow">↗</span>
            </Link>
            <div className="category-info">
              <div><p className="eyebrow">A LOOK THAT FEELS LIKE YOU</p><h3>AI Personal Stylist</h3></div>
              <p>Get outfit analysis, thoughtful accessories, and personal styling suggestions.</p>
              <Link className="text-link" to="/ai-stylist">Explore AI Stylist <span>→</span></Link>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}

function PageIntro({ eyebrow, title, description, back = '/' }) {
  return (
    <div className="page-intro">
      <Link to={back} className="back-link">← All studios</Link>
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}

function FeatureNav({ items }) {
  return (
    <nav className="feature-nav" aria-label="Studio features">
      {items.map(item => <a key={item.to} href={item.to}><span>{item.number}</span>{item.label}<b>↗</b></a>)}
    </nav>
  );
}

function FabricDesignerPage() {
  const [selectedId, setSelectedId] = useState(FABRIC_STUDIO[0].id);
  const [favoriteError, setFavoriteError] = useState('');
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const fabric = FABRIC_STUDIO.find(item => item.id === selectedId) || FABRIC_STUDIO[0];
  const isSaved = design => favorites.some(item => item.studioId === `fabric:${fabric.id}:${design.id}`);
  const toggleFavorite = design => {
    const studioId = `fabric:${fabric.id}:${design.id}`;
    const existing = favorites.find(item => item.studioId === studioId);
    const next = existing
      ? favorites.filter(item => item.studioId !== studioId)
      : [{
        id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${design.id}`,
        studioId,
        title: design.title,
        feature: 'Fabric Design Studio',
        imageUrl: design.image,
        description: design.description,
        fabric: fabric.name,
        savedAt: new Date().toISOString(),
      }, ...favorites].slice(0, 60);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      setFavorites(next);
      setFavoriteError('');
    } catch {
      setFavoriteError('Your browser could not save this favourite. Check your storage settings and try again.');
    }
  };
  return (
    <main className="studio-page fabric-page">
      <PageIntro eyebrow="THE FABRIC DESIGN STUDIO" title={<>Choose your fabric.<br /><em>Find your design.</em></>} description="Explore fabric properties, clothing ideas, finishing details, and colour pairings. Select a fabric to begin—no upload or AI image generation needed." />
      <div className="fabric-pause-note" role="status">
        <span aria-hidden="true">✦</span>
        <p><strong>Inspiration mode</strong> · Image generation is paused. These are static reference images and design suggestions.</p>
      </div>
      {favoriteError && <p className="error-banner" role="alert">{favoriteError}</p>}
      <section className="fabric-choice-section" aria-labelledby="fabric-choice-heading">
        <div className="fabric-studio-heading">
          <div><p className="eyebrow">01 / START WITH A MATERIAL</p><h2 id="fabric-choice-heading">What are you <em>working with?</em></h2></div>
          <p>Not sure yet? Pick a fabric to see what it is commonly used for.</p>
        </div>
        <div className="fabric-choice-grid" role="group" aria-label="Choose a fabric">
          {FABRIC_STUDIO.map(item => (
            <button
              className={`fabric-choice ${item.id === fabric.id ? 'is-selected' : ''}`}
              type="button"
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              aria-pressed={item.id === fabric.id}
            >
              <span className={`fabric-choice-swatch swatch-${item.id}`} aria-hidden="true" />
              <span><strong>{item.name}</strong><small>{item.note}</small></span>
              <span className="fabric-choice-arrow" aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>
      <section className="fabric-detail-panel" aria-live="polite" aria-labelledby="selected-fabric-title">
        <div className="fabric-detail-intro">
          <div className="fabric-detail-copy">
            <p className="eyebrow">02 / YOUR FABRIC GUIDE</p>
            <h2 id="selected-fabric-title">{fabric.name}<br /><em>design notes</em></h2>
            <p className="fabric-detail-description">{fabric.description}</p>
            <h3>At a glance</h3>
            <ul className="fabric-property-list">{fabric.properties.map(property => <li key={property}>{property}</li>)}</ul>
            <h3>Often used for</h3>
            <div className="fabric-garment-tags">{fabric.garments.map(garment => <span key={garment}>{garment}</span>)}</div>
          </div>
          <figure className="fabric-reference-figure">
            <img src={fabric.designs[0].image} alt={fabric.designs[0].alt} />
            <figcaption><span>STATIC REFERENCE</span><strong>{fabric.designs[0].title}</strong></figcaption>
          </figure>
        </div>
        <section className="fabric-design-ideas" aria-labelledby="fabric-ideas-heading">
          <div className="fabric-studio-heading">
            <div><p className="eyebrow">03 / TRADITIONAL &amp; MODERN</p><h2 id="fabric-ideas-heading">Design <em>directions</em></h2></div>
            <p>Use these as a starting point. Adjust details to suit your fabric and comfort.</p>
          </div>
          <div className="fabric-idea-grid">
            {fabric.designs.map(design => (
              <article className="fabric-idea-card" key={design.id}>
                <div className="fabric-idea-image">
                  <img src={design.image} alt={design.alt} loading="lazy" />
                  <span>{design.mood}</span>
                </div>
                <div className="fabric-idea-content">
                  <div className="fabric-idea-title">
                    <div><p className="eyebrow">{fabric.name} · {design.mood}</p><h3>{design.title}</h3></div>
                    <button className={`fabric-favorite ${isSaved(design) ? 'is-saved' : ''}`} type="button" onClick={() => toggleFavorite(design)} aria-pressed={isSaved(design)} aria-label={`${isSaved(design) ? 'Remove' : 'Save'} ${design.title} ${isSaved(design) ? 'from' : 'to'} favourites`}>{isSaved(design) ? '♥' : '♡'}<span>{isSaved(design) ? 'Saved' : 'Save idea'}</span></button>
                  </div>
                  <p className="fabric-idea-description">{design.description}</p>
                  <dl className="fabric-design-specs">
                    <div><dt>Neckline</dt><dd>{design.neckline}</dd></div>
                    <div><dt>Sleeves</dt><dd>{design.sleeves}</dd></div>
                    <div><dt>Embroidery</dt><dd>{design.embroidery}</dd></div>
                    <div><dt>Border &amp; finish</dt><dd>{design.border}</dd></div>
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="fabric-colour-guide" aria-labelledby="fabric-colours-heading">
          <div><p className="eyebrow">04 / A COLOUR STORY TO TRY</p><h2 id="fabric-colours-heading">Pair it with <em>confidence</em></h2><p>These are starting-point combinations, not rules. Try a swatch beside your fabric in natural light.</p></div>
          <div className="fabric-colour-swatches">
            {fabric.colours.map(colour => <div className="fabric-colour-swatch" key={colour.name}><span style={{ backgroundColor: colour.hex }} aria-label={`${colour.name} colour swatch`} /><strong>{colour.name}</strong></div>)}
          </div>
        </section>
      </section>
    </main>
  );
}

function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

async function postJson(path, payload) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail || result.message || `Request failed (${response.status}).`);
  if (result.provider_available === false) throw new Error(result.message || 'AI provider is unavailable.');
  return result;
}

async function analyzeImage(feature, prompt, files) {
  const images = await Promise.all(files.map(async file => ({ data_url: await toDataUrl(file) })));
  const result = await postJson('/api/analyze', { feature, prompt, images });
  if (result.text) throw new Error(result.text);
  return result;
}

function useFashionStudio(feature, prompt, files) {
  const [analysis, setAnalysis] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    if (!files.length) {
      setError(feature === 'tryon' ? 'Upload a clear full-length photo to continue.' : 'Upload an outfit image to continue.');
      return;
    }
    setBusy(true);
    setError('');
    setAnalysis(null);
    try {
      const result = await analyzeImage(feature, prompt, files);
      setAnalysis(result);
    } catch (requestError) {
      setError(requestError.message || 'The fashion service could not complete this request.');
    } finally {
      setBusy(false);
    }
  };
  return { analysis, busy, error, run };
}

function ImagePicker({ files, onChange, multiple = false, label = 'Upload an outfit photo' }) {
  const [previews, setPreviews] = useState([]);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const urls = files.map(file => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach(URL.revokeObjectURL);
  }, [files]);
  return (
    <label className="image-picker">
      <input type="file" accept={IMAGE_TYPES.join(',')} multiple={multiple} onChange={event => {
        const selected = Array.from(event.target.files || []);
        const invalid = selected.find(file => !IMAGE_TYPES.includes(file.type) || file.size > 10 * 1024 * 1024);
        if (invalid) {
          setNotice(invalid.size > 10 * 1024 * 1024 ? 'Each image must be 10 MB or smaller.' : 'Choose a JPEG, PNG, or WEBP image.');
          event.target.value = '';
          return;
        }
        setNotice('');
        onChange(selected);
      }} />
      {previews.length ? <div className="picker-previews">{previews.map((url, index) => <img src={url} alt={`Uploaded fashion reference ${index + 1}`} key={url} />)}</div> : <span className="picker-empty"><b>＋</b><strong>{label}</strong><small>JPG, PNG or WEBP · max 10 MB each</small></span>}
      {previews.length > 0 && <span className="picker-change">Choose different image{multiple ? 's' : ''}</span>}
      {notice && <span className="picker-notice" role="alert">{notice}</span>}
    </label>
  );
}

function JsonAnalysis({ data }) {
  const entries = Object.entries(data || {}).filter(([key, value]) => !/image.?prompt/i.test(key) && value != null);
  return (
    <div className="analysis-grid">
      {entries.map(([key, value]) => {
        return <article className="analysis-item" key={key}><span>{formatAnalysisLabel(key)}</span><AnalysisValue value={value} /></article>;
      })}
    </div>
  );
}

function formatAnalysisLabel(label) {
  const formatted = label.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').replace(/\s+/g, ' ').trim();
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function AnalysisValue({ value }) {
  if (value == null) return null;
  if (Array.isArray(value)) {
    if (value.every(item => item == null || ['string', 'number', 'boolean'].includes(typeof item))) {
      return <p>{value.filter(item => item != null).map(String).join(' · ')}</p>;
    }
    return (
      <ul className="analysis-value-list">
        {value.map((item, index) => <li key={index}><AnalysisValue value={item} /></li>)}
      </ul>
    );
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value).filter(([, item]) => item != null);
    return (
      <dl className="analysis-value-details">
        {entries.map(([key, item]) => <div key={key}><dt>{formatAnalysisLabel(key)}</dt><dd><AnalysisValue value={item} /></dd></div>)}
      </dl>
    );
  }
  return <p>{String(value)}</p>;
}

function AnalysisStudio({ mode }) {
  const [files, setFiles] = useState([]);
  const [request, setRequest] = useState('');
  const feature = mode === 'match' ? 'matcher' : mode === 'tryon' ? 'tryon' : 'stylist';
  const defaultPrompt = mode === 'match'
    ? 'Compare these uploaded clothing and accessory images. Explain whether they coordinate and what to change.'
    : mode === 'tryon'
      ? 'Describe how the requested outfit could be styled for this person. Do not claim to generate or alter an image.'
      : 'Analyze this outfit and create a complete personalized look with earrings, necklace, footwear, handbag, hairstyle and suitable alternatives.';
  const { analysis, busy, error, run } = useFashionStudio(feature, request.trim() || defaultPrompt, files);
  const isMatching = mode === 'match';
  const isTryon = mode === 'tryon';
  const title = isMatching ? 'Accessory matcher' : isTryon ? 'Virtual try-on' : mode === 'analysis' ? 'Outfit analysis' : 'Your personal stylist';
  const description = isMatching
    ? 'Bring two fashion pieces together. Compare their palette, material, and style with practical styling advice.'
    : isTryon
      ? 'Get written outfit suggestions based on your photo and styling request. Image try-on is paused.'
      : mode === 'analysis'
        ? 'A closer reading of your outfit, from its colour story to texture and silhouette.'
        : 'Get a thoughtful, complete styling direction from your outfit photo.';
  return (
    <main className="studio-page">
      <PageIntro eyebrow="THE PERSONAL STYLE STUDIO" title={<>{title}<br /><em>with a point of view.</em></>} description={description} />
      <FeatureNav items={[
        { number: '01', label: 'Outfit analysis', to: '/outfit-analysis' },
        { number: '02', label: 'Accessory matcher', to: '/accessory-matcher' },
        { number: '03', label: 'Complete look', to: '/ai-stylist' },
        { number: '04', label: 'Virtual try-on', to: '/virtual-tryon' },
        { number: '05', label: 'Fashion chat', to: '/fashion-chat' },
      ]} />
      <section className="workbench">
        <div className="workbench-input">
          <p className="eyebrow">01 / YOUR REFERENCE</p>
          <h2>{isMatching ? 'Add your pieces' : 'Start with a photo'}</h2>
          <p className="muted">{isMatching ? 'Upload the outfit and one or more accessories to compare.' : 'A clear image helps the AI make more relevant recommendations.'}</p>
          <ImagePicker files={files} onChange={setFiles} multiple={isMatching} label={isMatching ? 'Upload outfit and accessories' : 'Upload an outfit photo'} />
          <label className="field-label" htmlFor={`${mode}-request`}>{isTryon ? 'What would you like to try?' : isMatching ? 'What would you like to know?' : 'Styling direction (optional)'}</label>
          <textarea id={`${mode}-request`} className="request-field" value={request} onChange={event => setRequest(event.target.value)} placeholder={isTryon ? 'e.g. an ivory Anarkali with antique gold details' : isMatching ? 'e.g. do these earrings complement my dress?' : 'e.g. style this for an evening wedding'} rows={3} />
          {error && <div className="error-banner" role="alert">{error}</div>}
          <button className="button button-dark button-wide" onClick={run} disabled={busy}>{busy ? <><span className="spinner" /> Analyzing your photo…</> : 'Analyze photo'} <span>→</span></button>
        </div>
        <div className="workbench-output">
          <div className="output-heading"><p className="eyebrow">02 / YOUR STYLE EDIT</p><span className="status-dot">{analysis ? 'READY' : 'AWAITING PHOTO'}</span></div>
          {analysis ? <JsonAnalysis data={analysis} /> : <div className="empty-state"><span className="empty-monogram">S</span><p>Your personalized fashion reading<br />will appear here.</p></div>}
        </div>
      </section>
      <section className="studio-feature-links">
        <h2>Explore the style studio</h2>
        <div className="mini-feature-grid">
          <Link to="/outfit-analysis">Outfit analysis <span>→</span></Link><Link to="/accessory-matcher">Accessory matcher <span>→</span></Link>
          <Link to="/ai-stylist">Complete look generator <span>→</span></Link><Link to="/virtual-tryon">Virtual try-on <span>→</span></Link>
          <Link to="/fashion-chat">Fashion AI chat <span>→</span></Link>
        </div>
      </section>
    </main>
  );
}

function ChatPage() {
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([]);
  const [chatFiles, setChatFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const send = async event => {
    event.preventDefault();
    const text = message.trim();
    if (!text || busy) return;
    const next = [...history, { role: 'user', content: text }];
    setHistory(next);
    setMessage('');
    setBusy(true);
    setError('');
    try {
      const images = await Promise.all(chatFiles.map(async file => ({ data_url: await toDataUrl(file) })));
      const result = await postJson('/api/chat', { message: text, history: history.map(({ role, content }) => ({ role, content })), images });
      setHistory([...next, { role: 'assistant', content: result.message }]);
      setChatFiles([]);
    } catch (requestError) {
      setHistory(history);
      setMessage(text);
      setError(requestError.message || 'Fashion chat could not reach its AI provider.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="studio-page">
      <PageIntro eyebrow="A CONVERSATION ABOUT PERSONAL STYLE" title={<>Ask your <em>fashion AI.</em></>} description="Get focused ideas for outfits, fabrics, colour pairings, and the details that bring a look together. Image generation is paused." />
      <FeatureNav items={[{ number: '01', label: 'Complete look', to: '/ai-stylist' }, { number: '02', label: 'Outfit analysis', to: '/outfit-analysis' }, { number: '03', label: 'Accessory matcher', to: '/accessory-matcher' }]} />
      <section className="chat-panel">
        <div className="chat-context"><span className="chat-avatar">S</span><div><strong>StyleGen AI</strong><small>Fashion-only style assistant</small></div></div>
        <div className="chat-messages" aria-live="polite">
          {!history.length && <div className="chat-welcome"><p className="eyebrow">YOUR STYLE, IN CONVERSATION</p><h2>Where shall we begin?</h2><p>Ask about an occasion, an outfit, or how to make a favourite piece feel new.</p><div className="suggestion-row"><button onClick={() => setMessage('What accessories would suit a silk saree for an evening wedding?')}>Style a wedding look</button><button onClick={() => setMessage('How can I pair warm neutrals with a floral print?')}>Explore colour pairing</button></div></div>}
          {history.map((item, index) => <div className={`chat-bubble ${item.role}`} key={`${index}-${item.role}`}><span>{item.role === 'user' ? 'YOU' : 'STYLEGEN AI'}</span><p>{item.content}</p></div>)}
          {busy && <div className="chat-bubble assistant"><span>STYLEGEN AI</span><p className="thinking">Considering your style…</p></div>}
        </div>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <div className="chat-attachment">
          <label>＋ Add an outfit photo<input type="file" accept={IMAGE_TYPES.join(',')} onChange={event => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (!IMAGE_TYPES.includes(file.type) || file.size > 10 * 1024 * 1024) {
              setError(file.size > 10 * 1024 * 1024 ? 'Chat images must be 10 MB or smaller.' : 'Choose a JPEG, PNG, or WEBP image.');
              event.target.value = '';
              return;
            }
            setError('');
            setChatFiles([file]);
          }} /></label>
          {chatFiles[0] && <span>{chatFiles[0].name} <button type="button" onClick={() => setChatFiles([])}>Remove</button></span>}
        </div>
        <form className="chat-form" onSubmit={send}><input value={message} onChange={event => setMessage(event.target.value)} placeholder="Ask a fashion question…" aria-label="Fashion question" /><button className="button button-dark" disabled={busy || !message.trim()}>Send <span>→</span></button></form>
      </section>
    </main>
  );
}

function MyDesignsPage() {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); } catch { return []; }
  });
  const remove = id => {
    const updated = items.filter(item => item.id !== id);
    setItems(updated);
    localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
  };
  return (
    <main className="studio-page">
      <PageIntro eyebrow="YOUR PERSONAL ARCHIVE" title={<>Made by you.<br /><em>Kept for you.</em></>} description="Your saved design ideas and styling references, all in one place." />
      {!items.length ? <section className="saved-empty"><span className="empty-monogram">S</span><h2>Your edit is just beginning.</h2><p>Save a fabric design idea from the Fabric Design Studio and it will find a home here.</p><div><Link className="button button-dark" to="/fabric-designer">Visit Fabric Studio →</Link><Link className="text-link" to="/ai-stylist">Explore your style →</Link></div></section> :
        <section className="saved-grid">{items.map(item => <article className="saved-card" key={item.id}><a href={item.imageUrl} target="_blank" rel="noreferrer"><img src={item.imageUrl} alt={item.title} /></a><div><p className="eyebrow">{item.fabric ? `${item.fabric} · ${item.feature}` : item.feature}</p><h2>{item.title}</h2>{item.description && <p className="saved-description">{item.description}</p>}<div className="saved-actions"><a href={item.imageUrl} download>Download</a><button onClick={() => remove(item.id)}>Remove</button></div></div></article>)}</section>}
    </main>
  );
}

function NotFound() {
  return <main className="not-found"><p className="eyebrow">PAGE NOT FOUND</p><h1>This style is not in the collection.</h1><Link className="button button-dark" to="/">Return home →</Link></main>;
}

export default function App() {
  const location = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); }, [location.pathname]);
  return (
    <div className="app-shell">
      <SiteHeader />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/fabric-designer" element={<FabricDesignerPage />} />
        <Route path="/ai-stylist" element={<AnalysisStudio mode="stylist" />} />
        <Route path="/outfit-analysis" element={<AnalysisStudio mode="analysis" />} />
        <Route path="/accessory-matcher" element={<AnalysisStudio mode="match" />} />
        <Route path="/virtual-tryon" element={<AnalysisStudio mode="tryon" />} />
        <Route path="/fashion-chat" element={<ChatPage />} />
        <Route path="/my-designs" element={<MyDesignsPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <SiteFooter />
    </div>
  );
}
