# CMS → Docusaurus 产品页流水线

产品经理在 **Directus 管理后台** 按模板填字段；本工具把结构化数据生成 Wiki MDX，并通过按钮向公开 Wiki 仓开 PR。

## 管理后台（必看）

本地启动与编辑说明：**[`cms/ADMIN.md`](./ADMIN.md)**

```powershell
yarn cms:up
yarn cms:bootstrap
# 浏览器打开 http://localhost:8055
```

## 目录

| 路径                                             | 说明                               |
| ------------------------------------------------ | ---------------------------------- |
| [`cms/ADMIN.md`](./ADMIN.md)                     | 管理后台使用说明                   |
| [`cms/docker-compose.yml`](./docker-compose.yml) | Directus + Postgres + Redis        |
| [`cms/schema/`](./schema/)                       | Directus 集合定义与 webhook 说明   |
| [`cms/fixtures/`](./fixtures/)                   | 本地试点 / 种子数据                |
| [`cms/tools/codegen/`](./tools/codegen/)         | 拉取并生成 MDX                     |
| [`cms/tools/bootstrap/`](./tools/bootstrap/)     | 建表与导入种子                     |
| [`cms/tools/preview/`](./tools/preview/)         | 当前页 Wiki 壳预览                 |
| [`cms/out/`](./out/)                             | 默认预览输出（不改正式 wiki/docs） |
| [`wiki/`](../wiki/)                              | 本仓预览用 Docusaurus 站点         |

## 命令

```bash
yarn cms:up
yarn cms:bootstrap
yarn cms:down

yarn cms:pull --env=staging --source=directus --apply
yarn cms:pull --env=staging --source=fixture
yarn cms:pull --env=prod --source=directus --apply

yarn cms:preview
yarn wiki:start
```

## 发布

审核通过后点「提交 Wiki PR」→ [`cms-wiki-pr.yml`](../.github/workflows/cms-wiki-pr.yml) → 公开仓 PR。详见 [`schema/webhooks.md`](./schema/webhooks.md)。
