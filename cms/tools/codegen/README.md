# cms-codegen

从 Directus / fixture 生成产品页 MDX。

```bash
# 预览输出到 cms/out（默认）
yarn cms:pull --env=staging --source=fixture

# 写入本仓预览树 wiki/docs 与 wiki/i18n（谨慎）
yarn cms:pull --env=staging --source=directus --apply

# 正式：仅 approved/published 翻译
yarn cms:pull --env=prod --source=directus --apply --slug panda-sense-pro
```

`--apply` 目标为仓库内的 `wiki/`（本地预览），公开站内容通过 `cms-wiki-pr` 工作流映射进 `tomas-tu/btt-wiki`。
