<template>
  <private-view title="产品页面">
    <template #headline><span>Content Studio</span></template>
    <template #navigation>
      <div class="pc-nav">
        <div class="pc-nav-title">
          <v-icon name="inventory_2" />
          <div><b>内容工作台</b><small>产品页面管理</small></div>
        </div>
        <v-list nav>
          <v-list-item
            :active="!filters.status"
            clickable
            @click="applyStatus('')"
            ><v-list-item-icon><v-icon name="list_alt" /></v-list-item-icon
            ><v-list-item-content>全部产品</v-list-item-content
            ><span>{{ statusCounts.all }}</span></v-list-item
          >
          <v-list-item
            :active="filters.status === 'pending_review'"
            clickable
            @click="applyStatus('pending_review')"
            ><v-list-item-icon><v-icon name="rate_review" /></v-list-item-icon
            ><v-list-item-content>待审核</v-list-item-content
            ><span>{{ statusCounts.pending_review }}</span></v-list-item
          >
          <v-list-item
            :active="filters.status === 'rejected'"
            clickable
            @click="applyStatus('rejected')"
            ><v-list-item-icon><v-icon name="cancel" /></v-list-item-icon
            ><v-list-item-content>已驳回</v-list-item-content
            ><span>{{ statusCounts.rejected }}</span></v-list-item
          >
          <v-list-item
            :active="filters.status === 'approved'"
            clickable
            @click="applyStatus('approved')"
            ><v-list-item-icon><v-icon name="verified" /></v-list-item-icon
            ><v-list-item-content>审核通过</v-list-item-content
            ><span>{{ statusCounts.approved }}</span></v-list-item
          >
          <v-list-item
            :active="filters.status === 'published'"
            clickable
            @click="applyStatus('published')"
            ><v-list-item-icon><v-icon name="public" /></v-list-item-icon
            ><v-list-item-content>已发布</v-list-item-content
            ><span>{{ statusCounts.published }}</span></v-list-item
          >
        </v-list>
        <button class="pc-nav-create" @click="showCreate = true">
          <v-icon name="add" />新增产品页面
        </button>
        <button class="pc-nav-create pc-nav-menu" @click="openMenu">
          <v-icon name="account_tree" />菜单管理
        </button>
        <button class="pc-nav-create pc-nav-menu" @click="openTemplates">
          <v-icon name="dashboard_customize" />模板管理
        </button>
        <div class="pc-nav-help">
          <v-icon name="info" />
          <p>
            <b>发布流程</b
            ><span>编辑 → 待审核 → 完整预览 → 审核通过 → 发布</span>
          </p>
        </div>
      </div>
    </template>
    <template #actions>
      <v-button secondary @click="load"
        ><v-icon name="refresh" left />刷新列表</v-button
      >
      <v-button @click="showCreate = true"
        ><v-icon name="add" left />新增产品</v-button
      >
    </template>

    <div class="pc-module">
      <p class="pc-subtitle">管理产品介绍页面、多语言内容及发布状态</p>
      <v-notice v-if="error" type="danger">{{ error }}</v-notice>
      <div class="pc-filters">
        <label class="pc-search"
          ><v-icon name="search" /><input
            v-model="filters.query"
            placeholder="搜索产品、编辑人或审核人"
        /></label>
        <select v-model="filters.language">
          <option value="">全部语言</option>
          <option value="zh-Hans">简体中文</option>
          <option value="en">English</option>
        </select>
        <select v-model="filters.status">
          <option value="">全部状态</option>
          <option v-for="(label, value) in labels" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
        <select v-model="filters.content">
          <option value="">全部内容</option>
          <option value="saved">已有保存内容</option>
          <option value="empty">尚未编辑</option>
        </select>
        <select v-model="sortKey">
          <option value="modified">按最后修改</option>
          <option value="title">按产品名称</option>
          <option value="status">按状态</option>
          <option value="reviewed">按审核时间</option>
          <option value="reviewer">按审核人</option>
        </select>
        <button
          class="pc-sort-direction"
          :title="sortDirection === 'desc' ? '当前降序' : '当前升序'"
          @click="sortDirection = sortDirection === 'desc' ? 'asc' : 'desc'"
        >
          <v-icon :name="sortDirection === 'desc' ? 'south' : 'north'" />{{
            sortDirection === "desc" ? "降序" : "升序"
          }}
        </button>
        <span class="pc-count">{{ rows.length }} 条</span>
      </div>
      <div class="pc-card">
        <div v-if="loading" class="pc-loading">
          <v-progress-circular indeterminate /> 正在加载…
        </div>
        <table v-else>
          <thead>
            <tr>
              <th>
                <button @click="setSort('title')">
                  产品 {{ sortMark("title") }}
                </button>
              </th>
              <th>语言</th>
              <th>
                <button @click="setSort('status')">
                  状态 {{ sortMark("status") }}
                </button>
              </th>
              <th>驳回原因</th>
              <th>内容</th>
              <th>编辑人</th>
              <th>
                <button @click="setSort('modified')">
                  最后修改 {{ sortMark("modified") }}
                </button>
              </th>
              <th>
                <button @click="setSort('reviewer')">
                  审核人 {{ sortMark("reviewer") }}
                </button>
              </th>
              <th>
                <button @click="setSort('reviewed')">
                  审核时间 {{ sortMark("reviewed") }}
                </button>
              </th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in rows"
              :key="row.translation.id"
              class="pc-clickable-row"
              tabindex="0"
              title="点击进入内容编辑"
              @click="edit(row.translation)"
              @keydown.enter="edit(row.translation)"
              @keydown.space.prevent="edit(row.translation)"
            >
              <td>
                <strong>{{ row.translation.title || row.product.slug }}</strong
                ><small>{{ row.product.slug }}</small>
              </td>
              <td>
                {{
                  row.translation.languages_code === "zh-Hans"
                    ? "简体中文"
                    : "English"
                }}
              </td>
              <td>
                <span
                  class="pc-status"
                  :class="row.translation.workflow_status || 'editing'"
                  >{{ statusLabel(row.translation.workflow_status) }}</span
                >
              </td>
              <td
                class="pc-rejection"
                :title="row.translation.rejection_reason || ''"
              >
                {{ row.translation.rejection_reason || "—" }}
              </td>
              <td>
                {{ row.translation.editor_html ? "已有保存内容" : "尚未编辑" }}
              </td>
              <td>{{ editors[row.translation.id] || "—" }}</td>
              <td>{{ formatDate(row.product.date_updated) }}</td>
              <td>{{ row.translation.reviewed_by || "—" }}</td>
              <td>{{ formatDate(row.translation.reviewed_at) }}</td>
              <td class="pc-action">
                <div class="pc-row-actions">
                  <v-button small @click.stop="edit(row.translation)"
                    >编辑内容</v-button
                  >
                  <button
                    type="button"
                    class="pc-delete-button"
                    @click.stop="openDeleteDialog(row)"
                  >
                    <v-icon name="delete" small />删除
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="10" class="pc-empty">没有符合当前筛选条件的记录</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div v-if="showCreate" class="pc-modal" @click.self="showCreate = false">
      <div class="pc-modal-card">
        <header>
          <div>
            <h2>新增产品页面</h2>
            <p>创建后将直接进入内容编辑</p>
          </div>
          <button @click="showCreate = false">×</button>
        </header>
        <label
          ><b>产品名称 <em>*</em></b
          ><input v-model="createForm.name" placeholder="例如：Panda Sense Pro"
        /></label>
        <div class="pc-wiki-field">
          <b>Wiki 文档 <em>*</em></b>
          <div class="pc-mode-switch">
            <button
              type="button"
              :class="{ active: createForm.wikiMode === 'existing' }"
              @click="createForm.wikiMode = 'existing'"
            >
              选择已有</button
            ><button
              type="button"
              :class="{ active: createForm.wikiMode === 'custom' }"
              @click="createForm.wikiMode = 'custom'"
            >
              新建自定义路径
            </button>
          </div>
          <div
            v-if="createForm.wikiMode === 'existing'"
            class="pc-wiki-cascade"
          >
            <label v-for="(level, index) in wikiLevels" :key="index">
              <span>{{ wikiLevelLabel(index) }}</span>
              <select
                :value="selectedWikiSegments[index] || ''"
                @change="selectWikiLevelEvent(index, $event)"
              >
                <option value="" disabled>
                  {{ wikiLevelPlaceholder(index) }}
                </option>
                <option
                  v-for="node in level"
                  :key="node.fullPath"
                  :value="node.segment"
                >
                  {{ node.label
                  }}{{ node.isLeaf && !node.children.length ? "（页面）" : "" }}
                </option>
              </select>
            </label>
            <div v-if="selectedWikiBreadcrumb" class="pc-wiki-result">
              <v-icon
                :name="createForm.wikiDoc ? 'check_circle' : 'account_tree'"
              /><span
                ><b>{{
                  createForm.wikiDoc ? "已选择页面" : "继续选择下一级"
                }}</b
                >{{ selectedWikiBreadcrumb }}</span
              >
            </div>
            <label v-if="selectedMenuPath" class="pc-page-slug">
              <span>页面路径标识</span>
              <input
                v-model="createForm.pageSlug"
                placeholder="例如：panda-tap"
                @input="
                  createForm.pageSlug = normalizeWikiDoc(
                    createForm.pageSlug,
                  ).replaceAll('/', '')
                "
              />
              <small>将在“{{ selectedMenuPath }}”菜单下创建页面。</small>
            </label>
          </div>
          <input
            v-else
            v-model="createForm.customWikiDoc"
            placeholder="例如：panda-series/module/my-product"
            @input="
              createForm.customWikiDoc = normalizeWikiDoc(
                createForm.customWikiDoc,
              )
            "
          />
          <small v-if="createForm.wikiMode === 'existing'"
            >使用 docs 中已经存在的页面路径</small
          >
          <small v-else
            >填写“分类路径/页面名称”，仅支持小写字母、数字、短横线和
            /；系统会自动生成 Slug 和图片目录</small
          >
        </div>
        <label class="pc-template-field"
          ><b>内容模板</b
          ><select
            v-model="createForm.templateId"
            :disabled="!templatePathReady"
          >
            <option value="">空白产品页面</option>
            <option
              v-for="template in templates"
              :key="template.id"
              :value="String(template.id)"
            >
              {{ template.name }}
            </option></select
          ><small v-if="!templatePathReady">请先选择或填写菜单路径</small
          ><small v-else-if="selectedTemplate">{{
            selectedTemplate.description || "创建后会复制为独立内容，可自由修改"
          }}</small></label
        >
        <fieldset>
          <legend>创建语言 <em>*</em></legend>
          <label
            ><input v-model="createForm.zh" type="checkbox" /> 简体中文</label
          ><label
            ><input v-model="createForm.en" type="checkbox" /> English</label
          >
        </fieldset>
        <v-notice v-if="createError" type="danger">{{ createError }}</v-notice>
        <footer>
          <v-button secondary @click="showCreate = false">取消</v-button
          ><v-button :loading="creating" @click="createProduct"
            >创建并编辑</v-button
          >
        </footer>
      </div>
    </div>
    <div v-if="deleteTarget" class="pc-modal" @click.self="closeDeleteDialog">
      <div class="pc-modal-card pc-delete-dialog">
        <header>
          <div>
            <h2>删除产品页面</h2>
            <p>此操作不可撤销，请确认删除范围</p>
          </div>
          <button :disabled="deleting" @click="closeDeleteDialog">×</button>
        </header>
        <v-notice type="danger">
          将永久删除整个产品页面及其全部中文、英文内容，不只是当前这一行。
        </v-notice>
        <dl>
          <div>
            <dt>产品</dt>
            <dd>
              {{ deleteTarget.translation.title || deleteTarget.product.slug }}
            </dd>
          </div>
          <div>
            <dt>页面路径</dt>
            <dd>
              {{ deleteTarget.product.wiki_doc || deleteTarget.product.slug }}
            </dd>
          </div>
          <div>
            <dt>语言内容</dt>
            <dd>{{ deleteTarget.product.translations.length }} 条</dd>
          </div>
        </dl>
        <v-notice v-if="deleteError" type="danger">{{ deleteError }}</v-notice>
        <footer>
          <v-button secondary :disabled="deleting" @click="closeDeleteDialog"
            >取消</v-button
          >
          <button
            type="button"
            class="pc-delete-confirm"
            :disabled="deleting"
            @click="deleteProductPage"
          >
            {{ deleting ? "正在删除…" : "确认删除" }}
          </button>
        </footer>
      </div>
    </div>
    <div v-if="deleteNotice" class="pc-toast">
      <v-icon name="check_circle" />{{ deleteNotice }}
    </div>
  </private-view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useApi } from "@directus/extensions-sdk";

