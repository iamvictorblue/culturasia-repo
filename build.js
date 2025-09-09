const fs = require("fs");
const path = require("path");
const mammoth = require("mammoth");
const cheerio = require("cheerio");

const DOCS_DIR = path.resolve(__dirname, "docx");
const PUBLIC_DIR = path.resolve(__dirname, "public");
const ASSETS_DIR = path.resolve(__dirname, "EUROTRIP 2026");

// Function to remove emojis
function removeEmojis(text) {
  if (!text || typeof text !== 'string') return text || '';
  return text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{200D}\u{23CF}\u{23E9}\u{23FA}\u{25AA}\u{25AB}\u{25FB}\u{25FC}\u{25FD}\u{25FE}\u{2B06}\u{2B07}\u{2B05}\u{2B0C}\u{2B50}\u{2B55}\u{3030}\u{303D}\u{3297}\u{3299}\u{1FAD0}-\u{1FAD9}\u{1FAE0}-\u{1FAE7}\u{1FAF0}-\u{1FAF6}]/gu, '');
}

/**
 * Resolve actual .docx filenames in a resilient way (ignores accents/case)
 */
function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function findDocxByKeywords(keywords) {
  const files = fs.readdirSync(DOCS_DIR).filter((f) => f.toLowerCase().endsWith(".docx"));
  const target = files.find((f) => {
    const n = normalize(f);
    return keywords.every((k) => n.includes(normalize(k)));
  });
  return target || null;
}

function slugify(text) {
  const base = normalize(text)
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return base || "seccion";
}

const pages = [
  {
    file: () => findDocxByKeywords(["informacion", "general"]),
    slug: "informacion-general",
    label: "Información General",
    title: "Información General",
  },
  {
    file: () => findDocxByKeywords(["que", "incluye", "viaje"]),
    slug: "que-incluye",
    label: "¿Qué incluye el viaje?",
    title: "¿Qué incluye el viaje?",
  },
  {
    file: () => findDocxByKeywords(["costo", "viaje"]),
    slug: "costo-y-metodos-de-pago",
    label: "Costo y métodos de pago",
    title: "Costo y métodos de pago",
  },
  {
    file: () => findDocxByKeywords(["preguntas", "frecuentes"]),
    slug: "preguntas-frecuentes",
    label: "Preguntas frecuentes",
    title: "Preguntas frecuentes",
  },
  {
    file: () => findDocxByKeywords(["contacto"]),
    slug: "contacto",
    label: "Contacto",
    title: "Contacto",
  },
];

const NAV = [
  { href: "index.html", label: "Home" },
  ...pages.map((p) => ({ href: `${p.slug}.html`, label: p.label })),
];

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function copyAsset(srcName, destName) {
  const src = path.join(ASSETS_DIR, srcName);
  const dest = path.join(PUBLIC_DIR, "assets", destName);
  if (fs.existsSync(src)) {
    ensureDir(path.dirname(dest));
    fs.copyFileSync(src, dest);
    return path.relative(PUBLIC_DIR, dest).replace(/\\/g, "/");
  }
  return null;
}

function renderTemplate({ title, content, active }) {
  const navItems = NAV.map((n) => {
    const isActive = n.label === active;
    return `<li><a ${isActive ? 'class="active"' : ""} href="${n.href}">${n.label}</a></li>`;
  });
  const cta = `<li><a class="cta-link" href="http://www.efstudyabroad.com/2909747as" target="_blank" rel="noopener">INSCRÍBETE</a></li>`;
  const navHtml = [...navItems, cta].join("");

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} • CulturAsiaTour 2026</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css" />
  <meta name="description" content="CulturAsiaTour 2026 - Viaje educativo a Corea del Sur y Japón" />
  <meta name="theme-color" content="#b54b4b" />
  <link rel="icon" href="assets/logo.png" />
