/**
 * Bootstrap Directus: create product_pages schema, static token, seed demo fixture.
 *
 * Usage: yarn cms:bootstrap
 * Requires: Directus running (yarn cms:up)
 */

import fs from 'fs';
import path from 'path';
import { loadCmsEnv, waitForDirectus, login, api } from './client';
import { CMS_FIXTURES } from '../paths';
import { scanWikiDocPages, toDirectusChoices } from './scan-docs';
import { syncWikiDocField } from './sync-slugs';
import { enableProductPagesPreview } from './enable-preview';
import { localizeAdminMenus } from './localize-admin';
import { syncProductContentPermissions } from './sync-permissions';
import { hideActivityLogSidebar } from './hide-activity-log';

const FIXTURES_DIR = CMS_FIXTURES;
async function collectionExists(token: string, name: string): Promise<boolean> {
  const res = await api(`/collections/${name}`, { token });
  return res.status === 200;
}

async function assertOk(res: Response, label: string) {
  if (!res.ok) {
    throw new Error(`${label} failed: ${res.status} ${await res.text()}`);
  }
  return res;
}

async function createSchema(token: string) {
  if (await collectionExists(token, 'product_pages')) {
    console.log('[cms-bootstrap] schema already exists, skip create');
    return;
  }

  console.log('[cms-bootstrap] creating product_pages collection...');
  const wikiChoices = toDirectusChoices(scanWikiDocPages());
  await assertOk(
    await api('/collections', {
      method: 'POST',
      token,
      body: {
        collection: 'product_pages',
        schema: {},
        meta: {
          icon: 'inventory_2',
          hidden: true,
          display_template: '{{wiki_doc}} · {{status}}',
          sort_field: 'sidebar_position',
          accountability: 'all',
        },
        fields: [
          {
            field: 'id',
            type: 'uuid',
            meta: {
              hidden: true,
              readonly: true,
              interface: 'input',
              special: ['uuid'],
            },
            schema: { is_primary_key: true, has_auto_increment: false },
          },
          {
            field: 'status',
            type: 'string',
            meta: {
              interface: 'select-dropdown',
              width: 'half',
              required: true,
              options: {
                choices: [
                  { text: 'Draft', value: 'draft' },
                  { text: 'Ready', value: 'ready' },
                  { text: 'Published', value: 'published' },
                ],
              },
            },
            schema: { default_value: 'draft', is_nullable: false },
          },
          {
            field: 'wiki_doc',
            type: 'string',
            meta: {
              interface: 'select-dropdown',
              required: true,
              width: 'full',
              note: '从现有 Wiki 文档中选择（docs 下已有产品页）',
              options: { choices: wikiChoices },
            },
            schema: { is_nullable: true },
          },
          {
            field: 'slug',
            type: 'string',
            meta: {
              interface: 'input',
              readonly: true,
              hidden: true,
              width: 'half',
              note: '由 Wiki 文档自动推导，无需填写',
            },
            schema: { is_nullable: true },
          },
          {
            field: 'category_path',
            type: 'string',
            meta: {
              interface: 'input',
              readonly: true,
              hidden: true,
              width: 'half',
              note: '由 Wiki 文档自动推导，无需填写',
            },
            schema: { is_nullable: true },
          },
          {
            field: 'sidebar_position',
            type: 'integer',
            meta: { interface: 'input', width: 'half' },
            schema: { default_value: 1 },
          },
          {
            field: 'asset_slug',
            type: 'string',
            meta: {
              interface: 'input',
              readonly: true,
              hidden: true,
              width: 'half',
              note: '可选：图片来源 slug（默认同 slug）',
            },
            schema: {},
          },
          {
            field: 'date_updated',
            type: 'timestamp',
            meta: {
              special: ['date-updated'],
              interface: 'datetime',
              readonly: true,
              hidden: true,
            },
            schema: {},
          },
        ],
      },
    }),
    'create product_pages',
  );

  console.log('[cms-bootstrap] creating product_page_translations...');
  await assertOk(
    await api('/collections', {
      method: 'POST',
      token,
      body: {
        collection: 'product_page_translations',
        schema: {},
        meta: {
          icon: 'translate',
          hidden: false,
          accountability: 'all',
        },
        fields: [
          {
            field: 'id',
            type: 'uuid',
            meta: {
              hidden: true,
              readonly: true,
              interface: 'input',
              special: ['uuid'],
            },
            schema: { is_primary_key: true, has_auto_increment: false },
          },
          {
            field: 'product_pages_id',
            type: 'uuid',
            meta: {
              interface: 'select-dropdown-m2o',
              special: ['m2o'],
              hidden: true,
              required: true,
            },
            schema: {},
          },
          {
            field: 'languages_code',
            type: 'string',
            meta: {
              interface: 'select-dropdown',
              required: true,
              width: 'half',
              options: {
                choices: [
                  { text: '简体中文', value: 'zh-Hans' },
                  { text: 'English', value: 'en' },
                ],
              },
            },
            schema: { is_nullable: false },
          },
          {
            field: 'title',
            type: 'string',
            meta: { interface: 'input', required: true },
            schema: { is_nullable: false },
          },
          {
            field: 'description',
            type: 'text',
            meta: { interface: 'input-multiline' },
            schema: {},
          },
          {
            field: 'hero_image_name',
            type: 'string',
            meta: {
              interface: 'input',
              note: '图片文件名，如 title.webp（文件放在 docs/.../img）',
              width: 'half',
            },
            schema: {},
          },
          {
            field: 'download_label',
            type: 'string',
            meta: { interface: 'input', width: 'half' },
            schema: {},
          },
          {
            field: 'download_url',
            type: 'string',
            meta: { interface: 'input', width: 'half' },
            schema: {},
          },
          {
            field: 'introduction',
            type: 'text',
            meta: { interface: 'input-multiline', required: true },
            schema: {},
          },
          {
            field: 'specs',
            type: 'json',
            meta: {
              interface: 'input-code',
              options: { language: 'json' },
              note: '[{ "label": "...", "value": "..." }]',
            },
            schema: {},
          },
          {
            field: 'features',
            type: 'json',
            meta: {
              interface: 'input-code',
              options: { language: 'json' },
              note: '["特点1", "特点2"]',
            },
            schema: {},
          },
          {
            field: 'package_image_name',
            type: 'string',
            meta: { interface: 'input', width: 'half' },
            schema: {},
          },
          {
            field: 'package_warning',
            type: 'text',
            meta: { interface: 'input-multiline' },
            schema: {},
          },
          {
            field: 'dimension_image_name',
            type: 'string',
            meta: { interface: 'input', width: 'half' },
            schema: {},
          },
          {
            field: 'install_steps',
            type: 'json',
            meta: {
              interface: 'input-code',
              options: { language: 'json' },
              note: '[{ "title", "body", "image?", "tip?" }]',
            },
            schema: {},
          },
          {
            field: 'editor_html',
            type: 'text',
            meta: {
              interface: 'input-code',
              options: { language: 'html' },
              note: '产品富文本编辑器 HTML 草稿',
            },
            schema: { is_nullable: true },
          },
          {
            field: 'workflow_status',
            type: 'string',
            meta: {
              interface: 'select-dropdown',
              options: {
                choices: [
                  { text: '编辑中', value: 'editing' },
                  { text: '草稿', value: 'draft' },
                  { text: '待发布', value: 'pending_review' },
                  { text: '已驳回', value: 'rejected' },
                  { text: '审核通过', value: 'approved' },
                  { text: '已发布', value: 'published' },
                ],
              },
            },
            schema: { default_value: 'editing', is_nullable: false },
          },
          {
            field: 'completed_by',
            type: 'string',
            meta: { interface: 'input', readonly: true },
            schema: {},
          },
          {
            field: 'completed_at',
            type: 'timestamp',
            meta: { interface: 'datetime', readonly: true },
            schema: {},
          },
          {
            field: 'reviewed_by',
            type: 'string',
            meta: { interface: 'input', readonly: true },
            schema: {},
          },
          {
            field: 'reviewed_at',
            type: 'timestamp',
            meta: { interface: 'datetime', readonly: true },
            schema: {},
          },
          {
            field: 'rejection_reason',
            type: 'text',
            meta: { interface: 'input-multiline', readonly: true },
            schema: {},
          },
          {
            field: 'rejected_by',
            type: 'string',
            meta: { interface: 'input', readonly: true },
            schema: {},
          },
          {
            field: 'rejected_at',
            type: 'timestamp',
            meta: { interface: 'datetime', readonly: true },
            schema: {},
          },
          {
            field: 'published_at',
            type: 'timestamp',
            meta: { interface: 'datetime', readonly: true },
            schema: {},
          },
        ],
      },
    }),
    'create product_page_translations',
  );

  await assertOk(
    await api('/fields/product_pages', {
      method: 'POST',
      token,
      body: {
        field: 'translations',
        type: 'alias',
        meta: {
          interface: 'list-o2m',
          special: ['o2m'],
          hidden: true,
          options: {
            template: '{{languages_code}} — {{title}}',
          },
        },
      },
    }),
    'create translations alias',
  );

  await assertOk(
    await api('/relations', {
      method: 'POST',
      token,
      body: {
        collection: 'product_page_translations',
        field: 'product_pages_id',
        related_collection: 'product_pages',
        meta: {
          one_collection: 'product_pages',
          one_field: 'translations',
          sort_field: null,
          one_deselect_action: 'nullify',
        },
        schema: {
          on_delete: 'CASCADE',
        },
      },
    }),
    'create relation',
  );

  console.log('[cms-bootstrap] schema ready');
}

