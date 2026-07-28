/**
 * Enable Directus collection preview_url for product_pages.
 */
import { api } from './client';

const PREVIEW_URL =
  process.env.CMS_PREVIEW_URL || 'http://localhost:3099/preview/{{id}}';

export async function enableProductPagesPreview(token: string) {
  const res = await api('/collections/product_pages', {
    method: 'PATCH',
    token,
    body: {
      meta: {
        preview_url: PREVIEW_URL,
      },
    },
  });
  if (!res.ok) {
    throw new Error(`enable preview failed: ${res.status} ${await res.text()}`);
  }
  console.log(`[cms-preview] product_pages.preview_url = ${PREVIEW_URL}`);
}
