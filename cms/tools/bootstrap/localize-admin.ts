/**
 * Localize Directus admin labels (collections + fields) to Chinese.
 */
import { api } from './client';

async function assertOk(res: Response, label: string) {
  if (!res.ok) {
    throw new Error(`${label} failed: ${res.status} ${await res.text()}`);
  }
  return res;
}

const ZH = 'zh-CN';

function tr(zh: string, en?: string) {
  const list = [{ language: ZH, translation: zh }];
  if (en) list.push({ language: 'en-US', translation: en });
  return list;
}

const COLLECTION_META: Record<
  string,
  {
    nameZh: string;
    nameEn: string;
    note?: string;
    icon?: string;
    hidden?: boolean;
  }
> = {
  product_pages: {
    nameZh: '产品页面',
    nameEn: 'Product Pages',
    note: 'Wiki 产品页结构化内容',
    icon: 'inventory_2',
    hidden: true,
  },
  product_page_translations: {
    nameZh: '产品页译文',
    nameEn: 'Product Page Translations',
    note: '中英文翻译字段（请在「产品页面」内编辑，本集合已隐藏）',
    icon: 'translate',
    hidden: true,
  },
};

const FIELD_LABELS: Record<
  string,
  Record<string, { zh: string; en: string; note?: string }>
> = {
  product_pages: {
    status: { zh: '状态', en: 'Status' },
    wiki_doc: {
      zh: 'Wiki 文档',
      en: 'Wiki Doc',
      note: '从现有 Wiki 文档中选择（docs 下已有产品页）',
    },
    slug: { zh: 'Slug', en: 'Slug', note: '由 Wiki 文档自动推导，无需填写' },
    category_path: {
      zh: '分类路径',
      en: 'Category Path',
      note: '由 Wiki 文档自动推导，无需填写',
    },
    sidebar_position: { zh: '侧边栏排序', en: 'Sidebar Position' },
    asset_slug: {
      zh: '图片来源 Slug',
      en: 'Asset Slug',
      note: '可选：图片来源 slug（默认同 slug）',
    },
    translations: { zh: '译文', en: 'Translations' },
    date_updated: { zh: '更新时间', en: 'Date Updated' },
  },
  product_page_translations: {
    languages_code: { zh: '语言', en: 'Language' },
    title: { zh: '标题', en: 'Title' },
    description: { zh: '描述', en: 'Description' },
    hero_image_name: {
      zh: '主图文件名',
      en: 'Hero Image Filename',
      note: '图片文件名，如 title.webp（文件放在 docs/.../img）',
    },
    download_label: { zh: '下载链接文案', en: 'Download Label' },
    download_url: { zh: '下载链接', en: 'Download URL' },
    introduction: { zh: '产品简介', en: 'Introduction' },
    specs: {
      zh: '技术规格',
      en: 'Specs',
      note: '[{ "label": "名称", "value": "值" }]',
    },
    features: {
      zh: '产品特点',
      en: 'Features',
      note: '["特点1", "特点2"]',
    },
    package_image_name: { zh: '包装图文件名', en: 'Package Image Filename' },
    package_warning: { zh: '包装提示', en: 'Package Warning' },
    dimension_image_name: {
      zh: '尺寸图文件名',
      en: 'Dimension Image Filename',
    },
    install_steps: {
      zh: '安装步骤',
      en: 'Install Steps',
      note: '[{ "title", "body", "image?", "tip?" }]',
    },
    product_pages_id: { zh: '所属产品页', en: 'Product Page' },
  },
};

export async function localizeAdminMenus(token: string) {
  // Project default language → Chinese so Content sidebar uses zh translations
  await assertOk(
    await api('/settings', {
      method: 'PATCH',
      token,
      body: {
        default_language: ZH,
        project_name: 'BIQU Wiki CMS',
      },
    }),
    'patch settings language',
  );

  for (const [collection, meta] of Object.entries(COLLECTION_META)) {
    await assertOk(
      await api(`/collections/${collection}`, {
        method: 'PATCH',
        token,
        body: {
          meta: {
            icon: meta.icon,
            note: meta.note,
            hidden: meta.hidden ?? false,
            translations: tr(meta.nameZh, meta.nameEn),
          },
        },
      }),
      `localize collection ${collection}`,
    );
    console.log(`[cms-localize] collection ${collection} → ${meta.nameZh}`);
  }

  for (const [collection, fields] of Object.entries(FIELD_LABELS)) {
    for (const [field, label] of Object.entries(fields)) {
      const body: Record<string, unknown> = {
        meta: {
          translations: tr(label.zh, label.en),
          ...(label.note ? { note: label.note } : {}),
        },
      };

      // Status dropdown choices in Chinese
      if (collection === 'product_pages' && field === 'status') {
        body.meta = {
          ...(body.meta as object),
          interface: 'select-dropdown',
          options: {
            choices: [
              { text: '草稿', value: 'draft' },
              { text: '待发布', value: 'ready' },
              { text: '已发布', value: 'published' },
            ],
          },
        };
      }

      if (
        collection === 'product_page_translations' &&
        field === 'languages_code'
      ) {
        body.meta = {
          ...(body.meta as object),
          interface: 'select-dropdown',
          options: {
            choices: [
              { text: '简体中文', value: 'zh-Hans' },
              { text: 'English', value: 'en' },
            ],
          },
        };
      }

      const res = await api(`/fields/${collection}/${field}`, {
        method: 'PATCH',
        token,
        body,
      });
      if (!res.ok) {
        console.warn(
          `[cms-localize] skip field ${collection}.${field}: ${res.status} ${await res.text()}`,
        );
        continue;
      }
    }
    console.log(`[cms-localize] fields ${collection} updated`);
  }

  // Current admin user UI language
  const meRes = await api('/users/me', { token });
  if (meRes.ok) {
    const me = (await meRes.json()) as { data: { id: string } };
    await api(`/users/${me.data.id}`, {
      method: 'PATCH',
      token,
      body: { language: ZH },
    });
    console.log('[cms-localize] admin UI language → zh-CN');
  }
}
