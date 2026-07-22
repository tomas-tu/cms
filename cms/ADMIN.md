# Directus 管理后台（本地）

产品经理在浏览器里编辑/新增产品页。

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

| 项 | 默认值 |
|----|--------|
| 账号 | `admin@example.com` |
| 密码 | `admin123456` |
| Token（codegen） | `wiki-cms-local-dev-token` |

后台菜单已本地化为中文（Content → **产品页面**）。「产品页译文」已隐藏，请在产品页面内的「译文」中编辑中英文。若仍显示英文，执行 `yarn cms:localize` 后硬刷新页面；也可在右上角头像里把 Language 设为 **Chinese (Simplified)**。


配置见 [`cms/.env`](./.env)（可从 [`.env.example`](./.env.example) 复制）。

## 编辑页预览

1. 另开终端启动预览服务：

```powershell
yarn cms:preview
```

2. 确保已配置预览地址（`yarn cms:sync-slugs` 或 `yarn cms:bootstrap` 会自动写入）：

`http://localhost:3099/preview/{{id}}`

3. 在 Directus 打开某条 **Product Pages**，点右上角 **预览（眼睛）** 图标，即可在侧栏看到按当前字段渲染的页面。

预览会直接读 Directus 数据（含 draft），**不必**先 `cms:pull`。顶部可切换中/英；「打开 Wiki 站」需先 pull 再 `yarn serve`。

若预览框提示「该内容被屏蔽了」：

1. 确认 `cms/.env` / docker-compose 已包含 `CONTENT_SECURITY_POLICY_DIRECTIVES__FRAME_SRC`（指向 `http://localhost:3099`）
2. 重启 Directus：`yarn cms:down` 后 `yarn cms:up`（数据卷会保留）
3. 确认预览服务在跑：`yarn cms:preview`
4. 硬刷新 Directus 页面后再点眼睛图标


1. 登录 Studio → 左侧 **Content** → **Product Pages**
2. **新增**：Create Item  
   - 在 **Wiki Doc** 下拉中选择已有文档（从 `docs/` 扫描，如 `panda-series/module / panda-sense-pro`）  
   - `slug` / `category_path` 只读，由选项自动对应，不必手填  
   - 填 `status`，在 **Translations** 里各加 `zh-Hans` / `en`  
3. **保存** 后生成 Wiki：

```powershell
yarn cms:pull --env=staging --source=directus --apply
yarn build
yarn serve
```

页面路径：`/zh/docs/{category_path}/{slug}/`

文档目录有新增/改名后，同步下拉选项：

```powershell
yarn cms:sync-slugs
```

图片：在翻译里填 `hero_image_name` 等文件名，并把同名文件放到  
`docs/{category_path}/{asset_slug或slug}/img/`（演示数据复用 `panda-sense-pro` 图片）。

## 常用命令

```powershell
yarn cms:up          # 启动后台
yarn cms:bootstrap   # 建表 + 种子数据（可重复；已存在则跳过）
yarn cms:sync-slugs  # 按 docs/ 刷新 Wiki Doc 下拉选项
yarn cms:studio      # 打印登录地址与账号
yarn cms:down        # 停止容器（数据卷保留）
```

## 与流水线关系

## 产品内容原生模块

后台左侧的「产品内容」由本地 Directus Module Extension 提供。修改扩展源码后执行：

```powershell
yarn cms:extensions:build
yarn cms:down
yarn cms:up
```

扩展源码位于 `cms/extensions/directus-extension-module-product-content/`，构建产物通过 Docker Compose 挂载到 Directus 的 `/directus/extensions`。

## 与流水线关系

- 本地：改完 → `cms:pull --source=directus` → 预览  
- 联调 CI：Directus Flow 调 GitHub `repository_dispatch`（见 [`schema/webhooks.md`](./schema/webhooks.md)）
