<template>
  <private-view title="模板管理">
    <template #headline><span>Content Studio</span></template>
    <template #navigation
      ><div class="tm-nav">
        <button @click="back"><v-icon name="arrow_back" />返回产品列表</button
        ><button @click="openMenu">
          <v-icon name="account_tree" />菜单管理</button
        ><button class="active">
          <v-icon name="dashboard_customize" />模板管理
        </button>
        <div class="tm-help">
          <v-icon name="info" /><span
            ><b>模板变量</b>在标题位置使用 <code v-pre>{{ title }}</code
            >，创建页面时会替换成产品名称。</span
          >
        </div>
      </div></template
    >
    <template #actions
      ><v-button secondary @click="load"
        ><v-icon name="refresh" left />刷新</v-button
      ><v-button @click="create"
        ><v-icon name="add" left />新增模板</v-button
      ></template
    >
    <main class="tm-page">
      <p>
        管理新增产品页面时可选择的内容模板。修改模板不会影响已经创建的页面。
      </p>
      <v-notice v-if="error" type="danger">{{ error }}</v-notice>
      <div v-if="loading" class="tm-empty">
        <v-progress-circular indeterminate /> 正在加载模板…
      </div>
      <div v-else-if="!templates.length" class="tm-empty">
        暂无模板，请点击“新增模板”。
      </div>
      <div v-else class="tm-grid">
        <article v-for="item in templates" :key="item.id">
          <header>
            <v-icon name="dashboard_customize" /><span
              ><b>{{ item.name }}</b
              ><small>{{ item.status ? "已启用" : "已停用" }}</small></span
            >
          </header>
          <p>{{ item.description || "暂无说明" }}</p>
          <a
            v-if="item.source_url"
            :href="item.source_url"
            target="_blank"
            rel="noopener"
            >参考页面 ↗</a
          >
          <footer>
            <button @click="preview(item)"><v-icon name="preview" />预览</button
            ><button @click="edit(item)"><v-icon name="edit" />修改</button
            ><button class="danger" @click="remove(item)">
              <v-icon name="delete" />删除
            </button>
          </footer>
        </article>
      </div>
    </main>
    <div v-if="showForm" class="tm-modal" @click.self="showForm = false">
      <div class="tm-form">
        <header>
          <h2>{{ form.id ? "修改模板" : "新增模板" }}</h2>
          <div class="tm-form-header-actions">
            <v-button secondary small @click="showForm = false">取消</v-button>
            <v-button small :loading="saving" @click="save">保存模板</v-button>
            <button
              class="tm-modal-close"
              aria-label="关闭"
              @click="showForm = false"
            >
              ×
            </button>
          </div>
        </header>
        <label
          >模板名称 <em>*</em
          ><input v-model="form.name" placeholder="例如：硬件安装说明" /></label
        ><label>模板说明<textarea v-model="form.description" rows="2" /></label
        ><label
          >参考页面 URL
          <div class="tm-url-input">
            <input
              v-model="form.source_url"
              placeholder="http://domain:port/zh/docs/..."
              @blur="generateFromUrl(false)"
            />
            <v-button
              secondary
              :loading="generating"
              :disabled="!form.source_url.trim()"
              @click="generateFromUrl(true)"
              >根据 URL 生成</v-button
            >
          </div>
          <small
            >输入完整 Wiki 页面地址，例如
            http://domain:port/zh/docs/...；domain:port 由部署环境的
            CMS_WIKI_BASE_URL 配置。</small
          >
        </label>
        <v-notice v-if="generateMessage" :type="generateMessage.type">
          {{ generateMessage.text }}
        </v-notice>
        <label
          >中文模板 HTML <em>*</em
          ><textarea
            v-model="form.content_html"
            rows="12"
            placeholder="<h1>{{title}}</h1>"
          /></label
        ><label
          >英文模板 HTML<textarea
            v-model="form.content_html_en"
            rows="8"
          /></label
        ><label class="tm-check"
          ><input v-model="form.status" type="checkbox" />
          在新增页面时启用</label
        >
      </div>
    </div>
    <div v-if="previewItem" class="tm-modal" @click.self="previewItem = null">
      <div class="tm-preview">
        <header>
          <div>
            <h2>{{ previewItem.name }}</h2>
            <p>模板预览（示例产品名称）</p>
          </div>
          <button @click="previewItem = null">×</button>
        </header>
        <article v-html="previewHtml"></article>
      </div>
    </div>
    <div v-if="notice" class="tm-toast">{{ notice }}</div>
  </private-view>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useApi } from "@directus/extensions-sdk";
