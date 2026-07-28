const sendWikiPrDispatch = async (env, payload) => {
  const token = env.GITHUB_CONTENT_TOKEN;
  // Dispatch into the CMS repo (this project's workflows), not the public wiki.
  const repository =
    env.GITHUB_CMS_REPOSITORY ||
    env.GITHUB_REPOSITORY ||
    'tomas-tu/cms';
  if (!token) {
    const error = new Error(
      '尚未配置 GITHUB_CONTENT_TOKEN，无法提交 Wiki PR',
    );
    error.status = 503;
    throw error;
  }
  const response = await fetch(
    `https://api.github.com/repos/${repository}/dispatches`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event_type: 'cms-wiki-pr',
        client_payload: {
          ...payload,
          wiki_repository:
            env.GITHUB_WIKI_REPOSITORY || 'tomas-tu/btt-wiki',
        },
      }),
    },
  );
  if (!response.ok) {
    const error = new Error(
      `GitHub Wiki PR 任务提交失败 (${response.status}): ${await response.text()}`,
    );
    error.status = 502;
    throw error;
  }
};

const allowedWikiUrl = (rawUrl, env = {}) => {
  const url = new URL(rawUrl);
  const localHosts = ['localhost', '127.0.0.1', 'host.docker.internal'];
  const isLocalWiki = localHosts.includes(url.hostname) && url.port === '3000';
  const configuredOrigins = [
    'https://wiki.bq3d.com',
    'https://neo.bttwiki.com',
    env.CMS_WIKI_BASE_URL,
    env.WIKI_BASE_URL,
  ]
    .filter(Boolean)
    .flatMap((value) => {
      try {
        return [new URL(String(value)).origin];
      } catch {
        return [];
      }
    });
  const isConfiguredWiki = configuredOrigins.includes(url.origin);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    (!isLocalWiki && !isConfiguredWiki)
  ) {
    const error = new Error(
      `该地址不在允许的 Wiki domain:port 中，请使用 ${configuredOrigins.join('、')} 的文档页面`,
    );
    error.status = 400;
    throw error;
  }
  if (!/^\/(?:zh|en)\/docs\//.test(url.pathname)) {
    const error = new Error('请输入 Wiki 文档页面 URL');
    error.status = 400;
    throw error;
  }
  if (isLocalWiki) url.hostname = 'host.docker.internal';
  return url;
};

const extractBalancedDiv = (html, marker) => {
  const markerIndex = html.indexOf(marker);
  if (markerIndex < 0)
    throw new Error('未找到 Wiki 正文区域，请确认页面可以正常访问');
  const start = html.lastIndexOf('<div', markerIndex);
  const tagPattern = /<div\b[^>]*>|<\/div\s*>/gi;
  tagPattern.lastIndex = start;
  let depth = 0;
  let match;
  while ((match = tagPattern.exec(html))) {
    if (/^<div\b/i.test(match[0])) depth += 1;
    else depth -= 1;
    if (depth === 0)
      return html.slice(html.indexOf('>', start) + 1, match.index);
  }
  throw new Error('Wiki 正文结构解析失败');
};

const cleanWikiContent = (html) => {
  let content = extractBalancedDiv(html, 'theme-doc-markdown markdown');
  content = content
    .replace(
      /<header>\s*<h1[^>]*>[\s\S]*?<\/h1>\s*<\/header>/i,
      '<h1>{{title}}</h1>',
    )
    .replace(
      /<a\b[^>]*class=(?:"[^"]*hash-link[^"]*"|'[^']*hash-link[^']*'|[^\s>]*hash-link[^\s>]*)[^>]*>[\s\S]*?<\/a>/gi,
      '',
    )
    .replace(/<!--([\s\S]*?)-->/g, '')
    .trim();
  if (!content.includes('{{title}}')) content = `<h1>{{title}}</h1>${content}`;
  return content;
};

const fetchWikiTemplate = async (rawUrl, env) => {
  const url = allowedWikiUrl(rawUrl, env);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Wiki 页面加载失败 (${response.status})`);
  return cleanWikiContent(await response.text());
};

const handler = (router, { services, getSchema, env }) => {
  const { ItemsService } = services;
  router.post('/template-from-url', async (req, res, next) => {
    try {
      if (!req.accountability?.user)
        return res.status(401).json({ message: '请先登录' });
      const sourceUrl = String(req.body?.url || '').trim();
      if (!sourceUrl)
        return res.status(400).json({ message: '请填写参考页面 URL' });
      const source = new URL(sourceUrl);
      const zhUrl = new URL(sourceUrl);
      const enUrl = new URL(sourceUrl);
      zhUrl.pathname = source.pathname.replace(/^\/en\//, '/zh/');
      enUrl.pathname = source.pathname.replace(/^\/zh\//, '/en/');
      const [zhResult, enResult] = await Promise.allSettled([
        fetchWikiTemplate(zhUrl.toString(), env),
        fetchWikiTemplate(enUrl.toString(), env),
      ]);
      if (zhResult.status === 'rejected' && enResult.status === 'rejected')
        throw zhResult.reason;
      res.json({
        data: {
          content_html: zhResult.status === 'fulfilled' ? zhResult.value : '',
          content_html_en:
            enResult.status === 'fulfilled' ? enResult.value : '',
          zh_url: zhUrl.toString(),
          en_url: enUrl.toString(),
          warnings: [
            ...(zhResult.status === 'rejected'
              ? [`中文页面：${zhResult.reason?.message || zhResult.reason}`]
              : []),
            ...(enResult.status === 'rejected'
              ? [`英文页面：${enResult.reason?.message || enResult.reason}`]
              : []),
          ],
        },
      });
    } catch (error) {
      if (error?.status)
        return res.status(error.status).json({ message: error.message });
      next(error);
    }
  });

  // Button-driven: open PR against the public wiki repository.
  router.post('/publish', async (req, res, next) => {
    try {
      if (!req.accountability?.user)
        return res.status(401).json({ message: '请先登录' });
      const translationId = String(req.body?.translation_id || '');
      const mode = req.body?.mode === 'rollback' ? 'rollback' : 'publish';
      if (!translationId)
        return res.status(400).json({ message: 'translation_id 是必填项' });
      const schema = await getSchema();
      const translations = new ItemsService('product_page_translations', {
        schema,
        accountability: req.accountability,
      });
      const pages = new ItemsService('product_pages', {
        schema,
        accountability: req.accountability,
      });
      const item = await translations.readOne(translationId, {
        fields: ['id', 'workflow_status', 'product_pages_id', 'languages_code'],
      });
      if (item.workflow_status !== 'approved')
        return res.status(409).json({ message: '只有审核通过的内容才能提交 PR' });
      const page = await pages.readOne(item.product_pages_id, {
        fields: ['id', 'slug', 'category_path', 'wiki_doc'],
      });
      await sendWikiPrDispatch(env, {
        source: 'directus',
        translation_id: translationId,
        product_page_id: item.product_pages_id,
        slug: page.slug,
        category_path: page.category_path,
        wiki_doc: page.wiki_doc,
        locale: item.languages_code,
        mode,
      });
      res.json({
        data: {
          accepted: true,
          mode,
          translation_id: translationId,
          event_type: 'cms-wiki-pr',
        },
      });
    } catch (error) {
      if (error?.status)
        return res.status(error.status).json({ message: error.message });
      next(error);
    }
  });
};

export default { id: 'product-release', handler };
