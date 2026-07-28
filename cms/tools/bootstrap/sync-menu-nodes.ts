import { loadCmsEnv, waitForDirectus, login, api } from './client';

async function assertOk(response: Response, label: string) {
  if (!response.ok)
    throw new Error(
      `${label} failed: ${response.status} ${await response.text()}`,
    );
  return response;
}

export async function syncMenuNodes(token: string) {
  const existing = await api('/collections/product_menu_nodes', { token });
  if (existing.ok) return;
  await assertOk(
    await api('/collections', {
      method: 'POST',
      token,
      body: {
        collection: 'product_menu_nodes',
        schema: {},
        meta: { icon: 'account_tree', hidden: true, accountability: 'all' },
        fields: [
          {
            field: 'id',
            type: 'integer',
            meta: { hidden: true, readonly: true },
            schema: { is_primary_key: true, has_auto_increment: true },
          },
          {
            field: 'path',
            type: 'string',
            meta: { interface: 'input', required: true },
            schema: { is_nullable: false, is_unique: true },
          },
          {
            field: 'parent_path',
            type: 'string',
            meta: { interface: 'input' },
            schema: { is_nullable: true },
          },
          {
            field: 'label',
            type: 'string',
            meta: { interface: 'input', required: true },
            schema: { is_nullable: false },
          },
          {
            field: 'sort',
            type: 'integer',
            meta: { interface: 'input' },
            schema: { default_value: 1 },
          },
        ],
      },
    }),
    'create product_menu_nodes',
  );
  console.log('[cms-menu] product_menu_nodes created');
}

if (process.argv[1]?.includes('sync-menu-nodes')) {
  void (async () => {
    const env = loadCmsEnv();
    await waitForDirectus(env.url);
    const token = await login(env.url, env.email, env.password);
    await syncMenuNodes(token);
  })().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
