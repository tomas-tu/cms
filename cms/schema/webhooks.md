# Directus Flow / Webhook 对接说明

## 测试环境（保存即构建）

在 Directus 创建 Flow：

- Trigger：`items.create` / `items.update` on `product_pages`
- Action：Webhook POST

```http
POST https://api.github.com/repos/<org>/<repo>/dispatches
Authorization: Bearer <GITHUB_PAT>
Accept: application/vnd.github+json

{
  "event_type": "cms-staging",
  "client_payload": { "source": "directus" }
}
```

将触发 [`.github/workflows/cms-staging.yml`](../../.github/workflows/cms-staging.yml)：拉取 `draft|ready|published` → 生成 MDX → `yarn build` → 上传 artifact（可选同步 `STAGING_OSS_BUCKET`）。

## 审核通过 → 内容 PR

监听 `product_page_translations.workflow_status` 变更为 `approved`，发送：

```json
{
  "event_type": "cms-approved",
  "client_payload": { "source": "directus" }
}
```

该事件触发 `cms-content-review.yml`，生成已审核内容、执行构建并向仓库实际默认分支 `main` 创建内容 PR。审核人合并 PR 后，才进入正式发布。

## 正式环境（main 合并后）

合并内容 PR 到 `main` 后，`cms-production.yml` 自动执行构建和 OSS / R2 部署。部署成功后，流水线把本次 `approved` 翻译记录回写为 `published` 并填写 `published_at`。

仍可通过手工 dispatch 执行紧急发布：

```json
{
  "event_type": "cms-production",
  "client_payload": { "source": "directus" }
}
```

触发 [`.github/workflows/cms-production.yml`](../../.github/workflows/cms-production.yml)：仅 `published` → codegen → build → 与现网相同的 OSS / R2 发布。

## 所需 Secrets

| Secret | 用途 |
|--------|------|
| `DIRECTUS_URL` / `DIRECTUS_TOKEN` | codegen 拉内容 |
| `OSS_*` / `R2_*` | 正式发布（沿用现有 wiki-build） |
| `STAGING_OSS_BUCKET` | 可选测试站 bucket |
| GitHub PAT | Directus → `repository_dispatch` |