</head>
<body>
  <header class="site-header">
    <div class="brand">
      <img src="assets/logo.png" alt="CulturAsiaTour Logo" />
      <div>
        <strong>CulturAsiaTour</strong>
        <span>Viaje educativo 2026</span>
      </div>
    </div>
    <button class="menu-btn" aria-expanded="false" aria-controls="site-nav">Menú</button>
    <nav id="site-nav">
      <ul class="nav">${navHtml}</ul>
    </nav>
  </header>

  <main class="container">
    ${content}
  </main>

  <footer class="site-footer">
    <p>© ${new Date().getFullYear()} CulturAsiaTour. Publicado en Netlify.</p>
  </footer>
  <script>
    (function(){
      var btn=document.querySelector('.menu-btn');
      var nav=document.querySelector('.nav');
      if(btn&&nav){
        btn.addEventListener('click',function(){
          var open=nav.classList.toggle('open');
          btn.setAttribute('aria-expanded', String(open));
        });
      }
      // Smooth scrolling for anchor links
      document.addEventListener('click',function(e){
        var a=e.target.closest('a[href^="#"]');
        if(!a) return;
        var id=a.getAttribute('href').slice(1);
        var el=document.getElementById(id);
        if(el){
          e.preventDefault();
          el.scrollIntoView({behavior:'smooth',block:'start'});
          history.replaceState(null,'','#'+id);
        }
      });
      // Back to top button
      var topBtn=document.createElement('button');
      topBtn.className='back-to-top';
      topBtn.title='Volver arriba';
      topBtn.innerText='↑';
      document.body.appendChild(topBtn);
      topBtn.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'});});
      var toggleTop=function(){topBtn.style.display=(window.scrollY>320)?'inline-flex':'none'};
      toggleTop();
      window.addEventListener('scroll',toggleTop,{passive:true});
    })();
  </script>
  <script>
    (function(){
      var link=document.querySelector('[data-lightbox="poster"]');
      if(!link) return;
      var overlay=document.createElement('div');
      overlay.className='lightbox';
      overlay.setAttribute('hidden','');
      var img=document.createElement('img');
      overlay.appendChild(img);
      document.body.appendChild(overlay);

      function open(src){
        img.src=src; overlay.removeAttribute('hidden');
      }
      function close(){ overlay.setAttribute('hidden',''); img.src=''; }

      link.addEventListener('click',function(e){
        e.preventDefault(); open(link.getAttribute('href'));
      });
      overlay.addEventListener('click',function(){ close(); });
      document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
    })();
  </script>
