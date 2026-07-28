<template>
  <private-view :title="title || '产品内容编辑'">
    <template #headline><span>产品页面 / 内容编辑</span></template>
    <template #navigation>
      <div class="pe-nav">
        <button class="pe-nav-back" @click="back">
          <v-icon name="arrow_back" />返回产品列表
        </button>
        <button @click="openMenu">
          <v-icon name="account_tree" />菜单管理
        </button>
        <button @click="openTemplates">
          <v-icon name="dashboard_customize" />模板管理
        </button>
        <div class="pe-nav-product">
          <v-icon name="description" />
          <div>
            <b>{{ title || "产品内容" }}</b
            ><small>{{ language === "en" ? "English" : "简体中文" }}</small>
          </div>
        </div>
        <div class="pe-nav-section">
          <b>当前状态</b
          ><span :class="['pe-workflow', workflowStatus]">{{
            workflowLabel[workflowStatus]
          }}</span>
        </div>
        <div class="pe-nav-steps">
          <b>内容流程</b
          ><span
            :class="{
              done: [
                'draft',
                'pending_review',
                'rejected',
                'approved',
                'published',
              ].includes(workflowStatus),
            }"
            ><i>1</i>编辑并保存</span
          ><span
            :class="{
              done: [
                'pending_review',
                'rejected',
                'approved',
                'published',
              ].includes(workflowStatus),
            }"
            ><i>2</i>待审核</span
          ><span
            :class="{
              done:
                hasPreviewed ||
                ['approved', 'published'].includes(workflowStatus),
            }"
            ><i>3</i>当前页预览</span
          ><span
            :class="{
              done: ['approved', 'published'].includes(workflowStatus),
            }"
            ><i>4</i>审核通过</span
          ><span :class="{ done: workflowStatus === 'published' }"
            ><i>5</i>提交 Wiki PR</span
          >
        </div>
        <button class="pe-nav-preview" @click="openFullPreview">
          <v-icon name="preview" />打开当前页预览
        </button>
      </div>
    </template>
    <template #actions>
      <v-button secondary @click="back"
        ><v-icon name="arrow_back" left />返回列表</v-button
      >
      <v-button secondary @click="openTemplateSwitchDialog"
        ><v-icon name="dashboard_customize" left />切换模板</v-button
      >
      <v-button
        secondary
        @click="
          showHistory = true;
          loadHistory();
        "
        ><v-icon name="history" left />修改记录</v-button
      >
      <v-button
        v-if="workflowStatus === 'draft'"
        secondary
        @click="changeWorkflow('pending_review')"
        >已编辑完成</v-button
      >
      <v-button
        v-if="workflowStatus === 'rejected'"
        secondary
        @click="changeWorkflow('pending_review')"
        >重新提交审核</v-button
      >
      <v-button
        v-if="workflowStatus === 'pending_review'"
        secondary
        @click="showReject = true"
        ><v-icon name="cancel" left />驳回</v-button
      >
      <v-button
        v-if="workflowStatus === 'pending_review'"
        secondary
        @click="approve"
        >审核通过</v-button
      >
      <v-button secondary @click="openFullPreview"
        ><v-icon name="preview" left />当前页预览</v-button
      >
      <v-button
        v-if="workflowStatus === 'approved'"
        :loading="releasing"
        @click="openPublishConfirm"
        ><v-icon name="merge" left />提交 Wiki PR</v-button
      >
      <v-button
        v-if="workflowStatus === 'published'"
        secondary
        :loading="releasing"
        @click="rollback"
        ><v-icon name="undo" left />回滚上一版本</v-button
      >
      <v-button :loading="saving" @click="save"
        ><v-icon name="save" left />保存到 CMS</v-button
      >
    </template>

    <div class="pe-statusbar">
      <span :class="['pe-dot', { saved: !dirty }]" />{{
        dirty ? "有未保存更改" : "所有更改已保存"
      }}<b :class="['pe-workflow', workflowStatus]">{{
        workflowLabel[workflowStatus]
      }}</b
      ><span>{{ language === "en" ? "English" : "简体中文" }}</span>
    </div>
    <v-notice v-if="error" type="danger" class="pe-notice">{{
      error
    }}</v-notice>
    <div class="pe-shell" :style="{ '--left': leftWidth + '%' }">
      <section class="pe-pane pe-edit">
        <header><b>编辑内容</b><small>所见即所得编辑</small></header>
        <div class="pe-toolbar" @mousedown="rememberRange">
          <select @change="format(($event.target as HTMLSelectElement).value)">
            <option value="p">正文</option>
            <option value="h1">标题 1</option>
            <option value="h2">标题 2</option>
            <option value="h3">标题 3</option>
          </select>
          <button @click="command('bold')"><b>B</b></button
          ><button @click="command('italic')"><i>I</i></button
          ><button @click="command('underline')"><u>U</u></button>
          <button title="无序列表" @click="command('insertUnorderedList')">
            • 列表</button
          ><button title="有序列表" @click="command('insertOrderedList')">
            1. 列表
          </button>
          <button @click="fileInput?.click()">
            <v-icon name="image" /> 图片</button
          ><button @click="createLink"><v-icon name="link" /> 链接</button>
          <button @click="command('undo')">↶</button
          ><button @click="command('redo')">↷</button>
          <input
            ref="fileInput"
            hidden
            type="file"
            accept="image/*"
            multiple
            @change="uploadImages"
          />
        </div>
        <div ref="editScroll" class="pe-scroll" @scroll="syncScroll">
          <div
            ref="editor"
            class="pe-document"
            contenteditable="true"
            @input="sync"
            @keyup="rememberRange"
            @mouseup="rememberRange"
            @click="selectElement"
            @dragstart="dragStart"
            @dragend="dragged = null"
            @dragover.prevent
            @drop="drop"
          ></div>
        </div>
        <div v-if="selectedImage" class="pe-tools">
          <b>图片设置</b
          ><label
            >宽度
            <input
              type="range"
              min="20"
              max="100"
              v-model="imageWidth"
              @input="resizeImage"
            />
            {{ imageWidth }}%</label
          >
          <button @click="replaceInput?.click()">替换</button
          ><input
            ref="replaceInput"
            hidden
            type="file"
            accept="image/*"
            @change="replaceImage"
          />
          <button @click="alignImage('left')">左对齐</button
          ><button @click="alignImage('center')">居中</button
          ><button @click="alignImage('right')">右对齐</button
          ><button class="danger" @click="deleteImage">删除</button
          ><button @click="selectedImage = null">×</button>
        </div>
        <div v-if="selectedLink" class="pe-tools pe-link-tools">
          <b>链接设置</b
          ><label>文字<input v-model="linkText" @input="updateLink" /></label
          ><label>地址<input v-model="linkUrl" @input="updateLink" /></label
          ><button @click="testLink">测试 ↗</button
          ><button class="danger" @click="unlink">解除</button
          ><button @click="selectedLink = null">×</button>
        </div>
        <div v-if="selectedCell" class="pe-tools">
          <b>表格行</b
          ><label
            >背景色<input
              type="color"
              @input="
                colorRow(($event.target as HTMLInputElement).value)
              " /></label
          ><button @click="colorRow('')">清除颜色</button
          ><button @click="addRow('before')">＋ 上方一行</button
          ><button @click="addRow('after')">＋ 下方一行</button
          ><button class="danger" @click="deleteRow">删除行</button
          ><button @click="selectedCell = null">×</button>
        </div>
      </section>
      <div class="pe-resizer" @pointerdown="startResize"><span>⋮</span></div>
      <section class="pe-pane pe-preview">
        <header>
          <div><b>实时预览</b><small>与 Wiki 正式页面样式一致</small></div>
          <i>● 实时</i>
        </header>
        <div class="pe-wiki-shell">
          <main ref="previewScroll" class="pe-preview-scroll">
            <nav>主页 › Panda Series › Module › {{ title }}</nav>
            <article v-html="html" />
          </main>
        </div>
      </section>
    </div>

    <div
      v-if="showTemplateSwitch"
      class="pe-modal"
      @click.self="closeTemplateSwitchDialog"
    >
      <div class="pe-template-switch">
        <header>
          <div>
            <h2>切换内容模板</h2>
            <p>请选择要应用到当前语言内容的模板。</p>
          </div>
          <button @click="closeTemplateSwitchDialog">×</button>
        </header>
        <v-notice type="warning">
          切换模板后，当前编辑区的原有内容会被完整覆盖且无法自动恢复，请谨慎操作。
        </v-notice>
        <label>
          内容模板
          <select
            v-model="selectedTemplateId"
            @change="templateSwitchPending = false"
          >
            <option value="" disabled>请选择模板</option>
            <option
              v-for="template in templates"
              :key="template.id"
              :value="String(template.id)"
            >
              {{ template.name }}
            </option>
          </select>
        </label>
        <p v-if="selectedSwitchTemplate" class="pe-template-description">
          {{ selectedSwitchTemplate.description || "暂无模板说明" }}
        </p>
        <div v-if="templateSwitchPending" class="pe-inline-confirm">
          <v-icon name="warning" />
          <div>
            <b>最后确认：覆盖后当前编辑内容将被替换</b>
            <span
              >模板只会先应用到编辑区，检查无误后仍需点击页面顶部“保存”。</span
            >
          </div>
        </div>
        <footer v-if="!templateSwitchPending">
          <v-button secondary @click="closeTemplateSwitchDialog">取消</v-button>
          <v-button
            :disabled="!selectedTemplateId"
            @click="templateSwitchPending = true"
          >
            下一步：确认覆盖
          </v-button>
        </footer>
        <footer v-else>
          <v-button secondary @click="templateSwitchPending = false"
            >返回选择</v-button
          >
          <v-button @click="confirmTemplateSwitch">确认覆盖并应用</v-button>
        </footer>
      </div>
    </div>
    <div v-if="showHistory" class="pe-modal" @click.self="showHistory = false">
      <div>
        <header>
          <h2>修改记录</h2>
          <button @click="showHistory = false">×</button>
        </header>
        <p v-if="!history.length">暂无修改记录</p>
        <div v-for="item in history" :key="item.id" class="pe-history">
          <b>{{ item.action === "update" ? "更新内容" : item.action }}</b
          ><span>{{ userName(item.user) }}</span
          ><time>{{ new Date(item.timestamp).toLocaleString("zh-CN") }}</time>
        </div>
      </div>
    </div>
    <div v-if="showReject" class="pe-modal" @click.self="showReject = false">
      <div class="pe-reject-dialog">
        <header>
          <div>
            <h2>驳回内容</h2>
            <p>请说明需要修改的问题，编辑人员将看到该原因。</p>
          </div>
          <button @click="showReject = false">×</button>
        </header>
        <label
          >驳回原因 <em>*</em
          ><textarea
            v-model="rejectReason"
            rows="5"
            placeholder="例如：产品尺寸数据需要再次确认"
          ></textarea>
        </label>
        <footer>
          <v-button secondary @click="showReject = false">取消</v-button
          ><v-button :loading="rejecting" @click="confirmReject"
            >确认驳回</v-button
          >
        </footer>
      </div>
    </div>
    <div
      v-if="showPublishConfirm"
      class="pe-modal"
      @click.self="!releasing && (showPublishConfirm = false)"
    >
      <div class="pe-confirm-dialog">
        <header>
          <div>
            <h2>提交 Wiki 合并请求</h2>
            <p>确认后将向 Wiki 仓库创建 PR，不会立刻覆盖正式站。</p>
          </div>
          <button :disabled="releasing" @click="showPublishConfirm = false">
            ×
          </button>
        </header>
        <div class="pe-confirm-body">
          <div class="pe-confirm-icon">
            <v-icon name="merge" />
          </div>
          <div>
            <b>确认向 Wiki 仓库提交合并请求？</b>
            <p>
              将生成当前「审核通过」内容的
              PR；合并 PR 后才会正式发布，并把状态回写为「已发布」。
            </p>
          </div>
        </div>
        <ul class="pe-confirm-points">
          <li>仅提交已审核通过的页面内容</li>
          <li>可在 GitHub 中继续审阅与合并</li>
          <li>合并成功后 CMS 状态自动变为已发布</li>
        </ul>
        <footer>
          <v-button
            secondary
            :disabled="releasing"
            @click="showPublishConfirm = false"
            >取消</v-button
          >
          <v-button :loading="releasing" @click="publish">确认提交</v-button>
        </footer>
      </div>
    </div>
    <div v-if="notice" :class="['pe-toast', notice.type]">
      {{ notice.text }}
    </div>
  </private-view>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { useApi } from "@directus/extensions-sdk";