type Translation = {
  id: string;
  languages_code: string;
  title: string;
  editor_html?: string;
  workflow_status?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  rejected_by?: string;
  rejected_at?: string;
};
type Product = {
  id: string;
  slug: string;
  wiki_doc?: string;
  status: string;
  date_updated?: string;
  translations: Translation[];
};
type WikiNode = {
  segment: string;
  fullPath: string;
  label: string;
  isLeaf: boolean;
  isCustomMenu?: boolean;
  children: WikiNode[];
};
type MenuEntry = { id: number; path: string; label: string };
type ContentTemplate = {
  id: number;
  name: string;
  description?: string;
  content_html: string;
  content_html_en?: string;
  status: boolean;
};
const api = useApi();
const products = ref<Product[]>([]);
const editors = ref<Record<string, string>>({});
const loading = ref(false);
const error = ref("");
const showCreate = ref(false);
const creating = ref(false);
const createError = ref("");
const deleteTarget = ref<{ product: Product; translation: Translation } | null>(
  null,
);
const deleting = ref(false);
const deleteError = ref("");
const deleteNotice = ref("");
let deleteNoticeTimer: ReturnType<typeof setTimeout> | undefined;
const wikiChoices = ref<Array<{ text: string; value: string }>>([]);
const menuEntries = ref<MenuEntry[]>([]);
const selectedMenuPath = ref("");
const templates = ref<ContentTemplate[]>([]);
const createForm = ref({
  name: "",
  wikiMode: "existing" as "existing" | "custom",
  wikiDoc: "",
  customWikiDoc: "",
  pageSlug: "",
  templateId: "",
  zh: true,
  en: true,
});
const selectedMenuWikiDoc = computed(() => {
  const slug = normalizeWikiDoc(createForm.value.pageSlug).replaceAll("/", "");
  return selectedMenuPath.value && slug
    ? `${selectedMenuPath.value}/${slug}`
    : "";
});
const templatePathReady = computed(() =>
  createForm.value.wikiMode === "existing"
    ? Boolean(createForm.value.wikiDoc || selectedMenuWikiDoc.value)
    : Boolean(normalizeWikiDoc(createForm.value.customWikiDoc)),
);
const selectedTemplate = computed(() =>
  templates.value.find(
    (item) => String(item.id) === createForm.value.templateId,
  ),
);
function escapeTemplate(value: string) {
  return value.replace(
    /[&<>\"]/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;" })[char] ||
      char,
  );
}
function legacyTemplateHtml(
  templateId: string,
  language: string,
  title: string,
) {
  if (templateId !== "panda-touch-hardware") return undefined;
  const safe = escapeTemplate(title);
  if (language === "en")
    return `<h1>${safe}</h1><div class="wiki-tip"><b>CAD Files</b><p>Add the product CAD download link here.</p></div><h2>Assembly Instructions</h2><h3>Overview</h3><p>Describe the product controls, switches, and operating modes.</p><h3>Charging Dock</h3><p>Describe power input and charging-dock precautions.</p><h3>Package Contents</h3><table><thead><tr><th>Item</th><th>Quantity</th></tr></thead><tbody><tr><td>Product</td><td>1</td></tr><tr><td>Mounting accessories</td><td>1 set</td></tr></tbody></table><h3>Install ${safe}</h3><ol><li>Assemble the charging dock and mounting bracket.</li><li>Clean the mounting surface and secure the bracket.</li><li>Connect the product to the charging dock.</li></ol><h3>Wiring and Power Connection</h3><ol><li>Connect the charging cable.</li><li>Route and secure the cable.</li><li>Select the appropriate power mode.</li></ol><div class="wiki-warning"><b>Important</b><p>Verify cable routing before powering on the product.</p></div>`;
  return `<h1>${safe}</h1><div class="wiki-tip"><b>Panda Touch CAD 文件</b><p>CAD 文件：<a href="https://github.com/bigtreetech/PandaTouch/tree/master/3D" target="_blank" rel="noopener">bigtreetech/PandaTouch/3D</a></p></div><h2>装配说明</h2><h3>概述</h3><img src="/zh/assets/images/pt_back-ff64abf643d9025482ea0e228cc12767.png" alt="产品背面与电源开关" style="width:60%"><div class="wiki-tip"><b>提示</b><p>请在这里说明产品的电源开关、供电模式以及推荐使用场景。</p></div><h3>充电座</h3><img src="/zh/assets/images/charging_dock-fdbf2a2ec807b794bce1f0b2a7f5ec94.png" alt="充电座" style="width:60%"><div class="wiki-tip"><b>提示</b><p>请在这里说明充电座的供电方式及热插拔注意事项。</p></div><h3>包装清单</h3><table><thead><tr><th>物品</th><th>数量</th></tr></thead><tbody><tr><td>产品本体</td><td>1</td></tr><tr><td>安装支架</td><td>1</td></tr><tr><td>充电座及线材</td><td>1 套</td></tr><tr><td>螺钉与工具</td><td>1 套</td></tr></tbody></table><h3>安装 ${safe}</h3><ol><li>组装充电座和安装支架。</li><li>清洁安装表面并固定支架。</li><li>将产品连接到充电座。</li></ol><img src="/zh/assets/images/pt_1_1-5067e5a41f960e12d481a8641d940019.png" alt="安装步骤" style="width:45%"><h3>接线和电源连接</h3><ol><li>连接充电电缆。</li><li>按照设备结构整理并固定线缆。</li><li>选择合适的电源模式并确认设备正常启动。</li></ol><img src="/zh/assets/images/pt_2_3-f2f3dc01a47c30667cb7d5ecbe0ce941.png" alt="线缆固定" style="width:45%"><div class="wiki-warning"><b>注意</b><p>通电前请确认线缆已经完全固定，不会干涉设备运动。</p></div>`;
}
function templateHtml(templateId: string, language: string, title: string) {
  const template = templates.value.find(
    (item) => String(item.id) === templateId,
  );
  if (!template) return undefined;
  const source =
    language === "en"
      ? template.content_html_en || template.content_html
      : template.content_html;
  return source.replaceAll("{{title}}", escapeTemplate(title));
}
const selectedWikiSegments = ref<string[]>([]);
const rootLabels: Record<string, string> = {
  "board-docs": "主板",
  "accessories-docs": "配件",
  "filament-docs": "耗材",
  "panda-series": "Panda 系列",
  "more-series": "更多系列",
};
const pathLabels: Record<string, string> = {
  "panda-series/extruder": "Panda 挤出机",
  "panda-series/hotend": "Panda 热端",
  "panda-series/module": "Panda 模块",
  "panda-series/panda-touch": "Panda Touch",
};
const acronymLabels: Record<string, string> = {
  iot: "IOT",
  mmb: "MMB",
  skr: "SKR",
  ebb: "EBB",
  ez: "EZ",
  tmc: "TMC",
  can: "CAN",
  cb1: "CB1",
  cb2: "CB2",
};
function segmentLabel(segment: string) {
  if (rootLabels[segment]) return rootLabels[segment];
  return segment
    .split("-")
    .map(
      (part) =>
        acronymLabels[part] || part.charAt(0).toUpperCase() + part.slice(1),
    )
    .join(" ");
}
const wikiTree = computed<WikiNode[]>(() => {
  const roots: WikiNode[] = [];
  const sources = [
    ...wikiChoices.value.map((choice) => ({ ...choice, customMenu: false })),
    ...menuEntries.value.map((entry) => ({
      text: entry.label,
      value: entry.path,
      customMenu: true,
    })),
  ];
  for (const choice of sources) {
    const parts = String(choice.value || "")
      .split("/")
      .filter(Boolean);
    let nodes = roots;
    let path = "";
    for (let index = 0; index < parts.length; index++) {
      const segment = parts[index];
      path = path ? `${path}/${segment}` : segment;
      let node = nodes.find((item) => item.segment === segment);
      if (!node) {
        node = {
          segment,
          fullPath: path,
          label: pathLabels[path] || segmentLabel(segment),
          isLeaf: false,
          children: [],
        };
        nodes.push(node);
      }
      if (index === parts.length - 1) {
        if (choice.customMenu) node.isCustomMenu = true;
        else node.isLeaf = true;
        const choiceLabel = String(choice.text || "")
          .split("/")
          .pop()
          ?.trim();
        if (choiceLabel && choiceLabel !== choice.value)
          node.label = choiceLabel;
      }
      nodes = node.children;
    }
  }
  const order = Object.keys(rootLabels);
  const sortNodes = (nodes: WikiNode[]) => {
    nodes.sort((a, b) => {
      const ai = order.indexOf(a.segment),
        bi = order.indexOf(b.segment);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      return a.label.localeCompare(b.label, "zh-CN");
    });
    nodes.forEach((node) => sortNodes(node.children));
  };
  sortNodes(roots);
  return roots;
});
const wikiLevels = computed(() => {
  const levels: WikiNode[][] = [];
  let nodes = wikiTree.value;
  let depth = 0;
  while (nodes.length) {
    levels.push(nodes);
    const selected = selectedWikiSegments.value[depth];
    if (!selected) break;
    const node = nodes.find((item) => item.segment === selected);
    if (!node || !node.children.length) break;
    nodes = node.children;
    depth++;
  }
  return levels;
});
const selectedWikiBreadcrumb = computed(() => {
  const labels: string[] = [];
  let nodes = wikiTree.value;
  for (const segment of selectedWikiSegments.value) {
    const node = nodes.find((item) => item.segment === segment);
    if (!node) break;
    labels.push(node.label);
    nodes = node.children;
  }
  return labels.join(" › ");
});
function selectWikiLevel(index: number, segment: string) {
  selectedWikiSegments.value = selectedWikiSegments.value.slice(0, index);
  selectedWikiSegments.value[index] = segment;
  let nodes = wikiTree.value;
  let selected: WikiNode | undefined;
  for (const part of selectedWikiSegments.value) {
    selected = nodes.find((node) => node.segment === part);
    if (!selected) break;
    nodes = selected.children;
  }
  createForm.value.wikiDoc = selected?.isLeaf ? selected.fullPath : "";
  selectedMenuPath.value = selected?.isCustomMenu ? selected.fullPath : "";
}
function selectWikiLevelEvent(index: number, event: Event) {
  selectWikiLevel(index, (event.target as HTMLSelectElement).value);
}
function wikiLevelLabel(index: number) {
  return index === 0
    ? "网站栏目"
    : index === 1
      ? "产品系列"
      : `第 ${index + 1} 级菜单`;
}
function wikiLevelPlaceholder(index: number) {
  return index === 0
    ? "请选择：主板、配件、耗材等"
    : index === 1
      ? "请选择产品系列"
      : "请选择下一级菜单或产品页面";
}
const labels: Record<string, string> = {
  editing: "编辑中",
  draft: "草稿",
  pending_review: "待审核",
  rejected: "已驳回",
  approved: "审核通过",
  published: "已发布",
};
const filters = ref({ query: "", language: "", status: "", content: "" });
const sortKey = ref<"modified" | "title" | "status" | "reviewed" | "reviewer">(
  "modified",
);
const sortDirection = ref<"asc" | "desc">("desc");
const statusOrder: Record<string, number> = {
  editing: 1,
  draft: 2,
  pending_review: 3,
  rejected: 4,
  approved: 5,
  published: 6,
};
const statusCounts = computed(() => {
  const result: Record<string, number> = {
    all: 0,
    pending_review: 0,
    rejected: 0,
    approved: 0,
    published: 0,
  };
  for (const product of products.value)
    for (const translation of product.translations || []) {
      result.all++;
      const status = translation.workflow_status || "editing";
      if (status in result) result[status]++;
    }
  return result;
});
const rows = computed(() => {
  const query = filters.value.query.trim().toLocaleLowerCase();
  const result = products.value
    .flatMap((product) =>
      (product.translations || []).map((translation) => ({
        product,
        translation,
      })),
    )
    .filter((row) => {
      const editor = editors.value[row.translation.id] || "";
      const haystack =
        `${row.translation.title} ${row.product.slug} ${editor} ${row.translation.reviewed_by || ""} ${row.translation.rejected_by || ""} ${row.translation.rejection_reason || ""}`.toLocaleLowerCase();
      return (
        (!query || haystack.includes(query)) &&
        (!filters.value.language ||
          row.translation.languages_code === filters.value.language) &&
        (!filters.value.status ||
          (row.translation.workflow_status || "editing") ===
            filters.value.status) &&
        (!filters.value.content ||
          (filters.value.content === "saved"
            ? Boolean(row.translation.editor_html)
            : !row.translation.editor_html))
      );
    });
  return result.sort((a, b) => {
    let left: string | number = "",
      right: string | number = "";
    if (sortKey.value === "title") {
      left = a.translation.title || a.product.slug;
      right = b.translation.title || b.product.slug;
    } else if (sortKey.value === "status") {
      left = statusOrder[a.translation.workflow_status || "editing"] || 0;
      right = statusOrder[b.translation.workflow_status || "editing"] || 0;
    } else if (sortKey.value === "reviewed") {
      left = a.translation.reviewed_at
        ? new Date(a.translation.reviewed_at).getTime()
        : 0;
      right = b.translation.reviewed_at
        ? new Date(b.translation.reviewed_at).getTime()
        : 0;
    } else if (sortKey.value === "reviewer") {
      left = a.translation.reviewed_by || "";
      right = b.translation.reviewed_by || "";
    } else {
      left = a.product.date_updated
        ? new Date(a.product.date_updated).getTime()
        : 0;
      right = b.product.date_updated
        ? new Date(b.product.date_updated).getTime()
        : 0;
    }
    const compared =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), "zh-CN");
    return sortDirection.value === "asc" ? compared : -compared;
  });
});
const statusLabel = (value?: string) => labels[value || "editing"] || "编辑中";
const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleString("zh-CN") : "—";
const PRODUCT_FIELDS_BASE =
  "id,slug,wiki_doc,status,date_updated,translations.id,translations.languages_code,translations.title,translations.editor_html,translations.workflow_status,translations.reviewed_by,translations.reviewed_at";
