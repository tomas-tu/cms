import { api } from './client';

const COLLECTIONS = [
  'product_pages',
  'product_page_translations',
  'product_content_templates',
  'product_menu_nodes',
];
const ACTIONS = ['create', 'read', 'update', 'delete'];

async function assertOk(response: Response, label: string) {
  if (!response.ok)
    throw new Error(
      `${label} failed: ${response.status} ${await response.text()}`,
    );
  return response;
}

export async function syncProductContentPermissions(token: string) {
  const policyResponse = await assertOk(
    await api(
      '/policies?filter[app_access][_eq]=true&filter[admin_access][_eq]=false&fields=id,name&limit=-1',
      { token },
    ),
    'read app policies',
  );
  const policies =
    (
      (await policyResponse.json()) as {
        data: Array<{ id: string; name: string }>;
      }
    ).data || [];

  for (const policy of policies) {
    const existingResponse = await assertOk(
      await api(
        `/permissions?filter[policy][_eq]=${policy.id}&filter[collection][_in]=${COLLECTIONS.join(',')}&fields=id,collection,action&limit=-1`,
        { token },
      ),
      `read permissions for ${policy.name}`,
    );
    const existing =
      (
        (await existingResponse.json()) as {
          data: Array<{
            id: string | number;
            collection: string;
            action: string;
          }>;
        }
      ).data || [];
    const permissionByKey = new Map(
      existing.map((item) => [`${item.collection}:${item.action}`, item]),
    );

    for (const collection of COLLECTIONS) {
      for (const action of ACTIONS) {
        const current = permissionByKey.get(`${collection}:${action}`);
        if (current) {
          await assertOk(
            await api(`/permissions/${current.id}`, {
              method: 'PATCH',
              token,
              body: { fields: ['*'] },
            }),
            `expand ${policy.name} permission ${collection}.${action}`,
          );
          continue;
        }
        await assertOk(
          await api('/permissions', {
            method: 'POST',
            token,
            body: {
              policy: policy.id,
              collection,
              action,
              permissions: {},
              validation: {},
              presets: null,
              fields: ['*'],
            },
          }),
          `create ${policy.name} permission ${collection}.${action}`,
        );
      }
    }
    console.log(
      `[cms-permissions] ${policy.name}: product content permissions ready`,
    );
  }

  if (!policies.length) {
    console.log(
      '[cms-permissions] no non-admin app policy found; administrator needs no explicit permissions',
    );
  }
}
