# Directus 管理后台（本地）

产品经理在浏览器里编辑/新增产品说明书；审核通过后点「提交 Wiki PR」，向公开 Wiki 仓开合并请求。

## 前置

安装并启动 [Docker Desktop](https://www.docker.com/products/docker-desktop/)。

## 一键启动

```powershell
# 1. 启动 Directus + Postgres + Redis
yarn cms:up

# 2. 初始化集合、静态 Token、导入演示数据（首次必跑）
yarn cms:bootstrap
```

打开：**http://localhost:8055**

| 项               | 默认值                     |
| ---------------- | -------------------------- |
| 账号             | `admin@example.com`        |
| 密码             | `admin123456`              |
| Token（codegen） | `wiki-cms-local-dev-token` |

后台菜单已本地化为中文。配置见 [`cms/.env`](./.env)（可从 [`.env.example`](./.env.example) 复制）。

### GitHub（提交 Wiki PR）

在 `cms/.env` 中配置（Docker Compose 会注入 Directus）：

```env
GITHUB_CONTENT_TOKEN=ghp_xxx
GITHUB_CMS_REPOSITORY=tomas-tu/cms
GITHUB_WIKI_REPOSITORY=tomas-tu/btt-wiki
```

本仓 Actions 还需 Secrets：`WIKI_CONTENT_TOKEN`（或复用 `GITHUB_CONTENT_TOKEN`）、`DIRECTUS_*`、`GITHUB_WIKI_REPOSITORY`。

## 当前页预览

1. 另开终端：

```powershell
yarn cms:preview
```

2. 预览地址（bootstrap 会写入）：`http://localhost:3099/preview/{{id}}`

3. 在编辑器点「当前页预览」/ Directus 眼睛图标，查看**当前编辑页**的 Wiki 效果（不必先 `cms:pull`）。

可选整站：`yarn wiki:start`（`wiki/` 目录下的 Docusaurus）。

## 内容流程

1. 编辑并保存 → 待审核 → 审核通过
2. **当前页预览**确认效果
3. 点「提交 Wiki PR」→ CI 向 `tomas-tu/btt-wiki` 开 PR
4. 合并 PR 后 Wiki 仓通知本仓 → 状态变为 **已发布**

手工生成到本仓预览树：

```powershell
yarn cms:pull --env=staging --source=directus --apply
yarn wiki:build
yarn wiki:serve
```

页面路径：`/zh/docs/{category_path}/{slug}/`

文档目录有新增/改名后：

```powershell
yarn cms:sync-slugs
```

图片：翻译里填文件名，文件放在 `wiki/docs/{category_path}/{asset_slug或slug}/img/`。

## 常用命令

```powershell
yarn cms:up
yarn cms:down
yarn cms:bootstrap
yarn cms:migrate
yarn cms:pull --env=staging --source=directus --apply
yarn cms:preview
yarn cms:extensions:build
yarn wiki:start
yarn wiki:build
```

详见 [`webhooks.md`](./schema/webhooks.md)。