const DEFAULT_WIKI_ORIGIN = "https://wiki.bq3d.com";
type Template = {
  id: number;
  name: string;
  description?: string;
  source_url?: string;
  content_html: string;
  content_html_en?: string;
  status: boolean;
  sort: number;
};
const api = useApi(),
  templates = ref<Template[]>([]),
  loading = ref(false),
  saving = ref(false),
  generating = ref(false),
  generateMessage = ref<{ type: string; text: string } | null>(null),
  error = ref(""),
  notice = ref(""),
  showForm = ref(false),
  previewItem = ref<Template | null>(null);
const empty = () => ({
  id: 0,
  name: "",
  description: "",
  source_url: "",
  content_html:
    "<h1>{{title}}</h1>\n<h2>产品简介</h2>\n<p>请填写产品介绍。</p>",
  content_html_en:
    "<h1>{{title}}</h1>\n<h2>Introduction</h2>\n<p>Add the product introduction.</p>",
  status: true,
  sort: templates.value.length + 1,
});
const form = ref<Template>(empty());
function resolvePreviewAssets(content: string, sourceUrl?: string) {
  let wikiOrigin = DEFAULT_WIKI_ORIGIN;
  try {
    if (sourceUrl) wikiOrigin = new URL(sourceUrl).origin;
    else if (["localhost", "127.0.0.1"].includes(window.location.hostname))
      wikiOrigin = "http://localhost:3000";
  } catch {
    // Keep the production Wiki fallback for an incomplete URL.
  }
  const template = document.createElement("template");
  template.innerHTML = content;
  template.content.querySelectorAll("img").forEach((image) => {
    const source = image.getAttribute("src") || "";
    if (/^\/(?:zh|en)\/assets\//.test(source)) {
      image.setAttribute("src", `${wikiOrigin}${source}`);
      return;
    }
    try {
      const url = new URL(source);
      if (/^\/(?:zh|en)\/assets\//.test(url.pathname))
        image.setAttribute("src", `${wikiOrigin}${url.pathname}${url.search}`);
    } catch {
      // Ignore non-URL values; the browser will render them as supplied.
    }
  });
  return template.innerHTML;
}
const previewHtml = computed(() =>
  resolvePreviewAssets(
    (previewItem.value?.content_html || "").replaceAll(
      "{{title}}",
      "示例产品名称",
    ),
    previewItem.value?.source_url,
  ),
);
async function load() {
  loading.value = true;
  error.value = "";
  try {
    const response = await api.get("/items/product_content_templates", {
      params: { fields: "*", sort: "sort,name", limit: -1 },
    });
    templates.value = response.data.data || [];
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "模板加载失败";
  } finally {
    loading.value = false;
  }
}
function create() {
  form.value = empty();
  generateMessage.value = null;
  showForm.value = true;
}
function edit(item: Template) {
  form.value = { ...item };
  generateMessage.value = null;
  showForm.value = true;
}
function preview(item: Template) {
  previewItem.value = item;
}
async function generateFromUrl(force: boolean) {
  const sourceUrl = form.value.source_url?.trim();
  if (!sourceUrl || generating.value) return;
  if (!force && form.value.id && form.value.content_html.trim()) return;
  generating.value = true;
  generateMessage.value = null;
  try {
    const response = await api.post("/product-release/template-from-url", {
      url: sourceUrl,
    });
    const result = response.data.data;
    if (result.content_html) form.value.content_html = result.content_html;
    if (result.content_html_en)
      form.value.content_html_en = result.content_html_en;
    const warnings: string[] = result.warnings || [];
    generateMessage.value = warnings.length
      ? { type: "warning", text: `模板已生成；${warnings.join("；")}` }
      : {
          type: "success",
          text: "已根据 URL 生成中文和英文模板，请预览确认后保存。",
        };
  } catch (e: any) {
    generateMessage.value = {
      type: "danger",
      text:
        e?.response?.data?.message ||
        e?.response?.data?.errors?.[0]?.message ||
        e?.message ||
        "根据 URL 生成模板失败",
    };
  } finally {
    generating.value = false;
  }
}
async function save() {
  if (!form.value.name.trim() || !form.value.content_html.trim()) {
    error.value = "请填写模板名称和中文模板 HTML";
    return;
  }
  saving.value = true;
  error.value = "";
  try {
    const payload = {
      name: form.value.name.trim(),
      description: form.value.description,
      source_url: form.value.source_url,
      content_html: form.value.content_html,
      content_html_en: form.value.content_html_en,
      status: form.value.status,
      sort: form.value.sort,
    };
    if (form.value.id)
      await api.patch(
        `/items/product_content_templates/${form.value.id}`,
        payload,
      );
    else await api.post("/items/product_content_templates", payload);
    showForm.value = false;
    notice.value = "模板已保存";
    window.setTimeout(() => (notice.value = ""), 2500);
    await load();
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "模板保存失败";
  } finally {
    saving.value = false;
  }
}
async function remove(item: Template) {
  if (
    !window.confirm(
      `确认删除模板“${item.name}”？\n\n已经使用此模板创建的页面不会受影响。`,
    )
  )
    return;
  try {
    await api.delete(`/items/product_content_templates/${item.id}`);
    templates.value = templates.value.filter((value) => value.id !== item.id);
    notice.value = "模板已删除";
    window.setTimeout(() => (notice.value = ""), 2500);
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "删除失败";
  }
}
function back() {
  window.location.href = "/admin/product-content";
}
function openMenu() {
  window.location.href = "/admin/product-content/menu";
}
onMounted(load);
</script>
<style>
.tm-page {
  padding: 0 var(--content-padding) 60px;
}
.tm-page > p {
  margin: 0 0 18px;
  color: var(--theme--foreground-subdued);
}
.tm-empty {
  padding: 50px;
  text-align: center;
  color: var(--theme--foreground-subdued);
}
.tm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 15px;
}
.tm-grid article {
  display: flex;
  min-height: 210px;
  flex-direction: column;
  padding: 18px;
  border: 1px solid var(--theme--border-color);
  border-radius: 8px;
  background: var(--theme--background);
}
.tm-grid article > header {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm-grid article > header > .v-icon {
  color: var(--theme--primary);
}
.tm-grid header span {
  display: flex;
  flex-direction: column;
}
.tm-grid header small {
  margin-top: 3px;
  color: #3b9652;
}
.tm-grid article > p {
  color: var(--theme--foreground-subdued);
}
.tm-grid article > a {
  color: var(--theme--primary);
}
.tm-grid article > footer {
  display: flex;
  gap: 6px;
  margin-top: auto;
}
.tm-grid footer button {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 7px 10px;
  border: 1px solid var(--theme--border-color);
  border-radius: 5px;
  background: var(--theme--background);
  color: var(--theme--foreground);
  cursor: pointer;
}
.tm-grid footer button.danger {
  color: #c43c4c;
}
.tm-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 20px;
  background: #0009;
}
.tm-modal > div {
  width: min(850px, 100%);
  max-height: 90vh;
  overflow: auto;
  padding: 22px;
  border-radius: 9px;
  background: var(--theme--background);
}
.tm-modal header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.tm-modal h2 {
  margin: 0;
}
.tm-modal header > button,
.tm-modal-close {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 24px;
}
.tm-form-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm-form-header-actions .tm-modal-close {
  margin-left: 2px;
  cursor: pointer;
}
.tm-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 14px 0;
  font-weight: 700;
}
.tm-form input,
.tm-form textarea {
  padding: 9px 11px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
  color: var(--theme--foreground);
  font: inherit;
}
.tm-url-input {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}
.tm-url-input input {
  min-width: 0;
}
.tm-form label > small {
  color: var(--theme--foreground-subdued);
  font-size: 12px;
  font-weight: 400;
}
.tm-form textarea {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
}
.tm-form em {
  color: #c43c4c;
}
.tm-form label.tm-check {
  flex-direction: row;
  align-items: center;
}
.tm-preview header p {
  margin: 4px 0;
  color: var(--theme--foreground-subdued);
}
.tm-preview article {
  margin-top: 18px;
  padding: 35px;
  border: 1px solid var(--theme--border-color);
  background: #f5f5f7;
  color: #1c1e21;
}
.tm-preview article img {
  max-width: 100%;
  height: auto;
}
.tm-preview article table {
  width: 100%;
  border-collapse: collapse;
}
.tm-preview article td,
.tm-preview article th {
  padding: 8px;
  border: 1px solid #d1d5db;
}
.tm-toast {
  position: fixed;
  top: 70px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 18px;
  border: 1px solid #35954d;
  border-radius: 6px;
  background: var(--theme--background);
  color: #35954d;
}
.tm-nav {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  padding: 12px;
}
.tm-nav > button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--theme--foreground);
  cursor: pointer;
}
.tm-nav > button.active {
  background: var(--theme--background-normal);
  color: var(--theme--primary);
  font-weight: 700;
}
.tm-help {
  display: flex;
  gap: 8px;
  margin: auto 5px 8px;
  padding: 11px;
  border-radius: 6px;
  background: var(--theme--background-normal);
  color: var(--theme--foreground-subdued);
}
.tm-help span {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11px;
}
.tm-help b {
  color: var(--theme--foreground);
}
</style>