const api = useApi();
type ContentTemplate = {
  id: number;
  name: string;
  description?: string;
  content_html: string;
  content_html_en?: string;
};
const WIKI_ORIGIN = "http://localhost:3000";
const id = decodeURIComponent(
  window.location.pathname.split("/").filter(Boolean).at(-1) || "",
);
const editor = ref<HTMLElement | null>(null),
  editScroll = ref<HTMLElement | null>(null),
  previewScroll = ref<HTMLElement | null>(null),
  fileInput = ref<HTMLInputElement | null>(null),
  replaceInput = ref<HTMLInputElement | null>(null);
const title = ref(""),
  language = ref("zh-Hans"),
  pageId = ref(""),
  html = ref(""),
  dirty = ref(false),
  saving = ref(false),
  releasing = ref(false),
  error = ref(""),
  workflowStatus = ref("editing"),
  leftWidth = ref(50),
  notice = ref<{ type: string; text: string } | null>(null);
const selectedImage = ref<HTMLImageElement | null>(null),
  selectedLink = ref<HTMLAnchorElement | null>(null),
  selectedCell = ref<HTMLTableCellElement | null>(null),
  imageWidth = ref(60),
  linkText = ref(""),
  linkUrl = ref(""),
  dragged = ref<HTMLImageElement | null>(null),
  savedRange = ref<Range | null>(null);