</body>
</html>`;
}

async function convertDocxToHtml(docxPath) {
  const result = await mammoth.convertToHtml({ path: docxPath }, {
    styleMap: [
      "p[style-name='Heading 1'] => h1:fresh",
      "p[style-name='Heading 2'] => h2:fresh",
      "p[style-name='Heading 3'] => h3:fresh",
      "u => u",
      "b => strong",
      "i => em",
    ],
    convertImage: mammoth.images.imgElement(function(image) {
      return image.read("base64").then(function(imageBuffer) {
        return {
          src: "data:" + image.contentType + ";base64," + imageBuffer
        };
      });
    })
  });
  
  // Post-process to enhance headings and leading paragraph
  const $ = cheerio.load(result.value);

  // Remove emojis from text content only, preserving all HTML structure
  $('*').contents().filter(function() {
    return this.nodeType === 3; // Text nodes only
  }).each(function() {
    this.textContent = removeEmojis(this.textContent);
  });

  // Promote strong-only paragraphs that look like headings
  $("p").each((_, el) => {
    const $el = $(el);
    const html = $el.html() || "";
    const text = $el.text().trim();
    const isStrongOnly = /^\s*<strong>[\s\S]*<\/strong>\s*$/.test(html);
    const isLikelyHeading = /^(introducción|informacion general|información general|que incluye|qué incluye|costo|metodos de pago|métodos de pago|preguntas frecuentes|contacto|itinerario|objetivos|políticas|politicas|incluye|no incluye)/i.test(text);
    if (isStrongOnly || isLikelyHeading) {
      // Decide level by length
      const level = text.length < 26 ? "h1" : text.length < 58 ? "h2" : "h3";
      $el.replaceWith(`<${level}>${text}</${level}>`);
    }
  });

  // Secondary pass: turn short question lines or title-like lines into h3 headings
  function looksLikeQuestionHeading(text){
    return /^¿.*\?$/.test(text) && text.length <= 120;
  }
  function looksLikeShortTitle(text){
    if (text.length < 4 || text.length > 90) return false;
    if (/[\.\!\?]{1}.*\w/.test(text)) return false; // avoid paragraphs with sentences
    const kw = /(itinerario|requisitos|incluye|no incluye|costo|costos|pagos|metodos de pago|métodos de pago|registro|inscripción|inscripcion|informacion|información|alojamiento|transporte|seguro|contacto|politicas|políticas)/i;
    return kw.test(text);
  }
  function looksLikeContactLabel(text){
    const label = /^(correo|email|e-mail|tel[eé]fono|telefono|whatsapp|coordinador|director|sitio web|web|redes sociales|instagram|facebook|qr|c[óo]digo qr|codigo qr|escanea|oficina|direcci[óo]n|horario|atenci[óo]n)(:|\b)/i;
    return label.test(text) && text.length <= 80;
  }
  function looksLikeIncludeSectionLabel(text){
    if (text.endsWith(":") && text.length <= 60) return true;
    if (/^(En Corea del Sur|En Jap[óo]n)/i.test(text)) return true;
    if (/^(SE[ÚU]L|BUS[ÁA]N|KIOTO|NARA|TOKIO|Monte Fuji|Tokio a tu manera|[ÚU]ltimos momentos)/i.test(text)) return true;
    if (/^[🚅🎟️🇰🇷🚄✈️🦌⛩️🗼📸]/.test(text)) return true;
    return false;
  }
  function looksLikePageTitle(text){
    return /^(¿Qué incluye el viaje\?|¿Qué incluye el CulturAsiaTour\?)/i.test(text);
  }
  
  // First pass: convert page titles to H1
  $("p").each((_, el) => {
    const $el = $(el);
    const text = $el.text().trim();
    if (!text) return;
    if (looksLikePageTitle(text)) {
      $el.replaceWith(`<h1>${text}</h1>`);
    }
  });
  $("p").each((_, el) => {
    const $el = $(el);
    const text = $el.text().trim();
    if (!text) return;
    if (looksLikeQuestionHeading(text) || looksLikeShortTitle(text) || looksLikeContactLabel(text) || looksLikeIncludeSectionLabel(text)) {
      $el.replaceWith(`<h3>${text}</h3>`);
    }
  });

  // Split paragraphs that start with a heading-like first line followed by a <br>
  $("p").each((_, el) => {
    const $el = $(el);
    const html = $el.html() || "";
    const m = html.match(/^\s*([^<]+?)\s*<br\s*\/?>([\s\S]*)$/i);
    if (!m) return;
    const first = m[1].trim();
    const rest = m[2].trim();
    const isHeadingFirst = looksLikeQuestionHeading(first) || looksLikeShortTitle(first) || /^(nuestro compromiso|explora m[aá]s|no es turismo|es una experiencia)/i.test(first);
    if (isHeadingFirst) {
      const level = looksLikeQuestionHeading(first) ? 'h3' : first.length < 28 ? 'h2' : 'h3';
      $el.replaceWith(`<${level}>${first}</${level}><p>${rest}</p>`);
    }
  });

  // Linkify emails and URLs inside paragraphs (skip if already linked)
  $("p").each((_, el) => {
    const $el = $(el);
    if ($el.find('a').length > 0) return; // avoid duplicating existing links
    let html = $el.html() || "";
    html = html.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '<a href="mailto:$1">$1<\/a>');
    html = html.replace(/((https?:\/\/|www\.)[^\s<]+)/g, (m) => {
      const href = m.startsWith('http') ? m : `https://${m}`;
      return `<a href="${href}" target="_blank" rel="noopener">${m}<\/a>`;
    });
    $el.html(html);
  });

  // Process and style images from DOCX
  $("img").each((_, el) => {
    const $img = $(el);
    const src = $img.attr('src');
    if (src) {
      // Add styling to all images
      $img.addClass('docx-image');
      // Ensure alt text if missing
      if (!$img.attr('alt')) {
        $img.attr('alt', 'Imagen del documento');
      }
    }
  });

  // Mark the first paragraph after the first heading as a lead
  const firstHeading = $("h1,h2").first();
  if (firstHeading.length) {
    const nextPara = firstHeading.nextAll("p").filter((i, el) => $(el).text().trim().length > 0).first();
    if (nextPara.length) nextPara.addClass("lead");
  }

  // Ensure headings have IDs for anchors; de-duplicate IDs
  const usedIds = new Set();
  $("h1,h2,h3").each((_, el) => {
    const $h = $(el);
    const base = slugify($h.text());
    let id = base;
    let i = 2;
    while (usedIds.has(id)) id = `${base}-${i++}`;
    usedIds.add(id);
    $h.attr("id", id);
    // Insert an anchor link icon
    const anchor = `<a class="anchor" href="#${id}" aria-label="Enlace a la sección">#</a>`;
    if (!$h.find('a.anchor').length) $h.append(anchor);
  });

  return $.html();
}

