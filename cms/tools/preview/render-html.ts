import type {
  LocaleCode,
  ProductPage,
  ProductPageTranslation,
} from '../codegen/types';
import { DEFAULT_LABELS } from '../codegen/types';

function escHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
}

function replaceActiveSidebarBranch(
  shell: string,
  menuLabel: string,
  pageTitle: string,
  pageUrl: string,
): string {
  const sidebarStart = shell.indexOf('theme-doc-sidebar-menu');
  const active = shell.indexOf(
    'menu__link--sublist menu__link--active',
    Math.max(0, sidebarStart),
  );
  if (active < 0) return shell;
  const start = shell.lastIndexOf(
    '<li class="theme-doc-sidebar-item-category theme-doc-sidebar-item-category-level-1',
    active,
  );
  if (start < 0) return shell;
  const nextSibling = shell.indexOf(
    '<li class="theme-doc-sidebar-item-category theme-doc-sidebar-item-category-level-1',
    active + 1,
  );
  const sidebarEnd = shell.indexOf('</ul></nav>', active);
  const end = nextSibling > start ? nextSibling : sidebarEnd;
  if (end > start) {
    const replacement = `<li class="theme-doc-sidebar-item-category theme-doc-sidebar-item-category-level-1 menu__list-item"><div class=menu__list-item-collapsible><a class="categoryLink_byQd menu__link menu__link--sublist menu__link--active" href="${escHtml(pageUrl)}"><span title="${escHtml(menuLabel)}" class=categoryLinkLabel_W154>${escHtml(menuLabel)}</span></a><button aria-label="折叠侧边栏分类 '${escHtml(menuLabel)}'" aria-expanded=true type=button class="clean-btn menu__caret"></button></div><ul class=menu__list><li class="theme-doc-sidebar-item-link theme-doc-sidebar-item-link-level-2 menu__list-item"><a class="menu__link menu__link--active" aria-current=page tabindex=0 href="${escHtml(pageUrl)}"><span title="${escHtml(pageTitle)}" class=linkLabel_WmDU>${escHtml(pageTitle)}</span></a></ul>`;
    return `${shell.slice(0, start)}${replacement}${shell.slice(end)}`;
  }
  const tags = /<li\b[^>]*>|<\/li\s*>/gi;
  tags.lastIndex = start;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tags.exec(shell))) {
    if (/^<li\b/i.test(match[0])) depth += 1;
    else depth -= 1;
    if (depth !== 0) continue;
    const replacement = `<li class="theme-doc-sidebar-item-category theme-doc-sidebar-item-category-level-1 menu__list-item"><div class=menu__list-item-collapsible><a class="categoryLink_byQd menu__link menu__link--sublist menu__link--active" href="${escHtml(pageUrl)}"><span title="${escHtml(menuLabel)}" class=categoryLinkLabel_W154>${escHtml(menuLabel)}</span></a><button aria-label="折叠侧边栏分类 '${escHtml(menuLabel)}'" aria-expanded=true type=button class="clean-btn menu__caret"></button></div><ul class=menu__list><li class="theme-doc-sidebar-item-link theme-doc-sidebar-item-link-level-2 menu__list-item"><a class="menu__link menu__link--active" aria-current=page tabindex=0 href="${escHtml(pageUrl)}"><span title="${escHtml(pageTitle)}" class=linkLabel_WmDU>${escHtml(pageTitle)}</span></a></li></ul></li>`;
    return `${shell.slice(0, start)}${replacement}${shell.slice(tags.lastIndex)}`;
  }
  return shell;
}

function addHeadingAnchors(content: string): { content: string; toc: string } {
  const seen = new Map<string, number>();
  const headings: Array<{ level: number; id: string; text: string }> = [];
  const anchored = content.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (_all, levelRaw, attrsRaw, body) => {
      const level = Number(levelRaw);
      const text = plainText(body);
      let base =
        text
          .toLocaleLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^\p{L}\p{N}_-]/gu, '') || 'section';
      const count = seen.get(base) || 0;
      seen.set(base, count + 1);
      const id = count ? `${base}-${count}` : base;
      headings.push({ level, id, text });
      const attrs = String(attrsRaw).replace(
        /\s+id=(?:"[^"]*"|'[^']*'|[^\s>]+)/i,
        '',
      );
      return `<h${level}${attrs} id="${escHtml(id)}">${body}<a class="hash-link" href="#${encodeURIComponent(id)}" title="${escHtml(text)} 的直接链接">​</a></h${level}>`;
    },
  );
  let toc = '<ul class="table-of-contents table-of-contents__left-border">';
  let inNested = false;
  for (const heading of headings) {
    if (heading.level === 3 && !inNested) {
      toc += '<ul>';
      inNested = true;
    }
    if (heading.level === 2 && inNested) {
      toc += '</ul>';
      inNested = false;
    }
    toc += `<li><a href="#${encodeURIComponent(heading.id)}" class="table-of-contents__link toc-highlight">${escHtml(heading.text)}</a>`;
  }
  if (inNested) toc += '</ul>';
  toc += '</ul>';
  return { content: anchored, toc };
}