const PRODUCT_FIELDS_WORKFLOW = `${PRODUCT_FIELDS_BASE},translations.rejection_reason,translations.rejected_by,translations.rejected_at`;
async function loadProductItems() {
  try {
    return await api.get("/items/product_pages", {
      params: { fields: PRODUCT_FIELDS_WORKFLOW, sort: "-date_updated" },
    });
  } catch (requestError: any) {
    const message = String(
      requestError?.response?.data?.errors?.[0]?.message || "",
    );
    if (!/rejection_reason|rejected_by|rejected_at/.test(message))
      throw requestError;
    return api.get("/items/product_pages", {
      params: { fields: PRODUCT_FIELDS_BASE, sort: "-date_updated" },
    });
  }
}
async function loadTemplateItems() {
  try {
    return await api.get("/items/product_content_templates", {
      params: {
        fields: "id,name,description,content_html,content_html_en,status,sort",
        "filter[status][_eq]": true,
        sort: "sort,name",
        limit: -1,
      },
    });
  } catch {
    return { data: { data: [] } };
  }
}
async function loadMenuItems() {
  try {
    return await api.get("/items/product_menu_nodes", {
      params: { fields: "id,path,label", sort: "sort,label", limit: -1 },
    });
  } catch {
    return { data: { data: [] } };
  }
}
async function load() {
  loading.value = true;
  error.value = "";
  try {
    const [items, activity, field, templateItems, menuItems] =
      await Promise.all([
        loadProductItems(),
        api.get("/activity", {
          params: {
            "filter[collection][_eq]": "product_page_translations",
            fields: "item,user.first_name,user.last_name,user.email",
            sort: "-timestamp",
            limit: 500,
          },
        }),
        api.get("/fields/product_pages/wiki_doc"),
        loadTemplateItems(),
        loadMenuItems(),
      ]);
    products.value = items.data.data || [];
    wikiChoices.value = field.data.data?.meta?.options?.choices || [];
    templates.value = templateItems.data.data || [];
    menuEntries.value = menuItems.data.data || [];
    const map: Record<string, string> = {};
    for (const entry of activity.data.data || []) {
      if (map[entry.item]) continue;
      const user = entry.user;
      map[entry.item] = user
        ? `${user.first_name || ""}${user.last_name || ""}`.trim() ||
          user.email ||
          "系统用户"
        : "系统用户";
    }
    editors.value = map;
  } catch (err: any) {
    error.value =
      err?.response?.data?.errors?.[0]?.message || err?.message || "加载失败";
  } finally {
    loading.value = false;
  }
}
function setSort(key: typeof sortKey.value) {
  if (sortKey.value === key)
    sortDirection.value = sortDirection.value === "desc" ? "asc" : "desc";
  else {
    sortKey.value = key;
    sortDirection.value =
      key === "title" || key === "reviewer" ? "asc" : "desc";
  }
}
function sortMark(key: typeof sortKey.value) {
  return sortKey.value === key
    ? sortDirection.value === "desc"
      ? "↓"
      : "↑"
    : "";
}
function applyStatus(status: string) {
  filters.value.status = status;
}
function normalizeWikiDoc(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\\/g, "/")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\-_/]/g, "")
    .replace(/\/{2,}/g, "/")
    .replace(/^\/+/, "");
}
async function createProduct() {
  createError.value = "";
  if (!createForm.value.name.trim()) {
    createError.value = "请填写产品名称";
    return;
  }
  const wikiDoc =
    createForm.value.wikiMode === "custom"
      ? normalizeWikiDoc(createForm.value.customWikiDoc)
      : createForm.value.wikiDoc || selectedMenuWikiDoc.value;
  if (!wikiDoc) {
    createError.value =
      createForm.value.wikiMode === "custom"
        ? "请填写自定义 Wiki 文档路径"
        : "请选择 Wiki 文档";
    return;
  }
  if (wikiDoc.split("/").filter(Boolean).length < 2) {
    createError.value =
      "Wiki 文档路径至少包含一级分类和页面名称，例如 products/my-product";
    return;
  }
  if (
    createForm.value.wikiMode === "custom" &&
    wikiChoices.value.some((choice) => choice.value === wikiDoc)
  ) {
    createError.value = "该 Wiki 文档路径已经存在，请选择已有文档或更换路径";
    return;
  }
  if (products.value.some((product) => product.wiki_doc === wikiDoc)) {
    createError.value = "该 Wiki 文档已经创建过产品页面";
    return;
  }
  if (!createForm.value.zh && !createForm.value.en) {
    createError.value = "请至少选择一种语言";
    return;
  }
  creating.value = true;
  try {
    const duplicate = await api.get("/items/product_pages", {
      params: { "filter[wiki_doc][_eq]": wikiDoc, fields: "id", limit: 1 },
    });
    if ((duplicate.data.data || []).length) {
      createError.value = "该 Wiki 文档已经创建过产品页面";
      return;
    }
    const page = await api.post("/items/product_pages", {
      wiki_doc: wikiDoc,
      status: "draft",
      sidebar_position: 1,
    });
    const pageId = page.data.data.id;
    const languages = [
      ...(createForm.value.zh ? ["zh-Hans"] : []),
      ...(createForm.value.en ? ["en"] : []),
    ];
    let first: Translation | null = null;
    for (const language of languages) {
      const result = await api.post("/items/product_page_translations", {
        product_pages_id: pageId,
        languages_code: language,
        title: createForm.value.name.trim(),
        editor_html: templateHtml(
          createForm.value.templateId,
          language,
          createForm.value.name.trim(),
        ),
        introduction: "",
        specs: [],
        features: [],
        install_steps: [],
        workflow_status: "editing",
      });
      if (!first) first = result.data.data;
    }
    showCreate.value = false;
    createForm.value = {
      name: "",
      wikiMode: "existing",
      wikiDoc: "",
      customWikiDoc: "",
      pageSlug: "",
      templateId: "",
      zh: true,
      en: true,
    };
    selectedWikiSegments.value = [];
    selectedMenuPath.value = "";
    await load();
    if (first) edit(first);
  } catch (err: any) {
    createError.value =
      err?.response?.data?.errors?.[0]?.message || err?.message || "创建失败";
  } finally {
    creating.value = false;
  }
}
function edit(item: Translation) {
  window.location.href = `/admin/product-content/${encodeURIComponent(item.id)}`;
}
function openDeleteDialog(row: { product: Product; translation: Translation }) {
  deleteError.value = "";
  deleteTarget.value = row;
}
function closeDeleteDialog() {
  if (deleting.value) return;
  deleteTarget.value = null;
  deleteError.value = "";
}
async function deleteProductPage() {
  const target = deleteTarget.value;
  if (!target || deleting.value) return;
  deleting.value = true;
  deleteError.value = "";
  try {
    await api.delete(
      `/items/product_pages/${encodeURIComponent(target.product.id)}`,
    );
    products.value = products.value.filter(
      (product) => product.id !== target.product.id,
    );
    deleteTarget.value = null;
    deleteNotice.value = "产品页面已删除";
    if (deleteNoticeTimer) clearTimeout(deleteNoticeTimer);
    deleteNoticeTimer = setTimeout(() => {
      deleteNotice.value = "";
    }, 3000);
  } catch (err: any) {
    deleteError.value =
      err?.response?.data?.errors?.[0]?.message || err?.message || "删除失败";
  } finally {
    deleting.value = false;
  }
}
function openMenu() {
  window.location.href = "/admin/product-content/menu";
}
function openTemplates() {
  window.location.href = "/admin/product-content/templates";
}
onMounted(() => {
  const query = new URLSearchParams(window.location.search);
  if (query.get("create") === "1") {
    showCreate.value = true;
    const parent = normalizeWikiDoc(query.get("parent") || "");
    if (parent) {
      createForm.value.wikiMode = "custom";
      createForm.value.customWikiDoc = `${parent}/`;
    }
  }
  load();
});
</script>