const showHistory = ref(false),
  history = ref<any[]>([]),
  templates = ref<ContentTemplate[]>([]),
  showTemplateSwitch = ref(false),
  selectedTemplateId = ref(""),
  templateSwitchPending = ref(false),
  showReject = ref(false),
  rejectReason = ref(""),
  rejecting = ref(false),
  showPublishConfirm = ref(false),
  hasPreviewed = ref(sessionStorage.getItem(`product-previewed:${id}`) === "1");
const selectedSwitchTemplate = computed(() =>
  templates.value.find(
    (template) => String(template.id) === selectedTemplateId.value,
  ),
);
const workflowLabel: Record<string, string> = {
  editing: "编辑中",
  draft: "草稿",
  pending_review: "待审核",
  rejected: "已驳回",
  approved: "审核通过",
  published: "已发布",
};
const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[c] || c,
  );
const fromFields = (item: any) =>
  `<h1>${escapeHtml(item.title)}</h1><h2>${item.languages_code === "en" ? "Introduction" : "产品简介"}</h2><p>${escapeHtml(item.introduction || "")}</p><h2>${item.languages_code === "en" ? "Specifications" : "技术规格"}</h2><table><thead><tr><th>${escapeHtml(item.title)}</th><th>${item.languages_code === "en" ? "Specification" : "规格"}</th></tr></thead><tbody>${(item.specs || []).map((r: any) => `<tr><td>${escapeHtml(r.label)}</td><td>${escapeHtml(r.value)}</td></tr>`).join("")}</tbody></table><h2>${item.languages_code === "en" ? "Features" : "产品特点"}</h2><ul>${(item.features || []).map((x: string) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`;