function imgSrc(
  filename: string | undefined,
  categoryPath: string,
  slug: string,
  assetSlug?: string,
): string | undefined {
  if (!filename) return undefined;
  const folder = assetSlug || slug;
  // Served by preview server from wiki/docs/
  return `/docs-assets/${categoryPath}/${folder}/img/${filename}`;
}

function renderPreviewComments(
  pageKey: string,
  pageTitle: string,
  locale: LocaleCode,
): string {
  const artalkLocale = locale === 'en' ? 'en-US' : 'zh-CN';
  return `<div class="col col--9 cms-preview-comments">
    <div id="artalk-container"></div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/artalk@2.9.1/dist/Artalk.js"></script>
  <script>
    (function () {
      function initComments() {
        if (!window.Artalk) {
          document.getElementById('artalk-container').innerHTML = '<div class="cms-preview-comments__error">评论模块加载失败，请检查网络后刷新页面。</div>';
          return;
        }
        var artalk = window.Artalk.init({
          el: '#artalk-container',
          pageKey: ${JSON.stringify(pageKey)},
          pageTitle: ${JSON.stringify(pageTitle)},
          server: 'https://artcdn.bttwiki.com',
          site: 'bttwiki',
          darkMode: document.documentElement.getAttribute('data-theme') === 'dark',
          useBackendConf: false,
          locale: ${JSON.stringify(artalkLocale)},
          imgUpload: false,
          emoticons: false
        });
        var container = document.getElementById('artalk-container');
        function syncEditorLabels() {
          if (!container) return;
          var fields = container.querySelectorAll('.atk-main-editor > .atk-header input');
          var labels = ${JSON.stringify(
            locale === 'en'
              ? ['Nickname', 'Email', 'Website']
              : ['昵称', '邮箱', '网址'],
          )};
          fields.forEach(function (field, index) {
            if (labels[index]) field.setAttribute('placeholder', labels[index]);
            field.style.setProperty('color', '#2a2e2e', 'important');
            field.style.setProperty('-webkit-text-fill-color', '#2a2e2e', 'important');
          });
          var textarea = container.querySelector('.atk-main-editor .atk-textarea');
          if (textarea) {
            textarea.setAttribute('placeholder', ${JSON.stringify(locale === 'en' ? 'Type something...' : '键入内容...')});
            textarea.style.setProperty('color', '#2a2e2e', 'important');
            textarea.style.setProperty('-webkit-text-fill-color', '#2a2e2e', 'important');
          }
          var sendButton = container.querySelector('.atk-main-editor .atk-send-btn');
          if (sendButton) {
            var sendLabel = ${JSON.stringify(locale === 'en' ? 'Send' : '发送')};
            if (sendButton.textContent !== sendLabel) sendButton.textContent = sendLabel;
            sendButton.style.setProperty('color', '#fff', 'important');
            sendButton.style.setProperty('-webkit-text-fill-color', '#fff', 'important');
          }
        }
        syncEditorLabels();
        var labelObserver = new MutationObserver(syncEditorLabels);
        labelObserver.observe(container, { childList: true, subtree: true });
        window.setTimeout(syncEditorLabels, 250);
        window.setTimeout(syncEditorLabels, 1000);
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initComments, { once: true });
      } else {
        initComments();
      }
    })();
  </script>`;
}