async function build() {
  ensureDir(PUBLIC_DIR);
  ensureDir(path.join(PUBLIC_DIR, "assets"));

  const logo = copyAsset("ASIATRIP 2026 (FACEBOOK AVATAR).jpg", "logo.png");
  const bannerH = copyAsset("ASIATRIP 2026 (FACEBOOK BANNER).jpg", "banner-horizontal.jpg");
  const poster = copyAsset("ASIATRIP2026 (FLYER) 8.5X11.jpg", "poster.jpg");
  const bannerV = copyAsset("ASIATRIP2026 (ROLLUP BANNER) 33X82.jpg", "banner-vertical.jpg");
  if (!logo) {
    console.warn("Logo file not found in assets directory.");
  }

  // Home page
  const homeHtml = renderTemplate({
    title: "Home",
    active: "Home",
    content: `
      <section class="hero">
        ${bannerH ? `<img class="hero-img" src="${bannerH}" alt="Banner"/>` : ""}
        <div class="hero-text">
          <h1>¡Corea del Sur y Japón te esperan!</h1>
          <p>20 de mayo al 3 de junio de 2026 · Viaje cultural de 15 días</p>
        </div>
      </section>
      <div class="cta-wrap"><a class="cta-button" href="http://www.efstudyabroad.com/2909747as" target="_blank" rel="noopener">INSCRÍBETE</a></div>
      <section class="grid">
        ${poster ? `<a class="poster-link" href="${poster}" data-lightbox="poster"><img class="poster" src="${poster}" alt="Poster principal"/></a>` : ""}
      </section>
    `,
  });
  fs.writeFileSync(path.join(PUBLIC_DIR, "index.html"), homeHtml, "utf8");

  for (const page of pages) {
    const fileName = typeof page.file === "function" ? page.file() : page.file;
    if (!fileName) {
      console.warn(`Could not resolve DOCX for: ${page.label}`);
      continue;
    }
    const filePath = path.join(DOCS_DIR, fileName);
    if (!fs.existsSync(filePath)) {
      console.warn(`Missing DOCX: ${fileName}`);
      continue;
    }
    let html = await convertDocxToHtml(filePath);
    const ctaHtml = `<div class="cta-wrap"><a class="cta-button" href="http://www.efstudyabroad.com/2909747as" target="_blank" rel="noopener">INSCRÍBETE</a></div>`;
    // Inject one screenshot image per requested page
    const screenshotBySlug = {
      "informacion-general": "assets/Screenshot 2025-09-08 170602.png",
      "que-incluye": "assets/Screenshot 2025-09-08 170609.png",
      "preguntas-frecuentes": "assets/Screenshot 2025-09-08 170616.png",
    };
    const shot = screenshotBySlug[page.slug];
    const isCostoOrContacto = page.slug === 'costo-y-metodos-de-pago' || page.slug === 'contacto';
    // Place title (H1 or H2) first. For costo/contacto: show CTA after the first picture following the title.
    // Otherwise: insert screenshot (if any) then CTA near the top after the title.
    try {
      const $content = cheerio.load(`<div id=\"__root__\">${html}</div>`);
      const root = $content('#__root__');
      const firstHeading = root.find('h1,h2').first();
      if (firstHeading.length) {
        // Move any top-of-page images (or paragraphs containing only an image) that appear before the first heading to after it
        const children = root.children().toArray();
        const idx = children.findIndex((el) => el === firstHeading[0]);
        let insertAfter = firstHeading;
        if (idx > 0) {
          const beforeNodes = children.slice(0, idx);
          beforeNodes.forEach((node) => {
            const $node = $content(node);
            const tag = ($node.get(0) && $node.get(0).tagName) || '';
            if (tag === 'img') {
              insertAfter.after($node);
              insertAfter = $node;
            } else if (tag === 'p') {
              const imgs = $node.find('img');
              const textOnly = $node.clone().find('img').remove().end().text().trim() === '';
              if (imgs.length === 1 && textOnly) {
                insertAfter.after($node);
                insertAfter = $node;
              }
            }
          });
        }
        // Insert dedicated screenshot (if any) after the current anchor
        if (shot) {
          const alt = `Imagen relacionada - ${page.label}`;
          insertAfter.after(`<p><img class=\"screenshot\" src=\"${shot}\" alt=\"${alt}\"></p>`);
          insertAfter = insertAfter.next();
        }
        if (isCostoOrContacto) {
          // Find the first image after the current anchor and place CTA after it
          let walker = insertAfter.next();
          let imageContainer = null;
          while (walker && walker.length) {
            if (walker.is('img')) { imageContainer = walker; break; }
            if (walker.is('p') && walker.find('img').length) { imageContainer = walker; break; }
            walker = walker.next();
          }
          if (imageContainer) {
            imageContainer.after(ctaHtml);
          } else {
            insertAfter.after(ctaHtml);
          }
        } else {
          // Default: place CTA after the current anchor (after screenshot if present)
          insertAfter.after(ctaHtml);
        }
        html = root.html();
      } else {
        // No heading found
        if (isCostoOrContacto) {
          const $root = cheerio.load(html)('body');
          const firstImg = $root.find('img').first();
          if (firstImg.length) {
            const parentP = firstImg.closest('p');
            if (parentP.length && parentP.clone().find('img').remove().end().text().trim() === '') {
              parentP.after(ctaHtml);
            } else {
              firstImg.after(ctaHtml);
            }
            html = $root.html() || html;
          } else {
            html = `${ctaHtml}\\n${html}`;
          }
        } else {
          if (shot) {
            const alt = `Imagen relacionada - ${page.label}`;
            html = `<p><img class=\"screenshot\" src=\"${shot}\" alt=\"${alt}\"></p>\\n${ctaHtml}\\n${html}`;
          } else {
            html = `${ctaHtml}\\n${html}`;
          }
        }
      }
    } catch (e) {
      // Fallback behavior
      if (isCostoOrContacto) {
        html = `${html}\\n${ctaHtml}`;
      } else if (shot) {
        const alt = `Imagen relacionada - ${page.label}`;
        html = `<p><img class=\"screenshot\" src=\"${shot}\" alt=\"${alt}\"></p>\\n${ctaHtml}\\n${html}`;
      } else {
        html = `${ctaHtml}\\n${html}`;
      }
    }
    const articleClass = `content${page.slug === 'que-incluye' ? ' includes-page' : ''}`;
    const full = renderTemplate({ title: page.title, active: page.label, content: `<article class="${articleClass}">${html}</article>` });
    fs.writeFileSync(path.join(PUBLIC_DIR, `${page.slug}.html`), full, "utf8");
  }

  // Styles
  const styles = `:root{--bg:#cfd6da;--brand:#b54b4b;--brand-2:#8a3434;--ink:#17181a;--ink-2:#3b3d40;--card:#ffffff}
*{box-sizing:border-box}
html{font-size:16px}
@media (max-width:980px){html{font-size:15px}}
@media (max-width:720px){html{font-size:14px}}
@media (max-width:480px){html{font-size:13.5px}}
body{margin:0;padding:0;font-family:Montserrat,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:var(--ink);background:var(--bg)}

/* Header and nav */
.site-header{display:flex;justify-content:space-between;align-items:center;padding:16px 22px;background:linear-gradient(180deg,#eef2f5,rgba(238,242,245,.9));border-bottom:4px solid var(--brand)}
.brand{display:flex;gap:12px;align-items:center}
.brand img{width:52px;height:52px;border-radius:8px;object-fit:cover;box-shadow:0 4px 16px rgba(0,0,0,.18)}
.brand strong{display:block;font-weight:800;letter-spacing:.3px;font-size:1.05rem}
.brand span{display:block;font-size:.86rem;color:var(--ink-2)}
.nav{display:flex;gap:10px;list-style:none;margin:0;padding:0;flex-wrap:wrap}
.nav a{display:block;text-decoration:none;color:var(--ink);font-weight:700;padding:10px 12px;border-radius:10px;transition:all .18s ease}
.nav a.active,.nav a:hover{background:var(--brand);color:#fff;box-shadow:0 6px 16px rgba(181,75,75,.35)}
.nav .cta-link{background:var(--brand);color:#fff}
.nav .cta-link:hover{background:var(--brand-2)}
/* Mobile menu toggle */
.menu-btn{display:none}
@media (max-width:680px){
  .menu-btn{display:inline-flex;align-items:center;gap:8px;border:1px solid #d9dee2;background:#fff;color:var(--ink);border-radius:10px;padding:8px 10px;font-weight:700;z-index:1001;cursor:pointer}
  .site-header{position:relative;flex-wrap:wrap}
  nav{width:100%;margin-top:10px;position:relative}
  .nav{display:none;flex-direction:column;gap:12px;position:absolute;top:100%;left:0;right:0;background:var(--card);padding:20px;border-radius:0 0 14px 14px;box-shadow:0 8px 26px rgba(0,0,0,.15);z-index:1000;border-top:1px solid #e9ecef}
  .nav.open{display:flex}
  .nav a{width:100%;text-align:left;padding:12px 16px;border-radius:8px;margin:2px 0}
}

/* Layout */
.container{max-width:1180px;margin:28px auto;padding:0 18px;background:var(--card);border-radius:14px;box-shadow:0 10px 26px rgba(0,0,0,.12)}

/* Hero */
.hero{position:relative}
.hero-img{width:100%;height:360px;object-fit:cover;border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,.16)}
.hero-text{position:absolute;left:24px;bottom:18px;background:linear-gradient(90deg,rgba(0,0,0,.65),rgba(0,0,0,.35));color:#fff;padding:14px 16px;border-radius:10px}
.hero-text h1{margin:0 0 4px 0;font-size:2rem;letter-spacing:.2px}
.hero-text p{margin:0;font-weight:600}

/* Home grid visuals */
.grid{display:grid;grid-template-columns:minmax(280px,800px);justify-content:center;gap:20px;margin-top:24px}
.grid img{width:100%;height:auto;display:block}
.poster{width:100%;border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,.14);object-fit:cover}
.poster-link{position:relative;display:block}
.poster-link:after{content:"Ver";position:absolute;right:12px;bottom:12px;background:rgba(0,0,0,.6);color:#fff;font-weight:700;padding:6px 10px;border-radius:8px;opacity:.9}

/* Lightbox */
.lightbox{position:fixed;inset:0;background:rgba(0,0,0,.9);display:flex;align-items:center;justify-content:center;z-index:1000;padding:20px}
.lightbox img{max-width:96vw;max-height:92vh;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.lightbox[hidden]{display:none}

/* Typography scale */
.content{background:var(--card);padding:24px;border-radius:14px;box-shadow:0 10px 26px rgba(0,0,0,.12);line-height:1.7}
.content .lead{font-size:1.15rem;color:#2b2e31;line-height:1.85;background:#fbfbfc;border-left:4px solid #e3e7ea;padding:10px 12px;border-radius:8px}
.content h1{font-size:2.3rem;color:var(--brand);margin:6px 0 14px 0;line-height:1.2}
.content h2{font-size:1.65rem;color:var(--brand-2);margin:22px 0 10px 0}
.content h3{font-size:1.25rem;color:var(--ink);margin:18px 0 8px 0}
.content p{font-size:1.02rem;color:var(--ink-2)}
.content strong{color:var(--ink)}
.content h1 strong,.content h2 strong,.content h3 strong{color:var(--brand);font-weight:800}
.content a:not(.cta-button){color:var(--brand-2);text-decoration:underline}
.content h1 .anchor,.content h2 .anchor,.content h3 .anchor{opacity:0;margin-left:.5ch;font-size:.8em;color:#a1a6aa;text-decoration:none}
.content h1:hover .anchor,.content h2:hover .anchor,.content h3:hover .anchor{opacity:1}
.content ul,.content ol{padding-left:1.3rem;margin:10px 0 16px}
.content li{margin:6px 0}
.content blockquote{margin:18px 0;padding:12px 16px;border-left:4px solid var(--brand);background:#faf5f5;border-radius:10px;color:var(--ink-2)}
.content hr{border:none;height:1px;background:#e3e7ea;margin:24px 0}

/* Media inside content from DOCX */
.content img,.content video,.content iframe{display:block;max-width:60%;height:auto;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.12);margin:16px auto}
.screenshot{max-width:28%}
.content .docx-image{max-width:50%;height:auto;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.1);margin:12px auto;display:block}
.content table{width:100%;border-collapse:separate;border-spacing:0;margin:14px 0;border:1px solid #e1e6ea;border-radius:12px;overflow:hidden}
.content table th,.content table td{padding:10px 12px;border-bottom:1px solid #e9eef1}
.content table th{background:#f5f7f9;text-align:left}
.content table tr:last-child td{border-bottom:none}
.content .table-wrapper{overflow:auto}

/* CTA inside content */
.cta-wrap{display:flex;justify-content:center;margin:18px 0 22px}
.cta-button{display:inline-block;background:var(--brand-2);color:#fff;text-decoration:none;font-weight:800;padding:14px 22px;border-radius:12px;box-shadow:0 10px 22px rgba(181,75,75,.35);font-size:1.1rem;letter-spacing:.3px;min-width:260px;text-align:center}
.content .cta-button{color:#fff !important;text-decoration:none !important}
.content .cta-button:link,.content .cta-button:visited{color:#fff !important;text-decoration:none !important}
.cta-button:hover{background:var(--brand)}

/* Includes page enhancements */
.includes-page{--hi-bg:#fff;--hi-border:#e6ebef;--hi-pill:#f1f4f6}
.includes-page .lead{border-left-color:#ffd3d3;background:#fff7f7}
.includes-page h1{letter-spacing:.3px}
.includes-page h2{color:var(--brand);position:relative;padding-left:10px;margin:28px 0 12px}
.includes-page h2:before{content:"";position:absolute;left:0;top:.38em;width:4px;height:1.1em;background:var(--brand);border-radius:4px}
.includes-page h2:after{content:"";display:block;height:1px;background:linear-gradient(90deg,rgba(181,75,75,.35),rgba(0,0,0,0));margin-top:8px}
.includes-page h3{color:#1f2328;margin:22px 0 10px;font-weight:800;letter-spacing:.2px}
.includes-page h3:after{content:"";display:block;width:40px;height:3px;background:#e9ecef;border-radius:2px;margin-top:6px}
.includes-page ul{list-style:none;padding-left:0}
.includes-page ul>li{margin:10px 0;background:#fff;border:1px solid #e9edf1;border-radius:10px;padding:10px 12px;box-shadow:0 2px 8px rgba(0,0,0,.03)}
.includes-page ul>li:before{content:none}
.includes-page ul ul{margin:8px 0 6px 0;border-left:3px solid #eef2f5;padding-left:12px}
.includes-page p{margin:12px 0 14px;line-height:1.85}
.includes-page .lead{margin-top:10px;margin-bottom:18px}
.includes-page details.accordion{border:1px solid #e1e6ea;border-radius:12px;padding:0 12px 10px;margin:12px 0;background:#fff;box-shadow:0 4px 12px rgba(0,0,0,.04)}
.includes-page details.accordion summary{cursor:pointer;padding:12px 0;font-weight:800;color:var(--brand-2);list-style:none;display:flex;align-items:center;gap:8px}
.includes-page details.accordion summary::before{content:"+";display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:#f1f4f6;color:#333;font-weight:900}
.includes-page details.accordion[open] summary::before{content:"–"}
.includes-page details.accordion[open] summary{color:var(--brand)}
.includes-page details.accordion summary::marker,.includes-page details.accordion summary::-webkit-details-marker{display:none}
.includes-page .accent{background:linear-gradient(180deg,#fbfbfc,#f7f9fb);border:1px solid #e1e6ea;border-radius:12px;padding:12px 14px;margin:14px 0}
.includes-page .callout{border-left:4px solid var(--brand);background:#fff7f7;border-radius:10px;padding:10px 12px}
@media (max-width:680px){
  .includes-page ul>li{padding:10px 12px}
  .content h1{font-size:1.8rem}
  .content h2{font-size:1.35rem}
}

/* Footer */
.site-footer{padding:22px;text-align:center;color:#666}

/* Small screens */
@media (max-width:680px){
  .hero-img{height:260px}
  .hero-text h1{font-size:1.5rem}
  .content{padding:18px}
  .content h1{font-size:1.8rem}
  .content h2{font-size:1.35rem}
}

/* Back to top */
.back-to-top{position:fixed;right:18px;bottom:18px;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:var(--brand);color:#fff;border:none;box-shadow:0 10px 24px rgba(0,0,0,.2);cursor:pointer;opacity:.92}
.back-to-top:hover{opacity:1}
`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "styles.css"), styles, "utf8");

  console.log("Site built into:", PUBLIC_DIR);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});



