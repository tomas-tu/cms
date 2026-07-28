# Wiki CMS

CMS 驱动的产品说明书工作流：在 Directus 编辑 → 当前页 Wiki 预览 → 按钮向公开 Wiki 仓开 PR。

## 结构

| 路径                       | 角色                                                 |
| -------------------------- | ---------------------------------------------------- |
| [`cms/`](./cms)            | Directus、extensions、schema、codegen / preview 工具 |
| [`wiki/`](./wiki)          | 本仓 Docusaurus **预览站**（非对外真相源）           |
| 公开仓 `tomas-tu/btt-wiki` | 开源 / 正式 Wiki；内容经 PR 合入                     |

## 本地

### 要求

- Node.js >= 24、Yarn Berry（仓库已含 `packageManager`）
- Docker Desktop（跑 Directus）

### 安装

```powershell
yarn install
```

### 启动 CMS

```powershell
yarn cms:up
yarn cms:bootstrap
# http://localhost:8055  admin@example.com / admin123456
```

### 当前页预览

```powershell
yarn cms:preview
# 编辑器内点「当前页预览」→ http://localhost:3099/preview/<pageId>
```

### 可选：整站预览壳

```powershell
yarn wiki:start
# http://localhost:3000/zh/
```

### 代码格式（提交前自动）

```powershell
yarn format          # 手动格式化
yarn format:check    # CI / 本地检查
```

`git commit` 时会通过 husky + lint-staged 对暂存文件跑 Prettier。

### 生成 MDX 到本仓 `wiki/`

```powershell
yarn cms:pull --env=staging --source=directus --apply
```

## 发布（1B + 2B）

1. 审核通过后，在 CMS 点 **提交 Wiki PR**
2. Actions [`cms-wiki-pr`](./.github/workflows/cms-wiki-pr.yml) 向 `tomas-tu/btt-wiki` 开 PR
3. 合并后 Wiki 仓通知本仓 → [`cms-mark-published`](./.github/workflows/cms-mark-published.yml)

说明：[`cms/ADMIN.md`](./cms/ADMIN.md)、[`cms/schema/webhooks.md`](./cms/schema/webhooks.md)。
