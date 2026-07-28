import fs from 'fs';
import path from 'path';
import type {
  LocaleCode,
  ProductPage,
  ProductPageStatus,
  ProductPageTranslation,
} from './types';

import { ROOT, WIKI_DOCS, WIKI_I18N_EN_DOCS } from '../paths';

export function statusAllowedForEnv(
  status: ProductPageStatus,
  env: 'staging' | 'prod',
): boolean {
  if (env === 'prod') {
    return status === 'published';
  }
  return status === 'draft' || status === 'ready' || status === 'published';
}

export function loadFixturePages(fixturesDir: string): ProductPage[] {
  if (!fs.existsSync(fixturesDir)) {
    return [];
  }
  const files = fs.readdirSync(fixturesDir).filter((f) => f.endsWith('.json'));
  return files.map((file) => {
    const raw = JSON.parse(
      fs.readFileSync(path.join(fixturesDir, file), 'utf8'),
    );
    return normalizePage(raw);
  });
}

/** Normalize fixture / API payload into ProductPage */
export function normalizePage(raw: Record<string, unknown>): ProductPage {
  const translationsRaw = (raw.translations ?? []) as Record<string, unknown>[];
  const translations: ProductPageTranslation[] = translationsRaw.map((t) => ({
    locale: (t.locale ?? t.languages_code) as LocaleCode,
    title: String(t.title ?? ''),
    description: String(t.description ?? ''),
    editor_html: optionalString(t.editor_html),
    workflow_status:
      t.workflow_status as ProductPageTranslation['workflow_status'],
    hero_image: optionalString(t.hero_image),
    download_label: optionalString(t.download_label),
    download_url: optionalString(t.download_url),
    introduction: String(t.introduction ?? ''),
    specs: Array.isArray(t.specs)
      ? (t.specs as { label: string; value: string }[])
      : [],
    features: Array.isArray(t.features) ? (t.features as string[]) : [],
    package_image: optionalString(t.package_image),
    package_warning: optionalString(t.package_warning),
    dimension_image: optionalString(t.dimension_image),
    install_steps: Array.isArray(t.install_steps)
      ? (t.install_steps as ProductPageTranslation['install_steps'])
      : [],
    labels: t.labels as ProductPageTranslation['labels'],
  }));

  return {
    id: optionalString(raw.id),
    slug: String(raw.slug),
    category_path: String(raw.category_path),
    sidebar_position: Number(raw.sidebar_position ?? 1),
    status: (raw.status as ProductPageStatus) ?? 'draft',
    shared_images: Array.isArray(raw.shared_images)
      ? (raw.shared_images as string[])
      : undefined,
    translations,
  };
}

function optionalString(value: unknown): string | undefined {
  if (value == null || value === '') {
    return undefined;
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'filename_download' in value
  ) {
    return String((value as { filename_download: string }).filename_download);
  }
  return String(value);
}

export interface DirectusConfig {
  url: string;
  token: string;
}

/**
 * Fetch product_pages from Directus with translations expanded.
 */
export async function fetchDirectusPages(
  config: DirectusConfig,
): Promise<ProductPage[]> {
  const endpoint = new URL('/items/product_pages', config.url);
  endpoint.searchParams.set(
    'fields',
    '*,translations.*,translations.hero_image.filename_download,translations.package_image.filename_download,translations.dimension_image.filename_download',
  );
  endpoint.searchParams.set('limit', '-1');

  const res = await fetch(endpoint, {
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Directus API error ${res.status}: ${await res.text()}`);
  }

  const body = (await res.json()) as { data: Record<string, unknown>[] };
  return body.data.map((item) => normalizePage(item));
}

/**
 * Download a Directus asset to destPath.
 */
export async function downloadDirectusAsset(
  config: DirectusConfig,
  fileIdOrName: string,
  destPath: string,
): Promise<void> {
  // If it looks like a plain filename and no UUID, skip remote download
  const uuidLike =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      fileIdOrName,
    );
  if (!uuidLike) {
    return;
  }

  const url = new URL(`/assets/${fileIdOrName}`, config.url);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${config.token}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to download asset ${fileIdOrName}: ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buf);
}

export function docsDirForPage(page: ProductPage): string {
  return path.join(WIKI_DOCS, page.category_path, page.slug);
}

export function i18nEnDirForPage(page: ProductPage): string {
  return path.join(WIKI_I18N_EN_DOCS, page.category_path, page.slug);
}

export function imgDirForPage(page: ProductPage): string {
  return path.join(docsDirForPage(page), 'img');
}

export { ROOT };
