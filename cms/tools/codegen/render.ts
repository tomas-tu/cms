import type {
  LocaleCode,
  ProductPage,
  ProductPageTranslation,
  SectionLabels,
} from './types';
import { DEFAULT_LABELS } from './types';

function esc(text: string): string {
  return text.replace(/\r\n/g, '\n').trim();
}

function imageRequire(
  filename: string,
  locale: LocaleCode,
  categoryPath: string,
  slug: string,
): string {
  if (locale === 'en') {
    const sitePath = `@site/docs/${categoryPath}/${slug}/img/${filename}`;
    return `require('${sitePath}').default`;
  }
  return `require('./img/${filename}').default`;
}

function renderImage(
  filename: string | undefined,
  locale: LocaleCode,
  categoryPath: string,
  slug: string,
  width = '60%',
  className?: string,
): string {
  if (!filename) {
    return '';
  }
  const cls = className ? `\n    class="${className}"` : '';
  return `<ImageView
    src={${imageRequire(filename, locale, categoryPath, slug)}}
    alt=""
    width="${width}"${cls}
/>`;
}

function mergeLabels(
  locale: LocaleCode,
  overrides?: Partial<SectionLabels>,
): SectionLabels {
  return { ...DEFAULT_LABELS[locale], ...overrides };
}

/**
 * Render a product page MDX document from structured CMS fields.
 * Layout mirrors panda-sense-pro style (ImageView, specs table, warning admonition).
 */
export function renderProductPageMdx(
  page: ProductPage,
  translation: ProductPageTranslation,
): string {
  const locale = translation.locale;
  const labels = mergeLabels(locale, translation.labels);
  const { slug, category_path: categoryPath, sidebar_position } = page;
  const title = esc(translation.title);
  const description = esc(translation.description);

  if (translation.editor_html) {
    // Shared content-hashed assets live under /zh/assets on the Wiki site.
    const html = translation.editor_html.replace(
      /\/en\/assets\//g,
      '/zh/assets/',
    );
    return `---\nsidebar_position: ${sidebar_position}\ndescription: ${JSON.stringify(translation.description)}\ncms_generated: true\n---\n\nimport CmsHtml from '@site/src/components/CmsHtml';\n\n<CmsHtml html={${JSON.stringify(html)}} />\n`;
  }

  const hero = renderImage(
    translation.hero_image,
    locale,
    categoryPath,
    slug,
    '35%',
    'right-image',
  );

  let downloadLine = '';
  if (translation.download_label && translation.download_url) {
    downloadLine = `${labels.downloadPrefix}：[${esc(translation.download_label)}](${translation.download_url})`;
  }

  const specsHeader = `| ${title} | ${labels.specsColumnValue} |\n| --- | --- |`;
  const specsRows = (translation.specs ?? [])
    .map((row) => `| ${esc(row.label)} | ${esc(row.value)} |`)
    .join('\n');

  const features = (translation.features ?? [])
    .map((f) => `- ${esc(f)}`)
    .join('\n\n');

  const packageImg = renderImage(
    translation.package_image,
    locale,
    categoryPath,
    slug,
    '60%',
  );
  let packageWarning = '';
  if (translation.package_warning) {
    packageWarning = `\n\n:::warning[${labels.warning}]\n\n${esc(translation.package_warning)}\n\n:::`;
  }

  const dimensionImg = renderImage(
    translation.dimension_image,
    locale,
    categoryPath,
    slug,
    '60%',
  );

  const installBlocks = (translation.install_steps ?? [])
    .map((step) => {
      const img = renderImage(step.image, locale, categoryPath, slug, '60%');
      const tip = step.tip ? `\n\n:::tip\n\n${esc(step.tip)}\n\n:::` : '';
      return `### ${esc(step.title)}\n\n${esc(step.body)}${tip}\n\n${img}`.trim();
    })
    .join('\n\n');

  const parts: string[] = [
    `---`,
    `sidebar_position: ${sidebar_position}`,
    `description: ${JSON.stringify(description)}`,
    `cms_generated: true`,
    `---`,
    ``,
    `# ${title}`,
    ``,
    `{/* import lib start */}`,
    ``,
    `import Tabs from "@theme/Tabs";`,
    `import TabItem from "@theme/TabItem";`,
    ``,
    `{/* import lib end */}`,
    ``,
    `{/* cms-codegen: do not edit by hand — regenerate with yarn cms:pull */}`,
    ``,
    `<div class="div-table">`,
    ``,
    `{/* main image */}`,
    ``,
    hero,
  ];

  if (downloadLine) {
    parts.push(``, downloadLine);
  }

  parts.push(
    ``,
    `## ${labels.introduction}`,
    ``,
    esc(translation.introduction),
    ``,
    `## ${labels.specs}`,
    ``,
    specsHeader,
    specsRows,
    ``,
    `</div>`,
  );

  if (features) {
    parts.push(``, `## ${labels.features}`, ``, features);
  }

  if (packageImg || packageWarning) {
    parts.push(``, `## ${labels.package}`, ``);
    if (packageImg) {
      parts.push(packageImg);
    }
    if (packageWarning) {
      parts.push(packageWarning);
    }
  }

  if (dimensionImg) {
    parts.push(``, `## ${labels.dimensions}`, ``, dimensionImg);
  }

  if (installBlocks) {
    parts.push(``, `## ${labels.install}`, ``, installBlocks);
  }

  parts.push(``);
  return parts.filter((line) => line !== undefined).join('\n');
}
