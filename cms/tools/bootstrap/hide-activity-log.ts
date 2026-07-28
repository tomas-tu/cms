/**
 * Hide Directus right sidebar rail + sticky 「活动日志」.
 * Applied via Project Settings → Custom CSS.
 */
import { api } from './client';

const MARKER = '/* wiki-cms: hide-activity-log */';
const RULE = `${MARKER}
/* Sticky activity toggle inside the right rail */
.notifications-preview {
  display: none !important;
}
/* Collapsed right rail still reserves ~60px — remove the whole sidebar */
.private-view #sidebar {
  display: none !important;
  flex-basis: 0 !important;
  width: 0 !important;
  min-width: 0 !important;
  border: none !important;
  transform: none !important;
}
/* Header button that opens the right sidebar */
.header-bar .sidebar-toggle,
.actions .action-buttons .sidebar-toggle {
  display: none !important;
}
`;

export async function hideActivityLogSidebar(token: string) {
  const res = await api('/settings?fields=custom_css', { token });
  if (!res.ok) {
    throw new Error(`read settings failed: ${res.status} ${await res.text()}`);
  }
  const body = (await res.json()) as { data?: { custom_css?: string | null } };
  const current = body.data?.custom_css || '';
  const without = current
    .replace(
      /\/\* wiki-cms: hide-activity-log \*\/[\s\S]*?(?=\/\* wiki-cms:|$)/g,
      '',
    )
    .trimEnd();
  const next = `${without}\n\n${RULE}`.trim() + '\n';

  if (next === current) {
    console.log(
      '[cms-bootstrap] activity sidebar already hidden via custom_css',
    );
    return;
  }

  const patch = await api('/settings', {
    method: 'PATCH',
    token,
    body: { custom_css: next },
  });
  if (!patch.ok) {
    throw new Error(
      `patch settings failed: ${patch.status} ${await patch.text()}`,
    );
  }
  console.log(
    '[cms-bootstrap] hid Directus right sidebar rail + 「活动日志」 via custom_css',
  );
}
