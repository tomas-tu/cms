function derive(payload) {
  if (!payload || typeof payload.wiki_doc !== 'string') return payload;
  const parts = payload.wiki_doc
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length < 2) return payload;
  const slug = parts.at(-1);
  payload.slug = slug;
  payload.category_path = parts.slice(0, -1).join('/');
  if (!payload.asset_slug) payload.asset_slug = slug;
  return payload;
}

export default ({ filter }) => {
  filter('items.create', (payload, meta) =>
    meta.collection === 'product_pages' ? derive(payload) : payload,
  );
  filter('items.update', (payload, meta) =>
    meta.collection === 'product_pages' ? derive(payload) : payload,
  );
};