export async function renderPreviewHtml(opts: {
  page: ProductPage;
  translation: ProductPageTranslation;
  itemId: string;
  wikiBaseUrl: string;
  shellWikiUrl?: string;
  shellMenuLabel?: string;
}): Promise<string> {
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

  const shellFallbackBase = (
    process.env.WIKI_SHELL_FALLBACK || 'https://neo.bttwiki.com'
  ).replace(/\/$/, '');

  // Wiki content-hashed assets are published under the default locale (/zh/assets).
  // English CMS HTML often stores /en/assets/... which 404s for shared images.
  const editorContent = translation.editor_html
    ? translation.editor_html
        .replace(/\/en\/assets\//g, '/zh/assets/')
        .replace(
          /src=(["'])\/zh\/assets\//g,
          `src=$1${shellFallbackBase}/zh/assets/`,
        )
        .replace(
          /src=(["'])https?:\/\/localhost(?::\d+)?\/(?:zh|en)\/assets\//g,
          `src=$1${shellFallbackBase}/zh/assets/`,
        )
        .replace(
          /src=(["'])https?:\/\/neo\.bttwiki\.com\/en\/assets\//g,
          `src=$1${shellFallbackBase}/zh/assets/`,
        )
    : '';

  const structuredContent = `<header><h1>${escHtml(title)}</h1></header>
    <div class="hero">
      ${hero ? `<img src="${escHtml(hero)}" alt="" />` : ''}
      <div class="meta">
        <p class="muted">${escHtml(translation.description || '')}</p>
        ${translation.download_url ? `<p>${escHtml(labels.downloadPrefix)}：<a href="${escHtml(translation.download_url)}" target="_blank" rel="noopener">${escHtml(translation.download_label || translation.download_url)}</a></p>` : ''}
      </div>
    </div>
    <h2>${escHtml(labels.introduction)}</h2><p>${escHtml(translation.introduction)}</p>
    <h2>${escHtml(labels.specs)}</h2><table><thead><tr><th>${escHtml(title)}</th><th>${escHtml(labels.specsColumnValue)}</th></tr></thead><tbody>${specsRows}</tbody></table>
    ${features ? `<h2>${escHtml(labels.features)}</h2><ul>${features}</ul>` : ''}
    ${packageImg || translation.package_warning ? `<h2>${escHtml(labels.package)}</h2>${packageImg ? `<img src="${escHtml(packageImg)}" alt="" style="max-width:60%" />` : ''}${translation.package_warning ? `<div class="warn"><strong>${escHtml(labels.warning)}</strong><p>${escHtml(translation.package_warning)}</p></div>` : ''}` : ''}
    ${dimImg ? `<h2>${escHtml(labels.dimensions)}</h2><img src="${escHtml(dimImg)}" alt="" style="max-width:60%" />` : ''}
    ${steps ? `<h2>${escHtml(labels.install)}</h2>${steps}` : ''}`;
  const previewContent = editorContent || structuredContent;
  const anchoredPreview = addHeadingAnchors(previewContent);
  const previewPageKey = `/${locale === 'en' ? 'en' : 'zh'}/docs/${cat}/${slug}/`;
  const localePrefix = locale === 'en' ? 'en' : 'zh';

  // Prefer a real SSR document shell (navbar/sidebar/CSS).
  // `yarn wiki:start` often returns only a client SPA stub (~2KB) without
  // theme-doc-markdown — then fall back to a nearby page or production SSR.
  if (previewContent) {
    const shellCandidates = [
      wikiUrl,
      opts.shellWikiUrl,
      `${shellFallbackBase}/${localePrefix}/docs/${cat}/${slug}/`,
      opts.shellWikiUrl
        ? opts.shellWikiUrl.replace(
            wikiBaseUrl.replace(/\/$/, ''),
            shellFallbackBase,
          )
        : undefined,
    ].filter(
      (url, index, all): url is string =>
        Boolean(url) && all.indexOf(url) === index,
    );

    try {
      for (const candidateUrl of shellCandidates) {
        const shellResponse = await fetch(candidateUrl, {
          headers: { Accept: 'text/html' },
        });
        if (!shellResponse.ok) continue;
        let shell = await shellResponse.text();
        if (!/<div class=["']theme-doc-markdown markdown["']>/.test(shell)) {
          console.warn(
            `[cms-preview] shell has no SSR body, skip: ${candidateUrl} (${shell.length} bytes)`,
          );
          continue;
        }

        const shellOrigin = new URL(candidateUrl).origin;
        if (opts.shellMenuLabel) {
          shell = replaceActiveSidebarBranch(
            shell,
            opts.shellMenuLabel,
            title,
            wikiUrl,
          );
        }
        // Docusaurus normally adds this attribute during client hydration.
        // Preview intentionally removes hydration scripts, so set it explicitly
        // to activate the same light-theme variables/background as the Wiki.
        shell = shell.replace(
          /<html([^>]*)\sdata-theme=(?:"[^"]*"|'[^']*'|[^\s>]+)([^>]*)>/i,
          '<html$1$2>',
        );
        shell = shell.replace(/<html([^>]*)>/i, '<html$1 data-theme="light">');
        const breadcrumbMatch = shell.match(
          /breadcrumbs__item breadcrumbs__item--active[^>]*><span class=breadcrumbs__link>([^<]+)<\/span>/,
        );
        const shellTitle = breadcrumbMatch?.[1] || '';
        shell = shell.replace(
          /<title([^>]*)>[\s\S]*?<\/title>/i,
          `<title$1>${escHtml(title)} | Bigtreetech WiKi NEO</title>`,
        );
        if (shellTitle && shellTitle !== title) {
          const escapedShellTitle = shellTitle.replace(
            /[.*+?^${}()|[\]\\]/g,
            '\\$&',
          );
          shell = shell.replace(
            new RegExp(`>${escapedShellTitle}<`, 'g'),
            `>${escHtml(title)}<`,
          );
          shell = shell.replace(
            new RegExp(
              `title=(?:"${escapedShellTitle}"|'${escapedShellTitle}'|${escapedShellTitle})(?=[\\s>])`,
              'g',
            ),
            `title="${escHtml(title)}"`,
          );
        }
        // Recompute after sidebar/title edits — those change string length and
        // would otherwise inject CMS HTML into the wrong node (e.g. mobile TOC).
        const markdownStart = shell.search(
          /<div class=["']theme-doc-markdown markdown["']>/,
        );
        if (markdownStart < 0) continue;
        const paginationStart = shell.indexOf(
          '<nav class="docusaurus-mt-lg pagination-nav"',
          markdownStart,
        );
        const articleEnd =
          paginationStart > markdownStart
            ? shell.lastIndexOf('</article>', paginationStart)
            : shell.lastIndexOf('</article>');
        if (articleEnd <= markdownStart) continue;

        const openingEnd = shell.indexOf('>', markdownStart) + 1;
        shell = `${shell.slice(0, openingEnd)}${anchoredPreview.content}</div>${shell.slice(articleEnd)}`;
        shell = shell.replace(
          /<div class="tableOfContents_[^"]* thin-scrollbar theme-doc-toc-desktop">[\s\S]*?<\/div>/,
          `<div class="tableOfContents_bqdL thin-scrollbar theme-doc-toc-desktop">${anchoredPreview.toc}</div>`,
        );
        // Rewrite root-relative CSS/assets to the origin that actually served the shell.
        shell = shell.replace(
          /\b(href|src)=(["']?)\/(?!\/)/g,
          (_match, attr, quote) => `${attr}=${quote}${shellOrigin}/`,
        );
        // The borrowed Wiki shell belongs to an existing docs page. Rewrite
        // its locale dropdown so switching languages keeps the same CMS page.
        shell = shell.replace(/<a\b[^>]*>/gi, (tag) => {
          if (!/\bdropdown__link\b/i.test(tag)) return tag;
          const localeMatch = tag.match(
            /\blang=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i,
          );
          const linkLocale =
            localeMatch?.[1] || localeMatch?.[2] || localeMatch?.[3];
          if (linkLocale !== 'zh-Hans' && linkLocale !== 'en') return tag;
          const previewHref = `/preview/${encodeURIComponent(itemId)}?locale=${encodeURIComponent(linkLocale)}`;
          return tag.replace(
            /\bhref=(?:"[^"]*"|'[^']*'|[^\s>]+)/i,
            `href="${previewHref}"`,
          );
        });
        // Static preview needs CSS only; removing scripts avoids hydration replacing CMS HTML.
        shell = shell.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
        shell = shell.replace(
          '</head>',
          '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/artalk@2.9.1/dist/Artalk.css" /></head>',
        );
        const commentBlock = renderPreviewComments(
          previewPageKey,
          title,
          locale,
        );
        const emptyCommentColumn = /<div class="col col--9"><\/div>/;
        if (emptyCommentColumn.test(shell)) {
          shell = shell.replace(emptyCommentColumn, commentBlock);
        } else {
          shell = shell.replace('</main>', `${commentBlock}</main>`);
        }
        shell = shell.replace(
          '</head>',
          `<style>
            .theme-doc-markdown img{max-width:100%;height:auto}
            .theme-doc-markdown table{display:table;width:100%}
            .theme-doc-markdown .div-table{width:100%;display:table}
            .theme-doc-markdown .right-image{float:right;margin-left:20px;margin-right:20px}
            .theme-doc-markdown .left-image{float:left;margin-left:20px;margin-right:20px}
            .theme-doc-markdown .wiki-product-image{float:right;width:35%;margin:0 0 18px 22px}
            .theme-doc-markdown .wiki-intro:after{content:"";display:block;clear:both}
            .theme-doc-markdown h2,.theme-doc-markdown h3{scroll-margin-top:80px}
            .cms-preview-comments{margin-top:1rem}
            .cms-preview-comments__error{padding:24px;border:1px solid var(--ifm-color-emphasis-300);border-radius:8px;text-align:center;color:var(--ifm-color-emphasis-700)}
            .cms-preview-comments .artalk{--at-color-font:#2a2e2e;--at-color-deep:#2a2e2e;--at-color-sub:#757575;--at-color-grey:#747474;--at-color-meta:#697182;--at-color-border:#eceff2;--at-color-bg:#fff;color:#2a2e2e}
            .cms-preview-comments .artalk input,.cms-preview-comments .artalk textarea{color:#2a2e2e!important;-webkit-text-fill-color:#2a2e2e!important;opacity:1!important}
            .cms-preview-comments .artalk input::placeholder,.cms-preview-comments .artalk textarea::placeholder{color:#697182!important;-webkit-text-fill-color:#697182!important;opacity:1!important}
            .cms-preview-comments .artalk .atk-send-btn{color:#fff!important;-webkit-text-fill-color:#fff!important;font-size:14px!important;opacity:1!important}
            html{scroll-behavior:smooth}
          </style></head>`,
        );
        console.log(`[cms-preview] reused Wiki shell from ${candidateUrl}`);
        return shell;
      }
    } catch (error) {
      console.warn(
        `[cms-preview] could not reuse Wiki shell ${wikiUrl} (fallback: ${opts.shellWikiUrl || 'none'}):`,
        error,
      );
    }
  }

  return `<!DOCTYPE html>
<html lang="${locale === 'en' ? 'en' : 'zh-Hans'}" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Preview — ${escHtml(title)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/artalk@2.9.1/dist/Artalk.css" />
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
    /* Rich-text editor HTML (when Wiki SSR shell is unavailable) */
    .cms-html .div-table { width:100%; display:table; }
    .cms-html .right-image, .cms-html .wiki-product-image { float:right; width:35%; margin:0 0 18px 22px; }
    .cms-html .left-image { float:left; width:35%; margin:0 22px 18px 0; }
    .cms-html .wiki-intro:after { content:""; display:block; clear:both; }
    .cms-html img { max-width:100%; display:block; margin:12px auto; }
    .cms-html table { display:table; width:100%; border-collapse:collapse; margin:12px 0; }
    .cms-html th, .cms-html td { border:1px solid var(--bd); padding:8px 10px; }
    .cms-html th { background:rgba(127,127,127,.08); text-align:left; }
    .cms-html h2 { clear:both; }
    .cms-preview-comments .artalk { --at-color-font:#2a2e2e; --at-color-deep:#2a2e2e; --at-color-sub:#757575; --at-color-grey:#747474; --at-color-meta:#697182; --at-color-border:#eceff2; --at-color-bg:#fff; color:#2a2e2e; }
    .cms-preview-comments .artalk input, .cms-preview-comments .artalk textarea { color:#2a2e2e!important; -webkit-text-fill-color:#2a2e2e!important; opacity:1!important; }
    .cms-preview-comments .artalk input::placeholder, .cms-preview-comments .artalk textarea::placeholder { color:#697182!important; -webkit-text-fill-color:#697182!important; opacity:1!important; }
    .cms-preview-comments .artalk .atk-send-btn { color:#fff!important; -webkit-text-fill-color:#fff!important; font-size:14px!important; opacity:1!important; }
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
      <a href="${escHtml(wikiUrl)}" target="_blank" rel="noopener">打开本仓 Wiki 预览页（需先 cms:pull --apply）</a>
    </div>
  </div>
  <main class="${editorContent ? 'cms-html' : ''}">
    ${
      editorContent ||
      `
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

    ${steps ? `<h2>${escHtml(labels.install)}</h2>${steps}` : ''}`
    }
  </main>
  <main>${renderPreviewComments(previewPageKey, title, locale)}</main>
</body>
</html>`;
}
