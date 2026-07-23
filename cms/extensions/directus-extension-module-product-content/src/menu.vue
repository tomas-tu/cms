<template>
  <private-view title="菜单管理">
    <template #headline><span>Content Studio</span></template>
    <template #navigation>
      <div class="wm-nav">
        <button @click="back"><v-icon name="arrow_back" />返回产品列表</button>
        <button class="active"><v-icon name="account_tree" />菜单管理</button>
        <button @click="openTemplates">
          <v-icon name="dashboard_customize" />模板管理
        </button>
        <div class="wm-help">
          <v-icon name="info" /><span
            ><b>排序说明</b>拖动页面，或使用上下按钮调整同一分类内的顺序。</span
          >
        </div>
      </div>
    </template>
    <template #actions>
      <v-button secondary @click="load"
        ><v-icon name="refresh" left />刷新</v-button
      >
      <v-button secondary @click="createPage"
        ><v-icon name="note_add" left />新增页面</v-button
      >
      <v-button @click="openMenuDialog('')"
        ><v-icon name="create_new_folder" left />新增菜单</v-button
      >
    </template>

    <main class="wm-page">
      <p>先按照正式 Wiki 菜单逐层选择位置，再管理该分类下的页面和顺序。</p>
      <v-notice v-if="error" type="danger">{{ error }}</v-notice>
      <div v-if="loading" class="wm-loading">
        <v-progress-circular indeterminate /> 正在加载菜单…
      </div>
      <div v-else class="wm-tree">
        <div class="wm-tree-head">
          <div>
            <b>网站菜单结构</b
            ><span
              >点击箭头展开；灰色“Wiki 文档”为只读，绿色“CMS 页面”可管理。</span
            >
          </div>
          <button
            :class="{ active: reorderMode }"
            @click="reorderMode = !reorderMode"
          >
            <v-icon name="swap_vert" />{{
              reorderMode ? "完成排序" : "调整顺序"
            }}
          </button>
        </div>
        <article
          v-for="row in flatTree"
          :key="row.node.fullPath"
          :data-item-id="row.item?.id"
          :draggable="reorderMode && !!row.item"
          :class="[
            'wm-tree-row',
            {
              reordering: reorderMode && row.item,
              dragging: draggedId === row.item?.id,
            },
          ]"
          :style="{ '--depth': row.depth }"
          @dragstart="row.item && dragStart(row.item, $event)"
          @dragend="draggedId = ''"
          @dragover="dragOver($event, row.item)"
          @drop="row.item && dropItem(row.item, $event)"
        >
          <button
            v-if="row.item && reorderMode"
            class="wm-toggle wm-drag-handle"
            title="按住拖动"
            @pointerdown="beginPointerSort(row.item, $event)"
          >
            <v-icon name="drag_indicator" /></button
          ><button
            v-else-if="row.node.children.length"
            class="wm-toggle"
            @click="toggle(row.node)"
          >
            <v-icon
              :name="
                expanded.has(row.node.fullPath)
                  ? 'expand_more'
                  : 'chevron_right'
              "
            /></button
          ><span v-else class="wm-toggle" />
          <v-icon
            :name="
              row.item
                ? 'description'
                : row.node.children.length || row.node.custom
                  ? 'folder'
                  : 'article'
            "
          />
          <div class="identity">
            <b>{{ row.item?.title || row.node.label }}</b
            ><small>{{ row.node.fullPath }}</small>
          </div>
          <span :class="['wm-kind', row.item ? 'managed' : 'readonly']">{{
            row.item
              ? "CMS 页面"
              : row.node.children.length || row.node.custom
                ? "分类菜单"
                : "Wiki 文档"
          }}</span>
          <div class="actions">
            <button
              v-if="!row.item"
              title="在此菜单下新增子菜单"
              @click="openMenuDialog(row.node.fullPath)"
            >
              <v-icon name="create_new_folder" />
            </button>
            <button
              v-if="!row.item"
              title="在此菜单下新增页面"
              @click="createAt(row.node.fullPath)"
            >
              <v-icon name="note_add" />
            </button>
            <button
              v-if="row.node.custom"
              title="修改菜单"
              @click="editMenuNode(row.node.custom)"
            >
              <v-icon name="drive_file_rename_outline" />
            </button>
            <button
              v-if="row.node.custom"
              class="danger"
              title="删除菜单"
              @click="removeMenuNode(row.node)"
            >
              <v-icon name="delete" />
            </button>
            <button
              v-if="row.item"
              title="同级上移"
              @click="moveItem(row.item, -1)"
            >
              <v-icon name="arrow_upward" />
            </button>
            <button
              v-if="row.item"
              title="同级下移"
              @click="moveItem(row.item, 1)"
            >
              <v-icon name="arrow_downward" />
            </button>
            <button
              v-if="row.item"
              title="修改菜单名称"
              @click="rename(row.item)"
            >
              <v-icon name="drive_file_rename_outline" />
            </button>
            <button v-if="row.item" title="编辑内容" @click="edit(row.item)">
              <v-icon name="edit" />
            </button>
            <button
              v-if="row.item"
              class="danger"
              title="删除菜单"
              @click="remove(row.item)"
            >
              <v-icon name="delete" />
            </button>
          </div>
        </article>
      </div>
      <div v-if="showMenuForm" class="wm-modal" @click.self="closeMenuDialog">
        <div>
          <header>
            <div>
              <h2>{{ menuForm.id ? "修改菜单" : "新增菜单" }}</h2>
              <p>菜单仅用于分类；创建产品内容请使用“新增页面”。</p>
            </div>
            <button @click="closeMenuDialog">×</button>
          </header>
          <label
            >上级菜单<input
              :value="menuForm.parentPath || '网站根目录'"
              disabled
          /></label>
          <label
            >菜单名称 <em>*</em
            ><input v-model="menuForm.label" placeholder="例如：安装指南"
          /></label>
          <label
            >路径标识 <em>*</em
            ><input
              v-model="menuForm.segment"
              placeholder="例如：installation-guide"
              :disabled="!!menuForm.id"
          /></label>
          <small>仅支持小写字母、数字和短横线，创建后不建议修改路径。</small>
          <footer>
            <v-button secondary @click="closeMenuDialog">取消</v-button>
            <v-button :loading="savingMenu" @click="saveMenuNode"
              >保存菜单</v-button
            >
          </footer>
        </div>
      </div>
      <div v-if="notice" class="wm-toast">{{ notice }}</div>
    </main>
  </private-view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useApi } from "@directus/extensions-sdk";

