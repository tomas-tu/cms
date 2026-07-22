# CMS → MDX codegen

将 Directus（或本地 fixture）中的结构化产品页生成为 Docusaurus MDX。

## 命令

```bash
# 从 fixture 生成到 cms/out/staging（默认，不覆盖正式 docs）
yarn cms:pull --source=fixture --env=staging

# 写入真实 docs/ 与 i18n/en/（谨慎）
yarn cms:pull --source=fixture --env=staging --apply

# 正式环境：仅 status=published
yarn cms:pull --source=directus --env=prod --apply

# Directus（需环境变量）
export DIRECTUS_URL=https://cms.example.com
export DIRECTUS_TOKEN=...
yarn cms:pull --source=directus --env=staging --apply
```

## 环境过滤

| `--env` | 包含的 status |
|---------|----------------|
| `staging` | `draft`, `ready`, `published` |
| `prod` | 仅 `published` |

## 目录

- [`types.ts`](./types.ts) — 内容模型
- [`render.ts`](./render.ts) — MDX 模板渲染（对齐 ImageView / 规格表 / admonition）
- [`source.ts`](./source.ts) — fixture / Directus 数据源
- [`index.ts`](./index.ts) — CLI 入口