const WORKFLOW_FIELDS = [
  {
    field: 'editor_html',
    type: 'text',
    meta: { interface: 'input-code', options: { language: 'html' } },
    schema: { is_nullable: true },
  },
  {
    field: 'workflow_status',
    type: 'string',
    meta: { interface: 'select-dropdown' },
    schema: { default_value: 'editing', is_nullable: false },
  },
  {
    field: 'completed_by',
    type: 'string',
    meta: { interface: 'input', readonly: true },
    schema: {},
  },
  {
    field: 'completed_at',
    type: 'timestamp',
    meta: { interface: 'datetime', readonly: true },
    schema: {},
  },
  {
    field: 'reviewed_by',
    type: 'string',
    meta: { interface: 'input', readonly: true },
    schema: {},
  },
  {
    field: 'reviewed_at',
    type: 'timestamp',
    meta: { interface: 'datetime', readonly: true },
    schema: {},
  },
  {
    field: 'rejection_reason',
    type: 'text',
    meta: { interface: 'input-multiline', readonly: true },
    schema: {},
  },
  {
    field: 'rejected_by',
    type: 'string',
    meta: { interface: 'input', readonly: true },
    schema: {},
  },
  {
    field: 'rejected_at',
    type: 'timestamp',
    meta: { interface: 'datetime', readonly: true },
    schema: {},
  },
  {
    field: 'published_at',
    type: 'timestamp',
    meta: { interface: 'datetime', readonly: true },
    schema: {},
  },
] as const;