<style>
.pc-module {
  padding: 0 var(--content-padding) var(--content-padding);
}
.pc-subtitle {
  margin: 0 0 18px;
  color: var(--theme--foreground-subdued);
}
.pc-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.pc-filters select,
.pc-filters input,
.pc-sort-direction {
  height: 38px;
  padding: 0 11px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
  color: var(--theme--foreground);
}
.pc-search {
  min-width: 260px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding-left: 10px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
}
.pc-search input {
  min-width: 0;
  flex: 1;
  padding-left: 0;
  border: 0;
  outline: 0;
}
.pc-sort-direction {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.pc-count {
  margin-left: auto;
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.pc-card {
  overflow: auto;
  border: var(--theme--border-width) solid var(--theme--border-color);
  border-radius: var(--theme--border-radius);
  background: var(--theme--background);
}
.pc-card table {
  width: 100%;
  border-collapse: collapse;
}
.pc-card th,
.pc-card td {
  padding: 15px 14px;
  border-bottom: var(--theme--border-width) solid var(--theme--border-color);
  text-align: left;
  white-space: nowrap;
}
.pc-card th {
  color: var(--theme--foreground-subdued);
  background: var(--theme--background-subdued);
  font-size: 12px;
}
.pc-card th button {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.pc-card td {
  font-size: 14px;
}
.pc-card td strong,
.pc-card td small {
  display: block;
}
.pc-card td small {
  margin-top: 4px;
  color: var(--theme--foreground-subdued);
}
.pc-action {
  text-align: right !important;
}
.pc-row-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
.pc-delete-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 9px;
  border: 1px solid #d94b59;
  border-radius: var(--theme--border-radius);
  background: transparent;
  color: #c52f40;
  cursor: pointer;
}
.pc-delete-button:hover {
  background: #fff0f2;
}
.pc-status {
  display: inline-block;
  padding: 4px 9px;
  border-radius: 14px;
  font-size: 12px;
}
.pc-status.editing,
.pc-status.draft {
  color: #666;
  background: #e8eaed;
}
.pc-status.pending_review {
  color: #ad6c0c;
  background: #fff0d5;
}
.pc-status.approved {
  color: #2567bd;
  background: #e3efff;
}
.pc-status.published {
  color: #2b7c36;
  background: #e1f2e4;
}
.pc-loading,
.pc-empty {
  padding: 35px !important;
  text-align: center !important;
  color: var(--theme--foreground-subdued);
}
.pc-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  background: #0008;
}
.pc-modal-card {
  width: min(560px, calc(100vw - 32px));
  padding: 26px;
  border-radius: var(--theme--border-radius);
  background: var(--theme--background);
  box-shadow: 0 20px 70px #0006;
}
.pc-modal-card header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 22px;
}
.pc-modal-card h2 {
  margin: 0;
  font-size: 22px;
}
.pc-modal-card header p {
  margin: 5px 0;
  color: var(--theme--foreground-subdued);
}
.pc-modal-card header button {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 25px;
}
.pc-modal-card > label,
.pc-wiki-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 16px 0;
}
.pc-modal-card > label b,
.pc-wiki-field > b {
  font-weight: 700;
}
.pc-modal-card em {
  color: var(--theme--primary);
  font-style: normal;
}
.pc-modal-card input,
.pc-modal-card select {
  height: 44px;
  padding: 0 12px;
  border: var(--theme--border-width) solid var(--theme--border-color);
  border-radius: var(--theme--border-radius);
  background: var(--theme--background);
  color: var(--theme--foreground);
}
.pc-modal-card small {
  color: var(--theme--foreground-subdued);
  font-weight: 400;
}
.pc-mode-switch {
  display: flex;
  gap: 6px;
}
.pc-mode-switch button {
  padding: 7px 12px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background-subdued);
  color: var(--theme--foreground-subdued);
  cursor: pointer;
}
.pc-mode-switch button.active {
  border-color: var(--theme--primary);
  background: var(--theme--primary-background);
  color: var(--theme--primary);
  font-weight: 700;
}
.pc-modal-card fieldset {
  display: flex;
  gap: 24px;
  margin: 18px 0;
  padding: 14px;
  border: var(--theme--border-width) solid var(--theme--border-color);
  border-radius: var(--theme--border-radius);
}
.pc-modal-card fieldset label {
  display: flex;
  align-items: center;
  gap: 7px;
}
.pc-modal-card fieldset input {
  width: 17px;
  height: 17px;
}
.pc-modal-card legend {
  padding: 0 6px;
  font-weight: 700;
}
.pc-modal-card footer {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  margin-top: 22px;
}
.pc-modal-card footer .v-button:not(.secondary) {
  color: #fff;
}
.pc-delete-dialog dl {
  margin: 18px 0 0;
  border: 1px solid var(--theme--border-color);
  border-radius: var(--theme--border-radius);
}
.pc-delete-dialog dl > div {
  display: grid;
  grid-template-columns: 100px minmax(0, 1fr);
  gap: 12px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--theme--border-color);
}
.pc-delete-dialog dl > div:last-child {
  border-bottom: 0;
}
.pc-delete-dialog dt {
  color: var(--theme--foreground-subdued);
}
.pc-delete-dialog dd {
  margin: 0;
  overflow-wrap: anywhere;
  font-weight: 600;
}
.pc-delete-confirm {
  min-height: 40px;
  padding: 0 18px;
  border: 0;
  border-radius: var(--theme--border-radius);
  background: #c52f40;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}
.pc-delete-confirm:disabled {
  cursor: wait;
  opacity: 0.65;
}
.pc-toast {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 120;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border-radius: var(--theme--border-radius);
  background: #237b4b;
  color: #fff;
  box-shadow: 0 12px 35px #0003;
}
@media (max-width: 900px) {
  .pc-search {
    min-width: 100%;
  }
  .pc-count {
    margin-left: 0;
  }
  .pc-card {
    font-size: 12px;
  }
}
.pc-module {
  padding: 0 var(--content-padding) var(--content-padding);
}
.pc-subtitle {
  margin: 0 0 18px;
  color: var(--theme--foreground-subdued);
}
.pc-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.pc-filters select,
.pc-filters input,
.pc-sort-direction {
  height: 38px;
  padding: 0 11px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
  color: var(--theme--foreground);
}
.pc-search {
  min-width: 260px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding-left: 10px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
}
.pc-search input {
  min-width: 0;
  flex: 1;
  padding-left: 0;
  border: 0;
  outline: 0;
}
.pc-sort-direction {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.pc-count {
  margin-left: auto;
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.pc-card {
  overflow: auto;
  border: var(--theme--border-width) solid var(--theme--border-color);
  border-radius: var(--theme--border-radius);
  background: var(--theme--background);
}
.pc-card table {
  width: 100%;
  border-collapse: collapse;
}
.pc-card th,
.pc-card td {
  padding: 15px 14px;
  border-bottom: var(--theme--border-width) solid var(--theme--border-color);
  text-align: left;
  white-space: nowrap;
}
.pc-card th {
  color: var(--theme--foreground-subdued);
  background: var(--theme--background-subdued);
  font-size: 12px;
}
.pc-card th button {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.pc-card td {
  font-size: 14px;
}
.pc-card td strong,
.pc-card td small {
  display: block;
}
.pc-card td small {
  margin-top: 4px;
  color: var(--theme--foreground-subdued);
}
.pc-action {
  text-align: right !important;
}
.pc-status {
  display: inline-block;
  padding: 4px 9px;
  border-radius: 14px;
  font-size: 12px;
}
.pc-status.editing,
.pc-status.draft {
  color: #666;
  background: #e8eaed;
}
.pc-status.pending_review {
  color: #ad6c0c;
  background: #fff0d5;
}
.pc-status.rejected {
  color: #bb3442;
  background: #fde7e9;
}
.pc-status.approved {
  color: #2567bd;
  background: #e3efff;
}
.pc-status.published {
  color: #2b7c36;
  background: #e1f2e4;
}
.pc-reject-reason {
  max-width: 210px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #bb3442 !important;
}
.pc-loading,
.pc-empty {
  padding: 35px !important;
  text-align: center !important;
  color: var(--theme--foreground-subdued);
}
.pc-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  background: #0008;
}
.pc-modal-card {
  width: min(560px, calc(100vw - 32px));
  padding: 26px;
  border-radius: var(--theme--border-radius);
  background: var(--theme--background);
  box-shadow: 0 20px 70px #0006;
}
.pc-modal-card header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 22px;
}
.pc-modal-card h2 {
  margin: 0;
  font-size: 22px;
}
.pc-modal-card header p {
  margin: 5px 0;
  color: var(--theme--foreground-subdued);
}
.pc-modal-card header button {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 25px;
}
.pc-modal-card > label,
.pc-wiki-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 16px 0;
}
.pc-modal-card > label b,
.pc-wiki-field > b {
  font-weight: 700;
}
.pc-modal-card em {
  color: var(--theme--primary);
  font-style: normal;
}
.pc-modal-card input,
.pc-modal-card select {
  height: 44px;
  padding: 0 12px;
  border: var(--theme--border-width) solid var(--theme--border-color);
  border-radius: var(--theme--border-radius);
  background: var(--theme--background);
  color: var(--theme--foreground);
}
.pc-modal-card small {
  color: var(--theme--foreground-subdued);
  font-weight: 400;
}
.pc-mode-switch {
  display: flex;
  gap: 6px;
}
.pc-mode-switch button {
  padding: 7px 12px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background-subdued);
  color: var(--theme--foreground-subdued);
  cursor: pointer;
}
.pc-mode-switch button.active {
  border-color: var(--theme--primary);
  background: var(--theme--primary-background);
  color: var(--theme--primary);
  font-weight: 700;
}
.pc-modal-card fieldset {
  display: flex;
  gap: 24px;
  margin: 18px 0;
  padding: 14px;
  border: var(--theme--border-width) solid var(--theme--border-color);
  border-radius: var(--theme--border-radius);
}
.pc-modal-card fieldset label {
  display: flex;
  align-items: center;
  gap: 7px;
}
.pc-modal-card fieldset input {
  width: 17px;
  height: 17px;
}
.pc-modal-card legend {
  padding: 0 6px;
  font-weight: 700;
}
.pc-modal-card footer {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  margin-top: 22px;
}
.pc-modal-card footer .v-button:not(.secondary) {
  color: #fff;
}
@media (max-width: 900px) {
  .pc-search {
    min-width: 100%;
  }
  .pc-count {
    margin-left: 0;
  }
  .pc-card {
    font-size: 12px;
  }
}
.pc-nav {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  padding: 12px;
}
.pc-nav-title {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 10px 16px;
}
.pc-nav-title > .v-icon {
  color: var(--theme--primary);
}
.pc-nav-title div {
  display: flex;
  flex-direction: column;
}
.pc-nav-title small {
  margin-top: 2px;
  color: var(--theme--foreground-subdued);
}
.pc-nav .v-list-item > span {
  min-width: 25px;
  padding: 2px 7px;
  border-radius: 12px;
  background: var(--theme--background-normal);
  text-align: center;
  font-size: 11px;
}
.pc-nav-create {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 14px 7px;
  padding: 9px;
  border: 1px solid var(--theme--primary);
  border-radius: 6px;
  background: transparent;
  color: var(--theme--primary);
  font-weight: 700;
  cursor: pointer;
}
.pc-nav-help {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin: auto 7px 8px;
  padding: 11px;
  border-radius: 6px;
  background: var(--theme--background-normal);
  color: var(--theme--foreground-subdued);
}
.pc-nav-help p {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin: 0;
  font-size: 11px;
}
.pc-nav-help b {
  color: var(--theme--foreground);
}
.pc-wiki-cascade {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.pc-wiki-cascade label {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 5px;
}
.pc-wiki-cascade label > span {
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.pc-wiki-cascade select {
  width: 100%;
}
.pc-wiki-result {
  grid-column: 1/-1;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--theme--background-normal);
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.pc-wiki-result > .v-icon {
  color: var(--theme--primary);
}
.pc-wiki-result span {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}
.pc-wiki-result b {
  color: var(--theme--foreground);
}
@media (max-width: 620px) {
  .pc-wiki-cascade {
    grid-template-columns: 1fr;
  }
}
.pc-card td.pc-rejection {
  min-width: 180px;
  max-width: 300px;
  white-space: normal;
  word-break: break-word;
  color: #bb3442;
}
.pc-clickable-row {
  cursor: pointer;
  transition: background-color 0.15s ease;
}
.pc-clickable-row:hover,
.pc-clickable-row:focus-visible {
  background: var(--theme--background-normal);
}
.pc-clickable-row:focus-visible {
  outline: 2px solid var(--theme--primary);
  outline-offset: -2px;
}
</style>
