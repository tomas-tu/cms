import type { LocaleCode, ProductPage, ProductPageTranslation } from '../cms-codegen/types';
import { DEFAULT_LABELS } from '../cms-codegen/types';

function escHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function imgSrc(
  filename: string | undefined,
  categoryPath: string,
  slug: string,
  assetSlug?: string,
): string | undefined {
  if (!filename) return undefined;
  const folder = assetSlug || slug;
  // Served by preview server from docs/
  return `/docs-assets/${categoryPath}/${folder}/img/${filename}`;
}

export function renderPreviewHtml(opts: {
  page: ProductPage;
  translation: ProductPageTranslation;
  itemId: string;
  wikiBaseUrl: string;
}): string {
  const { page, translation, itemId, wikiBaseUrl } = opts;
  const locale = translation.locale;
  const labels = { ...DEFAULT_LABELS[locale], ...translation.labels };
  const title = translation.title;
  const assetSlug = page.asset_slug;
  const cat = page.category_path;
  const slug = page.slug;

  const hero = imgSrc(translation.hero_image, cat, slug, assetSlug);
  const packageImg = imgSrc(translation.package_image, cat, slug, assetSlug);
  const dimImg = imgSrc(translation.dimension_image, cat, slug, assetSlug);

  const wikiUrl = `${wikiBaseUrl.replace(/\/$/, '')}/${locale === 'en' ? 'en' : 'zh'}/docs/${cat}/${slug}/`;

  const specsRows = (translation.specs || [])
    .map(
      (r) =>
        `<tr><th>${escHtml(r.label)}</th><td>${escHtml(r.value)}</td></tr>`,
    )
    .join('');

  const features = (translation.features || [])
    .map((f) => `<li>${escHtml(f)}</li>`)
    .join('');

  const steps = (translation.install_steps || [])
    .map((step) => {
      const src = imgSrc(step.image, cat, slug, assetSlug);
      const tip = step.tip
        ? `<div class="tip"><strong>Tip</strong><p>${escHtml(step.tip)}</p></div>`
        : '';
      const img = src
        ? `<img src="${escHtml(src)}" alt="" style="max-width:60%" />`
        : '';
      return `<section class="step">
        <h3>${escHtml(step.title)}</h3>
        <p>${escHtml(step.body)}</p>
        ${tip}
        ${img}
      </section>`;
    })
    .join('\n');

  const localeLinks = (['zh-Hans', 'en'] as LocaleCode[])
    .map((l) => {
      const active = l === locale ? ' class="active"' : '';
      return `<a${active} href="/preview/${itemId}?locale=${l}">${l === 'en' ? 'English' : '简体中文'}</a>`;
    })
    .join(' · ');

  return `<!DOCTYPE html>
<html lang="${locale === 'en' ? 'en' : 'zh-Hans'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Preview — ${escHtml(title)}</title>
  <style>
    :root { color-scheme: light dark; --fg:#1a1a1a; --muted:#666; --bd:#e5e5e5; --accent:#6644ff; --bg:#fff; --tip:#fff8e6; }
    @media (prefers-color-scheme: dark) {
      :root { --fg:#eee; --muted:#aaa; --bd:#333; --bg:#121212; --tip:#3a3010; }
    }
    body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background:var(--bg); color:var(--fg); line-height:1.55; }
    .bar { position:sticky; top:0; z-index:10; display:flex; gap:12px; flex-wrap:wrap; align-items:center; justify-content:space-between;
      padding:10px 16px; border-bottom:1px solid var(--bd); background:var(--bg); }
    .bar a { color:var(--accent); text-decoration:none; }
    .bar a.active { font-weight:700; }
    .badge { font-size:12px; padding:2px 8px; border-radius:999px; border:1px solid var(--bd); color:var(--muted); }
    main { max-width:880px; margin:0 auto; padding:24px 16px 64px; }
    h1 { margin-top:0; }
    h2 { margin-top:2rem; border-bottom:1px solid var(--bd); padding-bottom:.35rem; }
    .hero { display:flex; gap:20px; align-items:flex-start; flex-wrap:wrap; }
    .hero img { max-width:220px; border-radius:8px; }
    .hero .meta { flex:1; min-width:220px; }
    table { width:100%; border-collapse:collapse; }
    th, td { border:1px solid var(--bd); padding:8px 10px; text-align:left; }
    .tip { background:var(--tip); border-left:3px solid #e6a700; padding:8px 12px; margin:12px 0; }
    .warn { background:#ffe8e8; border-left:3px solid #d33; padding:8px 12px; margin:12px 0; }
    @media (prefers-color-scheme: dark) { .warn { background:#3a1515; } }
    img { height:auto; border-radius:6px; }
    ul { padding-left:1.2rem; }
    .muted { color:var(--muted); font-size:13px; }
  </style>
</head>
<body>
  <div class="bar">
    <div>
      <span class="badge">CMS Preview</span>
      <span class="muted">${escHtml(cat)}/${escHtml(slug)} · ${escHtml(page.status)}</span>
    </div>
    <div>${localeLinks}</div>
    <div>
      <a href="${escHtml(wikiUrl)}" target="_blank" rel="noopener">打开 Wiki 站（需先 cms:pull）</a>
    </div>
  </div>
  <main>
    <div class="hero">
      ${hero ? `<img src="${escHtml(hero)}" alt="" />` : ''}
      <div class="meta">
        <h1>${escHtml(title)}</h1>
        <p class="muted">${escHtml(translation.description || '')}</p>
        ${
          translation.download_url
            ? `<p>${escHtml(labels.downloadPrefix)}：<a href="${escHtml(translation.download_url)}" target="_blank" rel="noopener">${escHtml(translation.download_label || translation.download_url)}</a></p>`
            : ''
        }
      </div>
    </div>

    <h2>${escHtml(labels.introduction)}</h2>
    <p>${escHtml(translation.introduction)}</p>

    <h2>${escHtml(labels.specs)}</h2>
    <table>
      <thead><tr><th>${escHtml(title)}</th><th>${escHtml(labels.specsColumnValue)}</th></tr></thead>
      <tbody>${specsRows}</tbody>
    </table>

    ${features ? `<h2>${escHtml(labels.features)}</h2><ul>${features}</ul>` : ''}

    ${
      packageImg || translation.package_warning
        ? `<h2>${escHtml(labels.package)}</h2>
           ${packageImg ? `<img src="${escHtml(packageImg)}" alt="" style="max-width:60%" />` : ''}
           ${translation.package_warning ? `<div class="warn"><strong>${escHtml(labels.warning)}</strong><p>${escHtml(translation.package_warning)}</p></div>` : ''}`
        : ''
    }

    ${
      dimImg
        ? `<h2>${escHtml(labels.dimensions)}</h2><img src="${escHtml(dimImg)}" alt="" style="max-width:60%" />`
        : ''
    }

    ${steps ? `<h2>${escHtml(labels.install)}</h2>${steps}` : ''}
  </main>
</body>
</html>`;
}