async function ensureWorkflowFields(token: string) {
  if (!(await collectionExists(token, 'product_page_translations'))) return;
  for (const definition of WORKFLOW_FIELDS) {
    const existing = await api(
      `/fields/product_page_translations/${definition.field}`,
      { token },
    );
    if (existing.ok) continue;
    await assertOk(
      await api('/fields/product_page_translations', {
        method: 'POST',
        token,
        body: definition,
      }),
      `create product_page_translations.${definition.field}`,
    );
    console.log(
      `[cms-bootstrap] added field product_page_translations.${definition.field}`,
    );
  }
}

async function ensureStaticToken(
  adminToken: string,
  email: string,
  staticToken: string,
) {
  const meRes = await api('/users/me', { token: adminToken });
  if (!meRes.ok) {
    throw new Error(`users/me failed: ${meRes.status} ${await meRes.text()}`);
  }
  const me = (await meRes.json()) as { data: { id: string; email: string } };
  const userId = me.data.id;

  await api(`/users/${userId}`, {
    method: 'PATCH',
    token: adminToken,
    body: { token: staticToken },
  });
  console.log(`[cms-bootstrap] static token set for ${email}`);
}

async function seedFixture(token: string, fixtureFile: string) {
  const raw = JSON.parse(
    fs.readFileSync(path.join(FIXTURES_DIR, fixtureFile), 'utf8'),
  ) as {
    slug: string;
    category_path: string;
    sidebar_position: number;
    status: string;
    asset_slug?: string;
    translations: Array<Record<string, unknown>>;
  };

  const existing = await api(
    `/items/product_pages?filter[slug][_eq]=${encodeURIComponent(raw.slug)}&limit=1`,
    { token },
  );
  const existingBody = (await existing.json()) as {
    data: Array<{ id: string }>;
  };
  let pageId = existingBody.data?.[0]?.id;

  if (!pageId) {
    const wiki_doc = `${raw.category_path}/${raw.slug}`;
    const res = await api('/items/product_pages', {
      method: 'POST',
      token,
      body: {
        wiki_doc,
        slug: raw.slug,
        category_path: raw.category_path,
        sidebar_position: raw.sidebar_position,
        status: raw.status,
        asset_slug: raw.asset_slug ?? null,
      },
    });
    if (!res.ok) {
      throw new Error(
        `seed page ${raw.slug} failed: ${res.status} ${await res.text()}`,
      );
    }
    const created = (await res.json()) as { data: { id: string } };
    pageId = created.data.id;
    console.log(`[cms-bootstrap] seeded page ${raw.slug}`);
  } else {
    console.log(`[cms-bootstrap] page exists: ${raw.slug}`);
  }

  const trList = await api(
    `/items/product_page_translations?filter[product_pages_id][_eq]=${pageId}&fields=id,languages_code&limit=50`,
    { token },
  );
  const trBody = (await trList.json()) as {
    data: Array<{ languages_code: string }>;
  };
  const existingLocales = new Set(
    (trBody.data || []).map((t) => t.languages_code),
  );

  for (const t of raw.translations) {
    const locale = String(t.locale);
    if (existingLocales.has(locale)) {
      console.log(`[cms-bootstrap] translation skip ${raw.slug}/${locale}`);
      continue;
    }
    const res = await api('/items/product_page_translations', {
      method: 'POST',
      token,
      body: {
        product_pages_id: pageId,
        languages_code: locale,
        title: t.title,
        description: t.description,
        hero_image_name: t.hero_image ?? null,
        download_label: t.download_label ?? null,
        download_url: t.download_url ?? null,
        introduction: t.introduction,
        specs: t.specs ?? [],
        features: t.features ?? [],
        package_image_name: t.package_image ?? null,
        package_warning: t.package_warning ?? null,
        dimension_image_name: t.dimension_image ?? null,
        install_steps: t.install_steps ?? [],
      },
    });
    if (!res.ok) {
      throw new Error(
        `seed translation ${raw.slug}/${locale} failed: ${res.status} ${await res.text()}`,
      );
    }
    console.log(`[cms-bootstrap] seeded translation ${raw.slug}/${locale}`);
  }
}

