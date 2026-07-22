const sendDispatch = async (env, payload) => {
  const token = env.GITHUB_CONTENT_TOKEN;
  const repository = env.GITHUB_REPOSITORY;
  if (!token || !repository) {
    const error = new Error('尚未配置 GITHUB_CONTENT_TOKEN 和 GITHUB_REPOSITORY，未提交正式发布');
    error.status = 503;
    throw error;
  }
  const response = await fetch(`https://api.github.com/repos/${repository}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ event_type: 'cms-production', client_payload: payload }),
  });
  if (!response.ok) {
    const error = new Error(`GitHub 发布任务提交失败 (${response.status}): ${await response.text()}`);
    error.status = 502;
    throw error;
  }
};

const handler = (router, { services, getSchema, env }) => {
  const { ItemsService } = services;
  router.post('/publish', async (req, res, next) => {
    try {
      if (!req.accountability?.user) return res.status(401).json({ message: '请先登录' });
      const translationId = String(req.body?.translation_id || '');
      const mode = req.body?.mode === 'rollback' ? 'rollback' : 'publish';
      if (!translationId) return res.status(400).json({ message: 'translation_id 是必填项' });
      const schema = await getSchema();
      const translations = new ItemsService('product_page_translations', { schema, accountability: req.accountability });
      const pages = new ItemsService('product_pages', { schema, accountability: req.accountability });
      const item = await translations.readOne(translationId, { fields: ['id', 'workflow_status', 'product_pages_id'] });
      if (item.workflow_status !== 'approved') return res.status(409).json({ message: '只有审核通过的内容才能发布' });
      const page = await pages.readOne(item.product_pages_id, { fields: ['id', 'slug'] });
      await sendDispatch(env, { source: 'directus', translation_id: translationId, product_page_id: item.product_pages_id, slug: page.slug, mode });
      res.json({ data: { accepted: true, mode, translation_id: translationId } });
    } catch (error) {
      if (error?.status) return res.status(error.status).json({ message: error.message });
      next(error);
    }
  });
};

export default { id: 'product-release', handler };
