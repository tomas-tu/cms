import { api, loadCmsEnv } from './client';

const zh = `<h1>{{title}}</h1><div class="wiki-tip"><b>CAD 文件</b><p>CAD 文件：<a href="https://github.com/bigtreetech/PandaTouch/tree/master/3D" target="_blank" rel="noopener">bigtreetech/PandaTouch/3D</a></p></div><h2>装配说明</h2><h3>概述</h3><img src="/zh/assets/images/pt_back-ff64abf643d9025482ea0e228cc12767.png" alt="产品背面与电源开关" style="width:60%"><div class="wiki-tip"><b>提示</b><p>请在这里说明产品的电源开关、供电模式以及推荐使用场景。</p></div><h3>充电座</h3><img src="/zh/assets/images/charging_dock-fdbf2a2ec807b794bce1f0b2a7f5ec94.png" alt="充电座" style="width:60%"><h3>包装清单</h3><table><thead><tr><th>物品</th><th>数量</th></tr></thead><tbody><tr><td>产品本体</td><td>1</td></tr><tr><td>安装附件</td><td>1 套</td></tr></tbody></table><h3>安装 {{title}}</h3><ol><li>组装安装支架。</li><li>清洁安装表面并固定支架。</li><li>连接产品和电源。</li></ol><h3>接线和电源连接</h3><ol><li>连接充电电缆。</li><li>整理并固定线缆。</li><li>选择合适的电源模式。</li></ol><div class="wiki-warning"><b>注意</b><p>通电前请确认线缆已经完全固定，不会干涉设备运动。</p></div>`;
const en = `<h1>{{title}}</h1><div class="wiki-tip"><b>CAD Files</b><p>Add the product CAD download link here.</p></div><h2>Assembly Instructions</h2><h3>Overview</h3><p>Describe product controls and operating modes.</p><h3>Package Contents</h3><table><thead><tr><th>Item</th><th>Quantity</th></tr></thead><tbody><tr><td>Product</td><td>1</td></tr><tr><td>Mounting accessories</td><td>1 set</td></tr></tbody></table><h3>Install {{title}}</h3><ol><li>Assemble the mounting bracket.</li><li>Secure the bracket.</li><li>Connect power.</li></ol><h3>Wiring and Power Connection</h3><div class="wiki-warning"><b>Important</b><p>Verify cable routing before powering on.</p></div>`;

async function ok(response: Response, label: string) {
  if (!response.ok)
    throw new Error(`${label}: ${response.status} ${await response.text()}`);
  return response;
}
export async function syncTemplates() {
  const { token } = loadCmsEnv();
  const collections = await ok(
    await api('/collections', { token }),
    'list collections',
  );
  const body = (await collections.json()) as {
    data: Array<{ collection: string }>;
  };
  if (
    !body.data.some((item) => item.collection === 'product_content_templates')
  )
    await ok(
      await api('/collections', {
        method: 'POST',
        token,
        body: {
          collection: 'product_content_templates',
          meta: {
            icon: 'dashboard_customize',
            note: '产品内容模板',
            hidden: true,
            translations: [{ language: 'zh-CN', translation: '内容模板' }],
          },
          schema: { name: 'product_content_templates' },
        },
      }),
      'create templates collection',
    );
  const fields = [
    {
      field: 'name',
      type: 'string',
      meta: {
        required: true,
        interface: 'input',
        translations: [{ language: 'zh-CN', translation: '模板名称' }],
      },
      schema: { is_nullable: false },
    },
    {
      field: 'description',
      type: 'text',
      meta: {
        interface: 'input-multiline',
        translations: [{ language: 'zh-CN', translation: '模板说明' }],
      },
    },
    {
      field: 'source_url',
      type: 'string',
      meta: {
        interface: 'input',
        translations: [{ language: 'zh-CN', translation: '参考页面' }],
      },
    },
    {
      field: 'content_html',
      type: 'text',
      meta: {
        interface: 'input-code',
        translations: [{ language: 'zh-CN', translation: '中文模板 HTML' }],
      },
    },
    {
      field: 'content_html_en',
      type: 'text',
      meta: {
        interface: 'input-code',
        translations: [{ language: 'zh-CN', translation: '英文模板 HTML' }],
      },
    },
    {
      field: 'status',
      type: 'boolean',
      meta: {
        interface: 'boolean',
        translations: [{ language: 'zh-CN', translation: '启用' }],
      },
      schema: { default_value: true },
    },
    {
      field: 'sort',
      type: 'integer',
      meta: {
        interface: 'input',
        translations: [{ language: 'zh-CN', translation: '排序' }],
      },
      schema: { default_value: 1 },
    },
  ];
  const currentFields = await ok(
    await api('/fields/product_content_templates', { token }),
    'list template fields',
  );
  const fieldBody = (await currentFields.json()) as {
    data: Array<{ field: string }>;
  };
  const names = new Set(fieldBody.data.map((item) => item.field));
  for (const field of fields)
    if (!names.has(field.field))
      await ok(
        await api('/fields/product_content_templates', {
          method: 'POST',
          token,
          body: field,
        }),
        'create template field',
      );
  const existing = await ok(
    await api(
      '/items/product_content_templates?filter[name][_eq]=Panda%20Touch%20Hardware&limit=1',
      { token },
    ),
    'check seed',
  );
  const existingBody = (await existing.json()) as { data: unknown[] };
  if (!existingBody.data.length)
    await ok(
      await api('/items/product_content_templates', {
        method: 'POST',
        token,
        body: {
          name: 'Panda Touch Hardware',
          description:
            '硬件装配说明模板，包含概述、包装清单、安装步骤、接线和注意事项。',
          source_url:
            'http://localhost:3000/zh/docs/panda-series/panda-touch/panda-touch-hardware/',
          content_html: zh,
          content_html_en: en,
          status: true,
          sort: 1,
        },
      }),
      'seed template',
    );
}
syncTemplates()
  .then(() => console.log('[cms-templates] synced'))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