async function enableProductContentModule(token: string) {
  await assertOk(
    await api('/settings', {
      method: 'PATCH',
      token,
      body: {
        module_bar: [
          { type: 'module', id: 'content', enabled: true },
          { type: 'module', id: 'product-content', enabled: true },
          { type: 'module', id: 'files', enabled: true },
          { type: 'module', id: 'insights', enabled: true },
          { type: 'module', id: 'users', enabled: true },
        ],
      },
    }),
    'enable product-content module',
  );
  console.log('[cms-bootstrap] product-content module enabled in module bar');
}

async function main() {
  const env = loadCmsEnv();
  console.log(`[cms-bootstrap] waiting for ${env.url} ...`);
  await waitForDirectus(env.url);

  const accessToken = await login(env.url, env.email, env.password);
  await createSchema(accessToken);
  await ensureWorkflowFields(accessToken);
  await ensureStaticToken(accessToken, env.email, env.token);
  await syncWikiDocField(accessToken);
  await enableProductPagesPreview(accessToken);
  await localizeAdminMenus(accessToken);
  await enableProductContentModule(accessToken);
  await syncProductContentPermissions(accessToken);
  await hideActivityLogSidebar(accessToken);

  // Prefer demo page for admin UX; also import sense-pro template fields if present
  for (const file of ['panda-sense-pro-cms.json', 'panda-sense-pro.json']) {
    const p = path.join(FIXTURES_DIR, file);
    if (fs.existsSync(p)) {
      await seedFixture(env.token, file);
    }
  }

  console.log('');
  console.log('========================================');
  console.log(' Directus 管理后台已就绪');
  console.log(` 打开: ${env.url}`);
  console.log(` 账号: ${env.email}`);
  console.log(` 密码: ${env.password}`);
  console.log('');
  console.log(' 编辑入口: Content → Product Pages');
  console.log(' 新增: 在 Wiki Doc 下拉中选择已有文档，再填 Translations');
  console.log(' 同步下拉选项: yarn cms:sync-slugs');
  console.log('');
  console.log(' 生成 Wiki MDX:');
  console.log('   yarn cms:pull --env=staging --source=directus --apply');
  console.log(` 使用 Token: ${env.token}`);
  console.log('========================================');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
