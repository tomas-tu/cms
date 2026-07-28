# Directus：产品页内容模型

集合名：`product_pages`

用于产品经理按模板填表编辑 Wiki 产品页。保存后进入测试环境；`status = published` 后进入正式发布流水线。

## 字段一览

| 字段               | 类型                              | 说明                            |
| ------------------ | --------------------------------- | ------------------------------- |
| `slug`             | string (unique)                   | 如 `panda-sense-pro`            |
| `category_path`    | string                            | 如 `panda-series/module`        |
| `sidebar_position` | integer                           | 写入 frontmatter                |
| `status`           | string                            | `draft` / `ready` / `published` |
| `translations`     | O2M → `product_page_translations` | 中英译文                        |

### `product_page_translations`

| 字段              | 类型         | 说明                                                                  |
| ----------------- | ------------ | --------------------------------------------------------------------- |
| `languages_code`  | string       | `zh-Hans` 或 `en`                                                     |
| `title`           | string       | 页面标题                                                              |
| `description`     | text         | SEO / frontmatter                                                     |
| `hero_image`      | file (image) | 主图                                                                  |
| `download_label`  | string       | 下载链接文案（可空）                                                  |
| `download_url`    | string       | 下载 URL（可空）                                                      |
| `introduction`    | text         | 产品简介                                                              |
| `specs`           | JSON         | `[{ "label": "...", "value": "..." }]`                                |
| `features`        | JSON         | `["...", "..."]`                                                      |
| `package_image`   | file (image) | 包装图（可空）                                                        |
| `package_warning` | text         | 包装区提示（可空）                                                    |
| `dimension_image` | file (image) | 尺寸图（可空）                                                        |
| `install_steps`   | JSON         | `[{ "title", "body", "image"?, "tip"? }]`，`image` 为文件 id 或文件名 |

### 共享 / 顶层图片解析

生成 MDX 时，图片文件会下载到：

- 中文：`docs/{category_path}/{slug}/img/`
- 英文：同中文目录下的图片（英文 MDX 用 `@site/docs/...` 引用），或复制到英文侧 `img/`（默认共享 `@site/docs`）

## 状态与环境

| status      | 测试站 codegen | 正式站 codegen |
| ----------- | -------------- | -------------- |
| `draft`     | 包含           | 排除           |
| `ready`     | 包含           | 排除           |
| `published` | 包含           | 包含           |

- **保存** → webhook 触发 `cms-staging` 流水线（拉取 `draft|ready|published`）
- **发布** → 将 status 设为 `published`，触发 `cms-production`（仅 `published`）

## 角色建议

- **Editor（产品经理）**：创建/编辑，不可改 `published` 为正式发布以外的操作策略可由 Flow 限制
- **Reviewer**：可将 `ready` → `published`
- **Admin**：全权限

## 导入方式

1. 在 Directus 后台按 [`product_pages.snapshot.json`](./product_pages.snapshot.json) 建集合，或使用 Directus schema apply。
2. 本地无 Directus 时，用 [`../fixtures/`](../fixtures/) JSON 跑 codegen：`yarn cms:pull --source=fixture --env=staging`。
