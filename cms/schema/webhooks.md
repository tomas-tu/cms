# Directus Flow / Webhook 对接说明

本仓以 **CMS 为核心**；公开 Wiki 真相源为 `tomas-tu/btt-wiki`（或 secrets 中的 `GITHUB_WIKI_REPOSITORY`）。

## 目录（CMS 优先）

| 路径                                          | 说明                                                       |
| --------------------------------------------- | ---------------------------------------------------------- |
| `cms/`                                        | Directus、extensions、schema、fixtures、`cms/tools/*`      |
| `wiki/`                                       | 本仓预览用 Docusaurus（`yarn wiki:start`），不是对外开源仓 |
| `.github/workflows/cms-wiki-pr.yml`           | 按钮触发：生成内容并向 Wiki 仓开 PR                        |
| `.github/workflows/cms-mark-published.yml`    | Wiki PR 合并后回写 `published`                             |
| `cms/schema/wiki-repo-cms-content-merged.yml` | **复制到开源 Wiki 仓**的合并通知工作流模板                 |

## 测试环境（保存即构建，可选）

在 Directus 创建 Flow：

- Trigger：`items.create` / `items.update` on `product_pages`
- Action：Webhook POST

```http
POST https://api.github.com/repos/<cms-org>/<cms-repo>/dispatches
Authorization: Bearer <GITHUB_PAT>
Accept: application/vnd.github+json

{
  "event_type": "cms-staging",
  "client_payload": { "source": "directus" }
}
```

触发 [`cms-staging.yml`](../../.github/workflows/cms-staging.yml)：拉取 `draft|ready|published` → 生成 MDX → `yarn build` → artifact（可选 staging OSS）。

## 提交 Wiki PR（按钮驱动，推荐）

**不要**在 `approved` 时自动开 PR。编辑在 Studio 点「提交 Wiki PR」后：

1. Endpoint `POST /product-release/publish` 发送 `repository_dispatch`：`cms-wiki-pr`
2. [`cms-wiki-pr.yml`](../../.github/workflows/cms-wiki-pr.yml) 执行 `yarn cms:pull --apply`（写入 `wiki/`）
3. 将生成文件映射到公开 Wiki 仓（`docs/` / `i18n/` 在仓根）并创建 PR

payload 示例：

```json
{
  "event_type": "cms-wiki-pr",
  "client_payload": {
    "source": "directus",
    "slug": "panda-sense-pro",
    "translation_id": "<uuid>",
    "wiki_repository": "tomas-tu/btt-wiki",
    "mode": "publish"
  }
}
```

也可在 GitHub Actions 里手工 `workflow_dispatch` 跑 `cms-wiki-pr`。

## Wiki PR 合并后 → published

开源 Wiki 仓合并 `cms/*` 分支后，运行模板工作流 [`wiki-repo-cms-content-merged.yml`](./wiki-repo-cms-content-merged.yml)，向本仓 dispatch：

```json
{
  "event_type": "cms-wiki-merged",
  "client_payload": { "translation_id": "<uuid>" }
}
```

触发 [`cms-mark-published.yml`](../../.github/workflows/cms-mark-published.yml)，把对应翻译标为 `published`。

## 所需 Secrets / Env

| 名称                                             | 用途                                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------- |
| `DIRECTUS_URL` / `DIRECTUS_TOKEN`                | codegen 拉内容                                                            |
| `GITHUB_CONTENT_TOKEN`                           | Directus → 本仓 `repository_dispatch`；也可兼作 Wiki PR token             |
| `WIKI_CONTENT_TOKEN`                             | （推荐）对 `tomas-tu/btt-wiki` 有 `contents`+`pull_requests` 写权限的 PAT |
| `GITHUB_WIKI_REPOSITORY`                         | 默认 `tomas-tu/btt-wiki`                                                  |
| `GITHUB_CMS_REPOSITORY` / `GITHUB_REPOSITORY`    | Directus 环境变量：接收 dispatch 的 CMS 仓                                |
| `STAGING_OSS_BUCKET`                             | 可选：`cms-staging` 测试站                                                |
| Wiki 仓：`CMS_DISPATCH_TOKEN` / `CMS_REPOSITORY` | 合并后通知 CMS                                                            |
| Wiki 仓：`OSS_*` / `R2_*`                        | 正式站部署（在公开 Wiki 仓配置）                                          |

## 本地预览（当前编辑页）

```powershell
yarn cms:up
yarn cms:preview   # http://localhost:3099/preview/{{id}}
# 可选整站壳：yarn wiki:start  → http://localhost:3000
```

编辑器「当前页预览」只验证当前产品页在 Wiki 壳中的效果，不作为整站发布门禁。