onMounted(load);
function resolveWikiAssets(content: string) {
  const template = document.createElement("template");
  template.innerHTML = content;
  template.content.querySelectorAll("img").forEach((img) => {
    let src = img.getAttribute("src") || "";
    // Default-locale hashed files live under /zh/assets; /en/assets often 404s.
    src = src.replace(/\/en\/assets\//g, "/zh/assets/");
    if (/^\/zh\/assets\//.test(src))
      img.setAttribute("src", `${WIKI_ORIGIN}${src}`);
    else if (
      src.startsWith("http://localhost:8055/zh/assets/") ||
      src.startsWith("http://localhost:8055/en/assets/")
    ) {
      const url = new URL(src.replace("/en/assets/", "/zh/assets/"));
      img.setAttribute("src", `${WIKI_ORIGIN}${url.pathname}${url.search}`);
    } else if (src.includes("/en/assets/") || src.includes("/zh/assets/")) {
      img.setAttribute("src", src.replace(/\/en\/assets\//g, "/zh/assets/"));
    } else {
      img.setAttribute("src", src);
    }
  });
  return template.innerHTML;
}
function htmlForStorage() {
  const template = document.createElement("template");
  template.innerHTML = editor.value?.innerHTML || "";
  template.content.querySelectorAll("img").forEach((img) => {
    let src = img.getAttribute("src") || "";
    src = src.replace(/\/en\/assets\//g, "/zh/assets/");
    if (
      src.startsWith(`${WIKI_ORIGIN}/zh/assets/`) ||
      src.startsWith(`${WIKI_ORIGIN}/en/assets/`)
    ) {
      const url = new URL(src.replace("/en/assets/", "/zh/assets/"));
      img.setAttribute("src", `${url.pathname}${url.search}`);
    } else if (/^https?:\/\//.test(src) && src.includes("/zh/assets/")) {
      const url = new URL(src);
      img.setAttribute("src", `${url.pathname}${url.search}`);
    } else {
      img.setAttribute("src", src);
    }
  });
  return template.innerHTML;
}
async function load() {
  try {
    const response = await api.get(`/items/product_page_translations/${id}`, {
      params: { fields: "*" },
    });
    const item = response.data.data;
    try {
      const templateResponse = await api.get(
        "/items/product_content_templates",
        {
          params: {
            fields: "id,name,description,content_html,content_html_en",
            "filter[status][_eq]": true,
            sort: "sort,name",
            limit: -1,
          },
        },
      );
      templates.value = templateResponse.data.data || [];
    } catch {
      templates.value = [];
    }
    title.value = item.title || "产品内容编辑";
    language.value = item.languages_code;
    pageId.value =
      typeof item.product_pages_id === "object"
        ? item.product_pages_id.id
        : item.product_pages_id;
    workflowStatus.value = item.workflow_status || "editing";
    html.value = resolveWikiAssets(item.editor_html || fromFields(item));
    await hydrateEditor();
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "内容加载失败";
  }
}
async function hydrateEditor() {
  await nextTick();
  if (editor.value) {
    editor.value.innerHTML = html.value;
    return;
  }
  requestAnimationFrame(() => {
    if (editor.value) editor.value.innerHTML = html.value;
  });
}
async function confirmTemplateSwitch() {
  const template = selectedSwitchTemplate.value;
  if (!template) return;
  const source =
    language.value === "en"
      ? template.content_html_en || template.content_html
      : template.content_html;
  html.value = resolveWikiAssets(
    source.replaceAll("{{title}}", escapeHtml(title.value)),
  );
  await hydrateEditor();
  dirty.value = true;
  hasPreviewed.value = false;
  sessionStorage.removeItem(`product-previewed:${id}`);
  closeTemplateSwitchDialog();
  selectedImage.value = null;
  selectedLink.value = null;
  selectedCell.value = null;
  toast("success", "模板已应用，请检查内容后点击保存");
}
function openTemplateSwitchDialog() {
  selectedTemplateId.value = "";
  templateSwitchPending.value = false;
  showTemplateSwitch.value = true;
}
function closeTemplateSwitchDialog() {
  showTemplateSwitch.value = false;
  selectedTemplateId.value = "";
  templateSwitchPending.value = false;
}
function back() {
  window.location.href = "/admin/product-content";
}
function openMenu() {
  window.location.href = "/admin/product-content/menu";
}
function openTemplates() {
  window.location.href = "/admin/product-content/templates";
}
function sync() {
  html.value = editor.value?.innerHTML || "";
  dirty.value = true;
  hasPreviewed.value = false;
  sessionStorage.removeItem(`product-previewed:${id}`);
}
function rememberRange() {
  const selection = window.getSelection();
  if (selection?.rangeCount && editor.value?.contains(selection.anchorNode))
    savedRange.value = selection.getRangeAt(0).cloneRange();
}
function restoreRange() {
  editor.value?.focus();
  if (savedRange.value) {
    const s = window.getSelection();
    s?.removeAllRanges();
    s?.addRange(savedRange.value);
  }
}
function command(name: string, value?: string) {
  restoreRange();
  document.execCommand(name, false, value);
  sync();
}
function format(tag: string) {
  command("formatBlock", tag);
}
function createLink() {
  restoreRange();
  const url = window.prompt("请输入链接地址", "https://");
  if (url) command("createLink", url);
}
function selectElement(event: MouseEvent) {
  const target = event.target;
  if (target instanceof HTMLImageElement) {
    selectedImage.value = target;
    imageWidth.value = parseInt(target.style.width) || 100;
    selectedLink.value = null;
    selectedCell.value = null;
    return;
  }
  const link = target instanceof Element ? target.closest("a") : null;
  if (link instanceof HTMLAnchorElement) {
    event.preventDefault();
    selectedLink.value = link;
    linkText.value = link.textContent || "";
    linkUrl.value = link.getAttribute("href") || "";
    selectedImage.value = null;
    selectedCell.value = null;
    return;
  }
  const cell = target instanceof Element ? target.closest("td,th") : null;
  if (cell instanceof HTMLTableCellElement) {
    selectedCell.value = cell;
    selectedImage.value = null;
    selectedLink.value = null;
    return;
  }
  selectedImage.value = null;
  selectedLink.value = null;
  selectedCell.value = null;
}
function fileToImage(file: File, replace?: HTMLImageElement) {
  if (!file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = replace || document.createElement("img");
    img.src = String(reader.result);
    img.alt = file.name.replace(/\.[^.]+$/, "");
    img.dataset.name = file.name;
    img.draggable = true;
    if (!replace) {
      img.style.width = "60%";
      if (
        savedRange.value &&
        editor.value?.contains(savedRange.value.commonAncestorContainer)
      )
        savedRange.value.insertNode(img);
      else editor.value?.append(img);
      img.after(document.createElement("p"));
    }
    selectedImage.value = img;
    imageWidth.value = parseInt(img.style.width) || 60;
    sync();
  };
  reader.readAsDataURL(file);
}
function uploadImages(event: Event) {
  Array.from((event.target as HTMLInputElement).files || []).forEach((file) =>
    fileToImage(file),
  );
  (event.target as HTMLInputElement).value = "";
}
function replaceImage(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file && selectedImage.value) fileToImage(file, selectedImage.value);
  (event.target as HTMLInputElement).value = "";
}
function resizeImage() {
  if (selectedImage.value) {
    selectedImage.value.style.width = `${imageWidth.value}%`;
    sync();
  }
}
function alignImage(side: "left" | "center" | "right") {
  const img = selectedImage.value;
  if (!img) return;
  if (side === "center") {
    img.style.cssFloat = "none";
    img.style.margin = "16px auto";
  } else {
    img.style.cssFloat = side;
    img.style.margin =
      side === "left" ? "16px 20px 16px 0" : "16px 0 16px 20px";
    let p = img.nextElementSibling;
    if (!(p instanceof HTMLParagraphElement)) {
      p = document.createElement("p");
      p.append(document.createElement("br"));
      img.after(p);
    }
    const range = document.createRange();
    range.selectNodeContents(p);
    range.collapse(true);
    const s = window.getSelection();
    s?.removeAllRanges();
    s?.addRange(range);
  }
  sync();
}
function deleteImage() {
  selectedImage.value?.remove();
  selectedImage.value = null;
  sync();
}
function updateLink() {
  if (selectedLink.value) {
    selectedLink.value.textContent = linkText.value;
    selectedLink.value.setAttribute("href", linkUrl.value);
    sync();
  }
}
function testLink() {
  if (selectedLink.value)
    window.open(selectedLink.value.href, "_blank", "noopener,noreferrer");
}
function unlink() {
  const link = selectedLink.value;
  if (link) {
    link.replaceWith(document.createTextNode(link.textContent || ""));
    selectedLink.value = null;
    sync();
  }
}
function addRow(where: "before" | "after") {
  const row = selectedCell.value?.closest("tr");
  if (!row) return;
  const next = row.cloneNode(true) as HTMLTableRowElement;
  Array.from(next.cells).forEach((c) => (c.textContent = ""));
  where === "before" ? row.before(next) : row.after(next);
  selectedCell.value = next.cells[0];
  sync();
}
function deleteRow() {
  const row = selectedCell.value?.closest("tr");
  if (row && row.parentElement && row.parentElement.children.length > 1) {
    row.remove();
    selectedCell.value = null;
    sync();
  }
}
function colorRow(color: string) {
  const row = selectedCell.value?.closest("tr");
  if (!row) return;
  row.style.backgroundColor = color;
  Array.from(row.cells).forEach((c) => (c.style.backgroundColor = color));
  sync();
}
function dragStart(event: DragEvent) {
  if (event.target instanceof HTMLImageElement) dragged.value = event.target;
}
function drop(event: DragEvent) {
  event.preventDefault();
  const files = Array.from(event.dataTransfer?.files || []).filter((f) =>
    f.type.startsWith("image/"),
  );
  if (files.length) {
    files.forEach((f) => fileToImage(f));
    return;
  }
  if (dragged.value) {
    const target = event.target;
    if (target instanceof Node && target !== dragged.value) {
      const element = target instanceof Element ? target : target.parentElement;
      element?.before(dragged.value);
      sync();
    }
  }
}
function syncScroll() {
  if (!editScroll.value || !previewScroll.value) return;
  const a = editScroll.value,
    b = previewScroll.value,
    range = a.scrollHeight - a.clientHeight;
  b.scrollTop =
    (range ? a.scrollTop / range : 0) *
    Math.max(0, b.scrollHeight - b.clientHeight);
}
function startResize(event: PointerEvent) {
  event.preventDefault();
  const handle = event.currentTarget as HTMLElement;
  const shell = handle.parentElement;
  if (!shell) return;
  handle.setPointerCapture?.(event.pointerId);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  const move = (e: PointerEvent) => {
    const rect = shell.getBoundingClientRect();
    if (rect.width > 0)
      leftWidth.value = Math.min(
        72,
        Math.max(28, ((e.clientX - rect.left) / rect.width) * 100),
      );
  };
  const stop = () => {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", stop);
    document.removeEventListener("pointercancel", stop);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    if (handle.hasPointerCapture?.(event.pointerId))
      handle.releasePointerCapture(event.pointerId);
  };
  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", stop);
  document.addEventListener("pointercancel", stop);
}
async function save() {
  saving.value = true;
  error.value = "";
  try {
    const next =
      workflowStatus.value === "editing" ? "draft" : workflowStatus.value;
    await api.patch(`/items/product_page_translations/${id}`, {
      editor_html: htmlForStorage(),
      workflow_status: next,
    });
    workflowStatus.value = next;
    dirty.value = false;
    toast("success", "保存成功");
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "保存失败";
  } finally {
    saving.value = false;
  }
}
async function changeWorkflow(next: "pending_review" | "approved") {
  try {
    let payload: any = { workflow_status: next };
    if (next === "pending_review") {
      const me = (
        await api.get("/users/me", {
          params: { fields: "first_name,last_name,email" },
        })
      ).data.data;
      payload = {
        ...payload,
        completed_by:
          `${me.first_name || ""}${me.last_name || ""}`.trim() ||
          me.email ||
          "系统用户",
        completed_at: new Date().toISOString(),
      };
    } else {
      const me = (
        await api.get("/users/me", {
          params: { fields: "first_name,last_name,email" },
        })
      ).data.data;
      payload = {
        ...payload,
        reviewed_by:
          `${me.first_name || ""}${me.last_name || ""}`.trim() ||
          me.email ||
          "系统用户",
        reviewed_at: new Date().toISOString(),
      };
    }
    await api.patch(`/items/product_page_translations/${id}`, payload);
    if (next === "approved" && pageId.value)
      await api.patch(`/items/product_pages/${pageId.value}`, {
        status: "ready",
      });
    workflowStatus.value = next;
    toast(
      "success",
      next === "pending_review"
        ? "已提交待发布"
        : "审核通过，现在可以进行完整预览",
    );
  } catch (e: any) {
    error.value = e?.response?.data?.errors?.[0]?.message || "操作失败";
  }
}
function approve() {
  if (!hasPreviewed.value) {
    error.value = "请先打开完整预览并完成页面验收，再执行审核通过";
    return;
  }
  if (!window.confirm("确认审核通过当前内容？审核通过后即可发布到正式站。"))
    return;
  changeWorkflow("approved");
}
function confirmReject() {
  const reason = rejectReason.value.trim();
  if (!reason) {
    error.value = "请填写驳回原因";
    return;
  }
  if (!window.confirm(`确认驳回当前内容？\n\n驳回原因：${reason}`)) return;
  reject();
}
async function reject() {
  const reason = rejectReason.value.trim();
  if (!reason) {
    error.value = "请填写驳回原因";
    return;
  }
  rejecting.value = true;
  error.value = "";
  try {
    const me = (
      await api.get("/users/me", {
        params: { fields: "first_name,last_name,email" },
      })
    ).data.data;
    const reviewer =
      `${me.first_name || ""}${me.last_name || ""}`.trim() ||
      me.email ||
      "系统用户";
    await api.patch(`/items/product_page_translations/${id}`, {
      workflow_status: "rejected",
      rejection_reason: reason,
      rejected_by: reviewer,
      rejected_at: new Date().toISOString(),
    });
    workflowStatus.value = "rejected";
    showReject.value = false;
    rejectReason.value = "";
    toast("success", "内容已驳回，编辑人员可以修改后重新提交");
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "驳回失败";
  } finally {
    rejecting.value = false;
  }
}
function openFullPreview() {
  if (!pageId.value) {
    error.value = "缺少产品页面 ID，无法预览";
    return;
  }
  hasPreviewed.value = true;
  sessionStorage.setItem(`product-previewed:${id}`, "1");
  window.open(
    `http://localhost:3099/preview/${encodeURIComponent(pageId.value)}?locale=${encodeURIComponent(language.value)}`,
    "_blank",
    "noopener,noreferrer",
  );
}
function openPublishConfirm() {
  if (dirty.value) {
    error.value = "请先保存当前修改，再提交 PR";
    return;
  }
  showPublishConfirm.value = true;
}
async function publish() {
  if (dirty.value) {
    error.value = "请先保存当前修改，再提交 PR";
    return;
  }
  releasing.value = true;
  error.value = "";
  try {
    await api.post("/product-release/publish", {
      translation_id: id,
      mode: "publish",
    });
    showPublishConfirm.value = false;
    toast(
      "success",
      "已提交 Wiki PR 任务，可在 GitHub 查看合并请求；合并后状态会更新为已发布",
    );
  } catch (e: any) {
    showPublishConfirm.value = false;
    error.value =
      e?.response?.data?.errors?.[0]?.message ||
      e?.response?.data?.message ||
      e?.message ||
      "提交 PR 失败";
  } finally {
    releasing.value = false;
  }
}
async function rollback() {
  if (
    !window.confirm(
      "确认回滚到上一版本并重新向 Wiki 仓库提交 PR？",
    )
  )
    return;
  releasing.value = true;
  error.value = "";
  try {
    const response = await api.get("/revisions", {
      params: {
        "filter[collection][_eq]": "product_page_translations",
        "filter[item][_eq]": id,
        fields: "id,data,delta,activity.timestamp",
        sort: "-activity.timestamp",
        limit: 50,
      },
    });
    const revisions = response.data.data || [];
    const current = htmlForStorage();
    const candidate = revisions
      .map((r: any) => r.data || r.delta)
      .find((data: any) => data?.editor_html && data.editor_html !== current);
    if (!candidate) throw new Error("没有可回滚的历史内容");
    await api.patch(`/items/product_page_translations/${id}`, {
      editor_html: candidate.editor_html,
      workflow_status: "approved",
    });
    workflowStatus.value = "approved";
    html.value = resolveWikiAssets(candidate.editor_html);
    if (editor.value) editor.value.innerHTML = html.value;
    dirty.value = false;
    await api.post("/product-release/publish", {
      translation_id: id,
      mode: "rollback",
    });
    toast("success", "已恢复上一版本并提交 Wiki PR");
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message ||
      e?.response?.data?.message ||
      e?.message ||
      "回滚失败";
  } finally {
    releasing.value = false;
  }
}
async function loadHistory() {
  try {
    const r = await api.get("/activity", {
      params: {
        "filter[collection][_eq]": "product_page_translations",
        "filter[item][_eq]": id,
        fields: "id,timestamp,action,user.first_name,user.last_name,user.email",
        sort: "-timestamp",
        limit: 20,
      },
    });
    history.value = r.data.data || [];
  } catch {
    history.value = [];
  }
}
function userName(user: any) {
  return user
    ? `${user.first_name || ""}${user.last_name || ""}`.trim() ||
        user.email ||
        "系统用户"
    : "系统用户";
}
function toast(type: string, text: string) {
  notice.value = { type, text };
  window.setTimeout(() => (notice.value = null), 3000);
}
</script>

<style>
.pe-statusbar {
  height: 38px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 24px;
  border-bottom: 1px solid var(--theme--border-color);
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.pe-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e4a33b;
}
.pe-dot.saved {
  background: #3da35a;
}
.pe-workflow {
  margin-left: 8px;
  padding: 3px 8px;
  border-radius: 12px;
  background: #e8eaed;
  color: #666;
}
.pe-workflow.pending_review {
  background: #fff0d5;
  color: #ad6c0c;
}
.pe-workflow.approved {
  background: #e3efff;
  color: #2567bd;
}
.pe-workflow.published {
  background: #e1f2e4;
  color: #2b7c36;
}
.pe-notice {
  margin: 8px 24px;
}
.pe-shell {
  position: relative;
  display: grid;
  grid-template-columns: var(--left) 1fr;
  height: calc(100vh - 158px);
  min-height: 580px;
}
.pe-pane {
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.pe-edit {
  border-right: 1px solid var(--theme--border-color);
}
.pe-pane > header {
  height: 48px;
  flex: 0 0 48px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  border-bottom: 1px solid var(--theme--border-color);
  background: var(--theme--background);
}
.pe-pane > header small {
  color: var(--theme--foreground-subdued);
}
.pe-pane > header i {
  margin-left: auto;
  color: #3da35a;
  font-style: normal;
  font-size: 11px;
}
.pe-toolbar {
  height: 46px;
  flex: 0 0 46px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 10px;
  border-bottom: 1px solid var(--theme--border-color);
  background: var(--theme--background);
}
.pe-toolbar button,
.pe-toolbar select,
.pe-tools button {
  height: 30px;
  padding: 0 9px;
  border: 1px solid var(--theme--border-color);
  border-radius: 5px;
  background: var(--theme--background);
  color: var(--theme--foreground);
  cursor: pointer;
}
.pe-toolbar button {
  display: flex;
  align-items: center;
  gap: 3px;
}
.pe-scroll {
  flex: 1;
  overflow: auto;
  padding: 22px;
  background: var(--theme--background-subdued);
}
.pe-document {
  max-width: 720px;
  min-height: 1000px;
  margin: auto;
  padding: 45px 52px;
  border: 1px solid var(--theme--border-color);
  border-radius: 4px;
  outline: none;
  background: var(--theme--background);
  box-shadow: 0 3px 14px #0000000c;
}
.pe-document,
.pe-preview article {
  font-size: 13px;
  line-height: 1.7;
}
.pe-document h1,
.pe-preview article h1 {
  margin: 0 0 18px;
  font-size: 30px;
  line-height: 1.25;
}
.pe-document h2,
.pe-preview article h2 {
  margin: 28px 0 14px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--theme--border-color);
  font-size: 21px;
  line-height: 1.35;
}
.pe-document h3,
.pe-preview article h3 {
  margin: 22px 0 10px;
  font-size: 16px;
  line-height: 1.4;
}
.pe-document p,
.pe-preview article p {
  margin: 0 0 16px;
}
.pe-document ul,
.pe-document ol,
.pe-preview article ul,
.pe-preview article ol {
  margin: 0 0 16px;
  padding-left: 2rem;
}
.pe-document img,
.pe-preview article img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 15px auto;
  border-radius: 0;
}
.pe-document img:hover {
  outline: 3px solid var(--theme--primary);
  cursor: pointer;
}
.pe-document .wiki-product-image,
.pe-preview article .wiki-product-image {
  float: right;
  width: 35%;
  margin: 0 0 18px 22px;
}
.pe-document .wiki-intro:after,
.pe-preview article .wiki-intro:after {
  content: "";
  display: block;
  clear: both;
}
.pe-document table,
.pe-preview article table {
  display: table;
  width: 100%;
  margin: 0 0 16px;
  border-collapse: collapse;
}
.pe-document td,
.pe-document th,
.pe-preview article td,
.pe-preview article th {
  padding: 8px 10px;
  border: 1px solid var(--theme--border-color);
}
.pe-document th,
.pe-preview article th {
  background: var(--theme--background-subdued);
  text-align: left;
}
.pe-document a,
.pe-preview article a {
  color: var(--theme--primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.pe-document .wiki-warning,
.pe-document .wiki-tip,
.pe-preview article .wiki-warning,
.pe-preview article .wiki-tip {
  margin: 18px 0;
  padding: 12px 15px;
  border-left: 5px solid #e6a700;
  border-radius: 4px;
  background: #e6a70018;
}
.pe-document .wiki-tip,
.pe-preview article .wiki-tip {
  border-color: #008f7a;
  background: #008f7a18;
}
.pe-wiki-shell {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr;
  overflow: hidden;
}
.pe-preview-scroll {
  overflow: auto;
  padding: 22px 5% 80px;
  background: var(--theme--background);
}
.pe-preview-scroll > nav {
  margin-bottom: 22px;
  color: var(--theme--foreground-subdued);
  font-size: 10px;
}
.pe-preview article {
  max-width: 770px;
  margin: auto;
}
.pe-resizer {
  position: absolute;
  z-index: 5;
  top: 0;
  bottom: 0;
  left: var(--left);
  width: 10px;
  transform: translateX(-5px);
  display: grid;
  place-items: center;
  cursor: col-resize;
}
.pe-resizer:before {
  content: "";
  position: absolute;
  inset: 0 4px;
  background: var(--theme--border-color);
}
.pe-resizer span {
  z-index: 1;
  padding: 8px 3px;
  border: 1px solid var(--theme--border-color);
  border-radius: 8px;
  background: var(--theme--background);
}
.pe-tools {
  position: absolute;
  z-index: 10;
  left: 16px;
  bottom: 16px;
  width: calc(var(--left) - 32px);
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 11px;
  border: 1px solid var(--theme--primary);
  border-radius: 7px;
  background: var(--theme--background);
  box-shadow: 0 7px 28px #0003;
  font-size: 12px;
}
.pe-tools b {
  margin-right: auto;
}
.pe-tools label {
  display: flex;
  align-items: center;
  gap: 5px;
}
.pe-tools input {
  height: 29px;
  min-width: 90px;
  border: 1px solid var(--theme--border-color);
  border-radius: 4px;
  background: var(--theme--background);
  color: var(--theme--foreground);
}
.pe-tools button.danger {
  color: #d94f5c;
}
.pe-link-tools label {
  flex-direction: column;
  align-items: flex-start;
}
.pe-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  background: #0008;
}
.pe-modal > div {
  width: min(560px, calc(100vw - 30px));
  max-height: 70vh;
  overflow: auto;
  padding: 22px;
  border-radius: 10px;
  background: var(--theme--background);
}
.pe-modal header {
  display: flex;
  justify-content: space-between;
}
.pe-modal h2 {
  margin: 0 0 18px;
}
.pe-modal header button {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 22px;
}
.pe-template-switch header > div p {
  margin: 4px 0 16px;
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.pe-template-switch > label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 18px;
  font-weight: 700;
}
.pe-template-switch select {
  height: 44px;
  padding: 0 11px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
  color: var(--theme--foreground);
}
.pe-template-description {
  margin: 10px 0 0;
  color: var(--theme--foreground-subdued);
}
.pe-inline-confirm {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 18px;
  padding: 13px 14px;
  border: 1px solid #d97706;
  border-radius: 6px;
  background: #d9770614;
  color: #9a5705;
}
.pe-inline-confirm > .v-icon {
  flex: 0 0 auto;
}
.pe-inline-confirm > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.pe-inline-confirm span {
  font-size: 12px;
}
.pe-template-switch > footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 22px;
}
.pe-history {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 10px;
  padding: 11px 0;
  border-bottom: 1px solid var(--theme--border-color);
  font-size: 12px;
}
.pe-toast {
  position: fixed;
  z-index: 150;
  top: 70px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 18px;
  border-radius: 6px;
  background: var(--theme--background);
  box-shadow: 0 8px 30px #0004;
}
.pe-toast.success {
  color: #35954d;
  border: 1px solid #35954d;
}
@media (max-width: 900px) {
  .pe-shell {
    grid-template-columns: 1fr;
    height: auto;
  }
  .pe-preview {
    min-height: 600px;
  }
  .pe-resizer {
    display: none;
  }
  .pe-wiki-shell {
    grid-template-columns: 1fr;
  }
  .pe-tools {
    position: fixed;
    right: 10px;
    left: 10px;
    width: auto;
    flex-wrap: wrap;
  }
}
/* Keep the preview visually identical to Wiki instead of inheriting Directus purple theme. */
.pe-preview {
  --wiki-primary: #008f68;
  --wiki-text: #1c1e21;
  --wiki-muted: #606770;
  --wiki-border: #dadde1;
  --wiki-bg: #f5f6f7;
  font-family:
    -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Ubuntu, Cantarell,
    "Noto Sans", sans-serif;
  color: var(--wiki-text);
}
.pe-preview > header {
  background: #fff;
  color: var(--wiki-text);
}
.pe-preview > header > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pe-preview > header > div b {
  font-size: 13px;
  font-weight: 700;
}
.pe-preview > header > div small {
  color: #7b8494;
  font-size: 10px;
}
.pe-preview > header i {
  margin-left: auto;
  color: #47aa5a;
}
.pe-wiki-shell,
.pe-preview-scroll {
  background: var(--wiki-bg);
}
.pe-preview-scroll > nav {
  color: #718096;
}
.pe-preview article {
  color: var(--wiki-text);
  font-family: inherit;
  font-weight: 400;
}
.pe-preview article h1,
.pe-preview article h2,
.pe-preview article h3 {
  color: #111;
  font-family: inherit;
  font-weight: 700;
}
.pe-preview article h1 {
  font-size: 30px;
}
.pe-preview article h2 {
  border-color: var(--wiki-border);
  font-size: 21px;
}
.pe-preview article h3 {
  font-size: 16px;
}
.pe-preview article a {
  color: var(--wiki-primary);
}
.pe-preview article table {
  color: #111;
}
.pe-preview article td,
.pe-preview article th {
  border-color: #d1d5db;
  background: transparent;
}
.pe-preview article th {
  font-weight: 700;
}
.pe-resizer {
  touch-action: none;
}
.pe-resizer:hover:before {
  inset: 0 3px;
  background: var(--theme--primary);
}
.pe-workflow.rejected {
  background: #fde7e9;
  color: #bb3442;
}
.pe-reject-dialog header p {
  margin: 4px 0 0;
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.pe-reject-dialog > label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-weight: 700;
}
.pe-reject-dialog em {
  color: #d94f5c;
}
.pe-reject-dialog textarea {
  padding: 10px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
  color: var(--theme--foreground);
  font: inherit;
  resize: vertical;
}
.pe-reject-dialog footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 18px;
}
.pe-confirm-dialog {
  width: min(480px, calc(100vw - 30px));
}
.pe-confirm-dialog header {
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 4px;
}
.pe-confirm-dialog header h2 {
  margin: 0;
  font-size: 18px;
}
.pe-confirm-dialog header p {
  margin: 6px 0 0;
  color: var(--theme--foreground-subdued);
  font-size: 12px;
  line-height: 1.5;
}
.pe-confirm-body {
  display: flex;
  gap: 12px;
  margin-top: 16px;
  padding: 14px;
  border: 1px solid var(--theme--border-color);
  border-radius: 8px;
  background: var(--theme--background-subdued, #f6f7f9);
}
.pe-confirm-icon {
  display: grid;
  place-items: center;
  flex: 0 0 36px;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--theme--primary) 16%, transparent);
  color: var(--theme--primary);
}
.pe-confirm-body b {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
}
.pe-confirm-body p {
  margin: 0;
  color: var(--theme--foreground-subdued);
  font-size: 13px;
  line-height: 1.55;
}
.pe-confirm-points {
  margin: 14px 0 0;
  padding-left: 18px;
  color: var(--theme--foreground-subdued);
  font-size: 12px;
  line-height: 1.7;
}
.pe-confirm-dialog footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
}
.pe-nav {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  padding: 12px;
}
.pe-nav button {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--theme--foreground);
  text-align: left;
  cursor: pointer;
}
.pe-nav button:hover {
  background: var(--theme--background-normal);
}
.pe-nav-product {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 2px;
  padding: 12px 8px;
  border-top: 1px solid var(--theme--border-color);
  border-bottom: 1px solid var(--theme--border-color);
}
.pe-nav-product > .v-icon {
  color: var(--theme--primary);
}
.pe-nav-product div {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.pe-nav-product b {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pe-nav-product small {
  margin-top: 3px;
  color: var(--theme--foreground-subdued);
}
.pe-nav-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px;
}
.pe-nav-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 10px;
}
.pe-nav-steps > b {
  margin-bottom: 3px;
}
.pe-nav-steps span {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.pe-nav-steps i {
  display: grid;
  width: 21px;
  height: 21px;
  place-items: center;
  border: 1px solid var(--theme--border-color);
  border-radius: 50%;
  font-style: normal;
}
.pe-nav-steps span.done {
  color: var(--theme--foreground);
}
.pe-nav-steps span.done i {
  border-color: var(--theme--primary);
  background: var(--theme--primary);
  color: #fff;
}
.pe-nav button.pe-nav-preview {
  margin-top: auto;
  border: 1px solid var(--theme--primary);
  color: var(--theme--primary);
  font-weight: 700;
}
</style>