type Item = {
  id: string;
  wiki_doc: string;
  slug: string;
  category_path: string;
  sidebar_position: number;
  status: string;
  translationId?: string;
  title?: string;
};
type Group = { path: string; items: Item[] };
type MenuEntry = {
  id: number;
  path: string;
  parent_path?: string;
  label: string;
  sort: number;
};
type MenuNode = {
  segment: string;
  fullPath: string;
  label: string;
  children: MenuNode[];
  custom?: MenuEntry;
};
const api = useApi();
const items = ref<Item[]>([]),
  menuEntries = ref<MenuEntry[]>([]),
  wikiChoices = ref<Array<{ text: string; value: string }>>([]),
  selectedSegments = ref<string[]>([]),
  loading = ref(false),
  saving = ref(false),
  reorderMode = ref(false),
  error = ref(""),
  notice = ref(""),
  draggedId = ref("");
const showMenuForm = ref(false),
  savingMenu = ref(false),
  menuForm = ref({ id: 0, parentPath: "", label: "", segment: "" });
const groups = computed<Group[]>(() => {
  const map = new Map<string, Item[]>();
  for (const item of items.value) {
    const path =
      item.category_path || item.wiki_doc.split("/").slice(0, -1).join("/");
    if (!map.has(path)) map.set(path, []);
    map.get(path)!.push(item);
  }
  return [...map]
    .map(([path, list]) => ({
      path,
      items: list.sort(
        (a, b) =>
          a.sidebar_position - b.sidebar_position ||
          a.slug.localeCompare(b.slug),
      ),
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
});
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
function pretty(segment: string) {
  return (
    rootLabels[segment] ||
    segment
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}
const itemByPath = computed(
  () => new Map(items.value.map((item) => [item.wiki_doc, item])),
);
const menuEntryByPath = computed(
  () => new Map(menuEntries.value.map((entry) => [entry.path, entry])),
);
const menuTree = computed<MenuNode[]>(() => {
  const roots: MenuNode[] = [];
  const paths = [
    ...wikiChoices.value.map((choice) => String(choice.value || "")),
    ...items.value.map((item) => item.wiki_doc),
    ...menuEntries.value.map((entry) => entry.path),
  ];
  for (const value of new Set(paths)) {
    const parts = value.split("/").filter(Boolean);
    let nodes = roots,
      path = "";
    for (const segment of parts) {
      path = path ? `${path}/${segment}` : segment;
      let node = nodes.find((current) => current.segment === segment);
      if (!node) {
        node = {
          segment,
          fullPath: path,
          label:
            menuEntryByPath.value.get(path)?.label ||
            pathLabels[path] ||
            pretty(segment),
          children: [],
          custom: menuEntryByPath.value.get(path),
        };
        nodes.push(node);
      }
      const custom = menuEntryByPath.value.get(path);
      if (custom) {
        node.label = custom.label;
        node.custom = custom;
      }
      nodes = node.children;
    }
  }
  const order = Object.keys(rootLabels);
  const sort = (nodes: MenuNode[]) => {
    nodes.sort((a, b) => {
      const ai = order.indexOf(a.segment),
        bi = order.indexOf(b.segment);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
      const managedA = itemByPath.value.get(a.fullPath),
        managedB = itemByPath.value.get(b.fullPath);
      if (
        managedA &&
        managedB &&
        managedA.category_path === managedB.category_path
      )
        return (
          managedA.sidebar_position - managedB.sidebar_position ||
          a.label.localeCompare(b.label, "zh-CN")
        );
      return a.label.localeCompare(b.label, "zh-CN");
    });
    nodes.forEach((node) => sort(node.children));
  };
  sort(roots);
  return roots;
});
const menuLevels = computed(() => {
  const result: MenuNode[][] = [];
  let nodes = menuTree.value,
    index = 0;
  while (nodes.length) {
    result.push(nodes);
    const selected = selectedSegments.value[index];
    if (!selected) break;
    const node = nodes.find((value) => value.segment === selected);
    if (!node || !node.children.length) break;
    nodes = node.children;
    index++;
  }
  return result;
});
const selectedPath = computed(() => selectedSegments.value.join("/"));
const selectedBreadcrumb = computed(() => {
  const labels: string[] = [];
  let nodes = menuTree.value;
  for (const segment of selectedSegments.value) {
    const node = nodes.find((value) => value.segment === segment);
    if (!node) break;
    labels.push(node.label);
    nodes = node.children;
  }
  return labels.join(" › ");
});
const visibleGroups = computed(() =>
  selectedPath.value
    ? groups.value.filter((group) => group.path === selectedPath.value)
    : [],
);
const expanded = ref(new Set<string>());
const flatTree = computed(() => {
  const rows: Array<{ node: MenuNode; depth: number; item?: Item }> = [];
  const walk = (nodes: MenuNode[], depth: number) => {
    for (const node of nodes) {
      rows.push({ node, depth, item: itemByPath.value.get(node.fullPath) });
      if (node.children.length && expanded.value.has(node.fullPath))
        walk(node.children, depth + 1);
    }
  };
  walk(menuTree.value, 0);
  return rows;
});
function toggle(node: MenuNode) {
  const next = new Set(expanded.value);
  next.has(node.fullPath)
    ? next.delete(node.fullPath)
    : next.add(node.fullPath);
  expanded.value = next;
}
function selectLevel(index: number, event: Event) {
  selectedSegments.value = selectedSegments.value.slice(0, index);
  selectedSegments.value[index] = (event.target as HTMLSelectElement).value;
}
function levelLabel(index: number) {
  return index === 0
    ? "网站栏目"
    : index === 1
      ? "产品系列"
      : `第 ${index + 1} 级菜单`;
}
function levelPlaceholder(index: number) {
  return index === 0
    ? "请选择：主板、配件、耗材等"
    : index === 1
      ? "请选择产品系列"
      : "请选择下一级菜单";
}
async function load() {
  loading.value = true;
  error.value = "";
  try {
    const [response, field, menuResponse] = await Promise.all([
      api.get("/items/product_pages", {
        params: {
          fields:
            "id,wiki_doc,slug,category_path,sidebar_position,status,translations.id,translations.languages_code,translations.title",
          limit: -1,
        },
      }),
      api.get("/fields/product_pages/wiki_doc"),
      api
        .get("/items/product_menu_nodes", {
          params: {
            fields: "id,path,parent_path,label,sort",
            sort: "sort,label",
            limit: -1,
          },
        })
        .catch(() => ({ data: { data: [] } })),
    ]);
    wikiChoices.value = field.data.data?.meta?.options?.choices || [];
    menuEntries.value = menuResponse.data.data || [];
    items.value = (response.data.data || []).map((row: any) => {
      const translation =
        (row.translations || []).find(
          (value: any) => value.languages_code === "zh-Hans",
        ) || row.translations?.[0];
      return {
        id: row.id,
        wiki_doc: row.wiki_doc || `${row.category_path}/${row.slug}`,
        slug: row.slug,
        category_path: row.category_path,
        sidebar_position: Number(row.sidebar_position || 1),
        status: row.status,
        translationId: translation?.id,
        title: translation?.title,
      };
    });
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "菜单加载失败";
  } finally {
    loading.value = false;
  }
}
async function persist(group: Group, next: Item[]) {
  saving.value = true;
  error.value = "";
  try {
    await Promise.all(
      next.map((item, index) =>
        api.patch(`/items/product_pages/${item.id}`, {
          sidebar_position: index + 1,
        }),
      ),
    );
    next.forEach((item, index) => (item.sidebar_position = index + 1));
    items.value = [...items.value];
    notice.value = "菜单顺序已保存";
    window.setTimeout(() => (notice.value = ""), 2500);
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "顺序保存失败";
    await load();
  } finally {
    saving.value = false;
  }
}
function move(group: Group, index: number, offset: number) {
  const target = index + offset;
  if (target < 0 || target >= group.items.length) return;
  const next = [...group.items];
  [next[index], next[target]] = [next[target], next[index]];
  persist(group, next);
}
function dragStart(item: Item, event: DragEvent) {
  if (!reorderMode.value) {
    event.preventDefault();
    return;
  }
  draggedId.value = item.id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", item.id);
  }
}
function dragOver(event: DragEvent, target?: Item) {
  if (!reorderMode.value || !target || !draggedId.value) return;
  const source = items.value.find((item) => item.id === draggedId.value);
  if (!source || source.category_path !== target.category_path) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
}
function dropOn(group: Group, target: Item) {
  const sourceIndex = group.items.findIndex(
      (item) => item.id === draggedId.value,
    ),
    targetIndex = group.items.findIndex((item) => item.id === target.id);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
  const next = [...group.items];
  const [source] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, source);
  draggedId.value = "";
  persist(group, next);
}
function dropItem(target: Item, event: DragEvent) {
  event.preventDefault();
  if (!reorderMode.value) return;
  const source = items.value.find((item) => item.id === draggedId.value);
  if (!source || source.category_path !== target.category_path) {
    error.value = "只能调整同一分类下的页面顺序";
    draggedId.value = "";
    return;
  }
  const group = groups.value.find(
    (value) => value.path === target.category_path,
  );
  if (group) dropOn(group, target);
}
function beginPointerSort(item: Item, event: PointerEvent) {
  if (!reorderMode.value || saving.value) return;
  event.preventDefault();
  event.stopPropagation();
  draggedId.value = item.id;
  const handle = event.currentTarget as HTMLElement;
  handle.setPointerCapture?.(event.pointerId);
  document.body.style.userSelect = "none";
  document.body.style.cursor = "grabbing";
  const move = (moveEvent: PointerEvent) => {
    moveEvent.preventDefault();
    const element = document.elementFromPoint(
      moveEvent.clientX,
      moveEvent.clientY,
    ) as HTMLElement | null;
    document
      .querySelectorAll(".wm-tree-row.drop-target")
      .forEach((node) => node.classList.remove("drop-target"));
    const row = element?.closest<HTMLElement>(".wm-tree-row[data-item-id]");
    if (row && row.dataset.itemId !== item.id) row.classList.add("drop-target");
  };
  const stop = (upEvent: PointerEvent) => {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", stop);
    document.removeEventListener("pointercancel", cancel);
    document.body.style.userSelect = "";
    document.body.style.cursor = "";
    document
      .querySelectorAll(".wm-tree-row.drop-target")
      .forEach((node) => node.classList.remove("drop-target"));
    const element = document.elementFromPoint(
      upEvent.clientX,
      upEvent.clientY,
    ) as HTMLElement | null;
    const targetId = element?.closest<HTMLElement>(".wm-tree-row[data-item-id]")
      ?.dataset.itemId;
    const target = items.value.find((value) => value.id === targetId);
    if (target && target.id !== item.id) {
      if (target.category_path !== item.category_path)
        error.value = "只能调整同一分类下的页面顺序";
      else {
        const group = groups.value.find(
          (value) => value.path === item.category_path,
        );
        if (group) dropOn(group, target);
      }
    }
    draggedId.value = "";
    if (handle.hasPointerCapture?.(event.pointerId))
      handle.releasePointerCapture(event.pointerId);
  };
  const cancel = () => {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", stop);
    document.removeEventListener("pointercancel", cancel);
    document.body.style.userSelect = "";
    document.body.style.cursor = "";
    draggedId.value = "";
  };
  document.addEventListener("pointermove", move, { passive: false });
  document.addEventListener("pointerup", stop);
  document.addEventListener("pointercancel", cancel);
}
function rootLabel(path: string) {
  const root = path.split("/")[0];
  return (
    (
      {
        "board-docs": "主板",
        "accessories-docs": "配件",
        "filament-docs": "耗材",
        "panda-series": "Panda 系列",
        "more-series": "更多系列",
      } as Record<string, string>
    )[root] || "其他系列"
  );
}
function rootIcon(path: string) {
  const root = path.split("/")[0];
  return root === "board-docs"
    ? "developer_board"
    : root === "accessories-docs"
      ? "extension"
      : root === "filament-docs"
        ? "gesture"
        : root === "panda-series"
          ? "pets"
          : "category";
}
function statusLabel(status: string) {
  return (
    (
      { draft: "草稿", ready: "审核通过", published: "已发布" } as Record<
        string,
        string
      >
    )[status] || status
  );
}
function back() {
  window.location.href = "/admin/product-content";
}
function openTemplates() {
  window.location.href = "/admin/product-content/templates";
}
function createPage() {
  window.location.href = "/admin/product-content?create=1";
}
function createAt(parent: string) {
  window.location.href = `/admin/product-content?create=1&parent=${encodeURIComponent(parent)}`;
}
function openMenuDialog(parentPath: string) {
  menuForm.value = { id: 0, parentPath, label: "", segment: "" };
  showMenuForm.value = true;
}
function closeMenuDialog() {
  showMenuForm.value = false;
  menuForm.value = { id: 0, parentPath: "", label: "", segment: "" };
}
function editMenuNode(entry: MenuEntry) {
  menuForm.value = {
    id: entry.id,
    parentPath: entry.parent_path || "",
    label: entry.label,
    segment: entry.path.split("/").pop() || "",
  };
  showMenuForm.value = true;
}
async function saveMenuNode() {
  const label = menuForm.value.label.trim();
  const segment = menuForm.value.segment
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
  if (!label || !segment) {
    error.value = "请填写菜单名称和有效的路径标识";
    return;
  }
  const path = menuForm.value.parentPath
    ? `${menuForm.value.parentPath}/${segment}`
    : segment;
  if (
    !menuForm.value.id &&
    (menuEntries.value.some((entry) => entry.path === path) ||
      wikiChoices.value.some((choice) => String(choice.value) === path) ||
      items.value.some((item) => item.wiki_doc === path))
  ) {
    error.value = "该菜单路径已经存在";
    return;
  }
  savingMenu.value = true;
  error.value = "";
  const editing = Boolean(menuForm.value.id);
  try {
    if (menuForm.value.id) {
      await api.patch(`/items/product_menu_nodes/${menuForm.value.id}`, {
        label,
      });
    } else {
      await api.post("/items/product_menu_nodes", {
        path,
        parent_path: menuForm.value.parentPath || null,
        label,
        sort:
          menuEntries.value.filter(
            (entry) => (entry.parent_path || "") === menuForm.value.parentPath,
          ).length + 1,
      });
      if (menuForm.value.parentPath) {
        expanded.value = new Set([
          ...expanded.value,
          menuForm.value.parentPath,
        ]);
      }
    }
    closeMenuDialog();
    notice.value = editing ? "菜单已修改" : "菜单已新增";
    await load();
    window.setTimeout(() => (notice.value = ""), 2500);
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "菜单保存失败";
  } finally {
    savingMenu.value = false;
  }
}
async function removeMenuNode(node: MenuNode) {
  const entry = node.custom;
  if (!entry) return;
  if (
    node.children.length ||
    items.value.some((item) => item.category_path === entry.path)
  ) {
    error.value = "该菜单下仍有子菜单或产品页面，请先移动或删除下级内容";
    return;
  }
  if (!window.confirm(`确认删除菜单“${entry.label}”？`)) return;
  try {
    await api.delete(`/items/product_menu_nodes/${entry.id}`);
    menuEntries.value = menuEntries.value.filter(
      (item) => item.id !== entry.id,
    );
    notice.value = "菜单已删除";
    window.setTimeout(() => (notice.value = ""), 2500);
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "菜单删除失败";
  }
}
function edit(item: Item) {
  if (item.translationId)
    window.location.href = `/admin/product-content/${encodeURIComponent(item.translationId)}`;
}
function moveItem(item: Item, offset: number) {
  const group = groups.value.find((value) => value.path === item.category_path);
  if (!group) return;
  const index = group.items.findIndex((value) => value.id === item.id),
    target = index + offset;
  if (index < 0 || target < 0 || target >= group.items.length) return;
  move(group, index, offset);
}
async function rename(item: Item) {
  if (!item.translationId) return;
  const next = window
    .prompt("请输入新的菜单名称", item.title || item.slug)
    ?.trim();
  if (!next || next === item.title) return;
  try {
    await api.patch(`/items/product_page_translations/${item.translationId}`, {
      title: next,
    });
    item.title = next;
    items.value = [...items.value];
    notice.value = "菜单名称已修改";
    window.setTimeout(() => (notice.value = ""), 2500);
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "修改失败";
  }
}
async function remove(item: Item) {
  if (
    !window.confirm(
      `确认删除菜单“${item.title || item.slug}”？\n\n该操作会删除此 CMS 产品页面及其多语言内容，且不可撤销。`,
    )
  )
    return;
  try {
    await api.delete(`/items/product_pages/${item.id}`);
    items.value = items.value.filter((value) => value.id !== item.id);
    notice.value = "菜单已删除";
    window.setTimeout(() => (notice.value = ""), 2500);
  } catch (e: any) {
    error.value =
      e?.response?.data?.errors?.[0]?.message || e?.message || "删除失败";
  }
}
onMounted(load);
</script>

<style>
.wm-page {
  padding: 0 var(--content-padding) 60px;
}
.wm-page > p {
  margin: 0 0 18px;
  color: var(--theme--foreground-subdued);
}
.wm-loading,
.wm-empty {
  padding: 50px;
  text-align: center;
  color: var(--theme--foreground-subdued);
}
.wm-group {
  margin-bottom: 18px;
  border: 1px solid var(--theme--border-color);
  border-radius: 8px;
  background: var(--theme--background);
  overflow: hidden;
}
.wm-group > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 16px;
  background: var(--theme--background-subdued);
}
.wm-group > header > div {
  display: flex;
  align-items: center;
  gap: 9px;
}
.wm-group > header span {
  display: flex;
  flex-direction: column;
}
.wm-group > header small {
  margin-top: 2px;
  color: var(--theme--foreground-subdued);
  font-weight: 400;
}
.wm-group > header em {
  color: var(--theme--foreground-subdued);
  font-size: 12px;
  font-style: normal;
}
.wm-items article {
  display: grid;
  grid-template-columns: 25px 34px minmax(220px, 1fr) 90px auto;
  align-items: center;
  gap: 10px;
  padding: 12px 15px;
  border-top: 1px solid var(--theme--border-color);
  transition: 0.15s;
}
.wm-items article.dragging {
  opacity: 0.4;
}
.handle {
  cursor: grab;
  color: var(--theme--foreground-subdued);
}
.position {
  display: grid;
  width: 26px;
  height: 26px;
  place-items: center;
  border-radius: 50%;
  background: var(--theme--background-normal);
  font-size: 12px;
}
.identity {
  display: flex;
  min-width: 0;
  flex-direction: column;
}
.identity small {
  overflow: hidden;
  margin-top: 3px;
  color: var(--theme--foreground-subdued);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.status {
  justify-self: start;
  padding: 3px 8px;
  border-radius: 12px;
  background: #e8eaed;
  font-size: 11px;
}
.status.ready {
  color: #2567bd;
  background: #e3efff;
}
.status.published {
  color: #2b7c36;
  background: #e1f2e4;
}
.actions {
  display: flex;
  gap: 4px;
}
.actions button {
  display: grid;
  width: 31px;
  height: 31px;
  place-items: center;
  border: 1px solid var(--theme--border-color);
  border-radius: 5px;
  background: var(--theme--background);
  color: var(--theme--foreground);
  cursor: pointer;
}
.actions button:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}
.wm-toast {
  position: fixed;
  top: 70px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 18px;
  border: 1px solid #35954d;
  border-radius: 6px;
  background: var(--theme--background);
  color: #35954d;
  box-shadow: 0 8px 30px #0004;
}
.wm-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 20px;
  background: #0008;
}
.wm-modal > div {
  width: min(560px, 100%);
  padding: 24px;
  border-radius: 9px;
  background: var(--theme--background);
}
.wm-modal header {
  display: flex;
  justify-content: space-between;
}
.wm-modal header h2 {
  margin: 0;
}
.wm-modal header p {
  margin: 5px 0 16px;
  color: var(--theme--foreground-subdued);
}
.wm-modal header button {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 24px;
}
.wm-modal label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 14px 0;
  font-weight: 700;
}
.wm-modal input {
  height: 44px;
  padding: 0 11px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
  color: var(--theme--foreground);
}
.wm-modal em {
  color: #c43c4c;
}
.wm-modal > div > small {
  color: var(--theme--foreground-subdued);
}
.wm-modal footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 22px;
}
.wm-nav {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  padding: 12px;
}
.wm-nav > button {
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
.wm-nav > button.active {
  background: var(--theme--background-normal);
  color: var(--theme--primary);
  font-weight: 700;
}
.wm-help {
  display: flex;
  gap: 8px;
  margin: auto 5px 8px;
  padding: 11px;
  border-radius: 6px;
  background: var(--theme--background-normal);
  color: var(--theme--foreground-subdued);
}
.wm-help span {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11px;
}
.wm-help b {
  color: var(--theme--foreground);
}
.pc-nav-menu {
  margin-top: -7px;
}
@media (max-width: 760px) {
  .wm-items article {
    grid-template-columns: 24px 30px 1fr auto;
  }
  .wm-items .status {
    display: none;
  }
  .identity small {
    white-space: normal;
  }
  .wm-group > header small {
    display: none;
  }
}
.wm-cascade {
  display: grid;
  grid-template-columns: repeat(2, minmax(220px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
  padding: 18px;
  border: 1px solid var(--theme--border-color);
  border-radius: 8px;
  background: var(--theme--background);
}
.wm-cascade label {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.wm-cascade label > span {
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.wm-cascade select {
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
  color: var(--theme--foreground);
}
.wm-selection {
  grid-column: 1/-1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--theme--background-normal);
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.wm-selection span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.wm-selection b {
  color: var(--theme--foreground);
}
@media (max-width: 700px) {
  .wm-cascade {
    grid-template-columns: 1fr;
  }
}
.wm-tree {
  overflow: hidden;
  border: 1px solid var(--theme--border-color);
  border-radius: 8px;
  background: var(--theme--background);
}
.wm-tree-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  background: var(--theme--background-subdued);
}
.wm-tree-head > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.wm-tree-head span {
  color: var(--theme--foreground-subdued);
  font-size: 12px;
}
.wm-tree-head > button {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 11px;
  border: 1px solid var(--theme--border-color);
  border-radius: 6px;
  background: var(--theme--background);
  color: var(--theme--foreground);
  cursor: pointer;
}
.wm-tree-head > button.active {
  border-color: var(--theme--primary);
  background: var(--theme--primary-background);
  color: var(--theme--primary);
  font-weight: 700;
}
.wm-tree-row {
  display: grid;
  grid-template-columns: 28px 24px minmax(260px, 1fr) 85px auto;
  align-items: center;
  gap: 8px;
  min-height: 56px;
  padding: 8px 14px 8px calc(14px + var(--depth) * 24px);
  border-top: 1px solid var(--theme--border-color);
  transition:
    background 0.12s,
    opacity 0.12s;
}
.wm-tree-row.reordering {
  background: var(--theme--primary-background);
}
.wm-tree-row.dragging {
  opacity: 0.45;
}
.wm-tree-row.drop-target {
  outline: 2px solid var(--theme--primary);
  outline-offset: -2px;
  background: var(--theme--primary-background);
}
.wm-toggle {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--theme--foreground-subdued);
  cursor: pointer;
}
.wm-drag-handle {
  border: 1px solid var(--theme--primary);
  border-radius: 5px;
  background: var(--theme--background);
  color: var(--theme--primary);
  cursor: grab;
  touch-action: none;
}
.wm-drag-handle:active {
  cursor: grabbing;
}
.wm-kind {
  justify-self: start;
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 11px;
}
.wm-kind.managed {
  color: #2b7c36;
  background: #e1f2e4;
}
.wm-kind.readonly {
  color: var(--theme--foreground-subdued);
  background: var(--theme--background-normal);
}
.actions button.danger {
  color: #c43c4c;
}
@media (max-width: 760px) {
  .wm-tree-row {
    grid-template-columns: 28px 22px 1fr auto;
  }
  .wm-kind {
    display: none;
  }
  .wm-tree-head span {
    display: none;
  }
}
</style>
