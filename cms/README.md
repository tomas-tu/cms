# CMS → Docusaurus 产品页流水线

产品经理在 **Directus 管理后台** 按模板填字段；本工具把结构化数据生成现有 Wiki 使用的 MDX。

## 管理后台（必看）

本地启动与编辑说明：**[`cms/ADMIN.md`](./ADMIN.md)**

```powershell
yarn cms:up
yarn cms:bootstrap
# 浏览器打开 http://localhost:8055
```

## 目录

| 路径 | 说明 |
|------|------|
| [`cms/ADMIN.md`](./ADMIN.md) | 管理后台使用说明 |
| [`cms/docker-compose.yml`](./docker-compose.yml) | Directus + Postgres + Redis |
| [`cms/schema/`](./schema/) | Directus 集合定义文档 |
| [`cms/fixtures/`](./fixtures/) | 本地试点 / 种子数据 |
| [`tools/cms-codegen/`](../tools/cms-codegen/) | 拉取并生成 MDX |
| [`tools/cms-bootstrap/`](../tools/cms-bootstrap/) | 建表与导入种子 |
| [`cms/out/`](./out/) | 默认预览输出（不改正式 docs） |

## 命令

```bash
# 管理后台
yarn cms:up
yarn cms:bootstrap
yarn cms:down

# 从 Directus 生成 MDX
yarn cms:pull --env=staging --source=directus --apply

# 从 fixture 生成到 cms/out/staging（默认，安全预览）
yarn cms:pull --env=staging --source=fixture

# 写入仓库 docs/ 与 i18n/en/
yarn cms:pull --env=staging --source=fixture --apply

# 正式环境：仅 status=published
yarn cms:pull --env=prod --source=directus --apply
```

## 环境与 status

| `--env` | 包含的 status |
|---------|----------------|
| `staging` | `draft`, `ready`, `published` |
| `prod` | 仅 `published` |

## 工作流

1. 产品经理在 Directus 编辑保存
2. （可选）webhook → `cms-staging.yml` → 测试站
3. 评审将 status 设为 `published` → `cms-production.yml` → 正式站

图片：翻译字段里填文件名（如 `install1.webp`），文件放在 `docs/{category_path}/{asset_slug}/img/`。

## 试点说明（panda-sense-pro）

- [`fixtures/panda-sense-pro.json`](./fixtures/panda-sense-pro.json)：从现网 Sense Pro **模板段**抽取的中英字段。
- [`fixtures/panda-sense-pro-cms.json`](./fixtures/panda-sense-pro-cms.json)：演示页（`status=ready`），bootstrap 会导入到 Directus。
- 完整主文档仍含接口/配网/固件等扩展章节，待模板扩展后再迁入 CMS。
