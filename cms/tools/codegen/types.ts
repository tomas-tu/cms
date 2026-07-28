/**
 * Product page content model used by cms-codegen.
 * Matches Directus collections product_pages + product_page_translations.
 */

export type ProductPageStatus = 'draft' | 'ready' | 'published';

export type LocaleCode = 'zh-Hans' | 'en';

export interface SpecRow {
  label: string;
  value: string;
}

export interface InstallStep {
  title: string;
  body: string;
  /** Local filename under img/ (e.g. install1.webp) or remote URL / Directus file id */
  image?: string;
  tip?: string;
}

export interface ProductPageTranslation {
  locale: LocaleCode;
  title: string;
  description: string;
  editor_html?: string;
  workflow_status?:
    'editing' | 'draft' | 'pending_review' | 'approved' | 'published';
  /** Filename under img/, e.g. panda-sense-pro-title.webp */
  hero_image?: string;
  download_label?: string;
  download_url?: string;
  introduction: string;
  specs: SpecRow[];
  features: string[];
  package_image?: string;
  package_warning?: string;
  dimension_image?: string;
  install_steps: InstallStep[];
  /** Section headings (optional overrides) */
  labels?: Partial<SectionLabels>;
}

export interface SectionLabels {
  introduction: string;
  specs: string;
  specsColumnProduct: string;
  specsColumnValue: string;
  features: string;
  package: string;
  warning: string;
  dimensions: string;
  install: string;
  downloadPrefix: string;
}

export interface ProductPage {
  id?: string;
  slug: string;
  category_path: string;
  sidebar_position: number;
  status: ProductPageStatus;
  /** Shared image filenames used by both locales (copied from fixture assets or CMS) */
  shared_images?: string[];
  /** When set, copy images from docs/.../{asset_slug}/img instead of this slug */
  asset_slug?: string;
  translations: ProductPageTranslation[];
}

export const DEFAULT_LABELS: Record<LocaleCode, SectionLabels> = {
  'zh-Hans': {
    introduction: '产品简介',
    specs: '技术规格',
    specsColumnProduct: '产品',
    specsColumnValue: '规格',
    features: '产品特点',
    package: '包装清单',
    warning: '注意',
    dimensions: '产品尺寸',
    install: '产品组装指南',
    downloadPrefix: '打印件下载链接',
  },
  en: {
    introduction: 'Product Introduction',
    specs: 'Technical Specifications',
    specsColumnProduct: 'Product',
    specsColumnValue: 'Specification',
    features: 'Product Features',
    package: 'Package Contents',
    warning: 'Tip',
    dimensions: 'Product Dimensions',
    install: 'Assembly Guide',
    downloadPrefix: 'Download printable files',
  },
};
