/**
 * Sync Directus product_pages.wiki_doc choices from existing docs/ pages.
 * Usage: yarn cms:sync-slugs
 */
import { api } from './client';
import { scanWikiDocPages, toDirectusChoices } from './scan-docs';
import { enableProductPagesPreview } from './enable-preview';
import { localizeAdminMenus } from './localize-admin';

async function assertOk(res: Response, label: string) {
  if (!res.ok) {
    throw new Error(`${label} failed: ${res.status} ${await res.text()}`);
  }
  return res;
}

export async function syncWikiDocField(token: string) {
  const pages = scanWikiDocPages();
  const choices = toDirectusChoices(pages);
  console.log(`[cms-sync-slugs] scanned ${pages.length} docs pages`);

  const fieldsRes = await api('/fields/product_pages', { token });
  await assertOk(fieldsRes, 'list fields');
  const fieldsBody = (await fieldsRes.json()) as {
    data: Array<{ field: string }>;
  };
  const names = new Set(fieldsBody.data.map((f) => f.field));

  if (!names.has('wiki_doc')) {
    console.log('[cms-sync-slugs] creating wiki_doc field...');
    await assertOk(
      await api('/fields/product_pages', {
        method: 'POST',
        token,
        body: {
          field: 'wiki_doc',
          type: 'string',
          meta: {
            interface: 'select-dropdown',
            required: true,
            width: 'full',
            note: '可选择现有 Wiki 文档，也可在“产品页面”模块中新建自定义路径',
            options: { choices },
          },
          schema: { is_nullable: true },
        },
      }),
      'create wiki_doc',
    );
  } else {
    console.log('[cms-sync-slugs] updating wiki_doc choices...');
    await assertOk(
      await api('/fields/product_pages/wiki_doc', {
        method: 'PATCH',
        token,
        body: {
          schema: { is_nullable: true },
          meta: {
            interface: 'select-dropdown',
            required: true,
            width: 'full',
            note: '可选择现有 Wiki 文档，也可在“产品页面”模块中新建自定义路径',
            options: { choices },
          },
        },
      }),
      'patch wiki_doc',
    );
  }

  for (const field of ['slug', 'category_path'] as const) {
    if (!names.has(field)) continue;
    await assertOk(
      await api(`/fields/product_pages/${field}`, {
        method: 'PATCH',
        token,
        body: {
          schema: { is_nullable: true },
          meta: {
            interface: 'input',
            readonly: true,
            hidden: true,
            required: false,
            width: 'half',
            note: '由上方 Wiki 文档自动推导，无需填写',
          },
        },
      }),
      `patch ${field}`,
    );
  }

  if (names.has('asset_slug')) {
    await assertOk(
      await api('/fields/product_pages/asset_slug', {
        method: 'PATCH',
        token,
        body: {
          meta: {
            interface: 'input',
            readonly: true,
            hidden: true,
            required: false,
            note: '由 Wiki 文档自动推导；仅兼容旧产品的图片复用路径',
          },
        },
      }),
      'hide asset_slug',
    );
  }

  const itemsRes = await api(
    '/items/product_pages?fields=id,slug,category_path,wiki_doc&limit=-1',
    { token },
  );
  await assertOk(itemsRes, 'list product_pages');
  const items = (await itemsRes.json()) as {
    data: Array<{
      id: string;
      slug?: string;
      category_path?: string;
      wiki_doc?: string;
    }>;
  };

  let filled = 0;
  for (const item of items.data) {
    if (item.wiki_doc) continue;
    if (item.slug && item.category_path) {
      const wiki_doc = `${item.category_path}/${item.slug}`;
      const patch = await api(`/items/product_pages/${item.id}`, {
        method: 'PATCH',
        token,
        body: { wiki_doc },
      });
      if (patch.ok) filled++;
    }
  }
  if (filled) {
    console.log(`[cms-sync-slugs] backfilled wiki_doc on ${filled} item(s)`);
  }

  await enableProductPagesPreview(token);
  await localizeAdminMenus(token);

  return { pages, choices };
}
