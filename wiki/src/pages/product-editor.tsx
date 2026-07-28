import React, { useEffect, useRef, useState } from 'react';
import Layout from '@theme/Layout';
import './product-editor-v2.css';
import './product-editor-selection.css';
import './product-editor-parity.css';
import './product-table-colors.css';
import './product-workflow.css';

const titleImage =
  require('@site/docs/panda-series/module/panda-sense-pro-cms/img/panda-sense-pro-title.webp').default;
const packageImage =
  require('@site/docs/panda-series/module/panda-sense-pro-cms/img/baozhuang.webp').default;
const sizeImage =
  require('@site/docs/panda-series/module/panda-sense-pro-cms/img/size.webp').default;
const install1 =
  require('@site/docs/panda-series/module/panda-sense-pro-cms/img/install1.webp').default;
const install2 =
  require('@site/docs/panda-series/module/panda-sense-pro-cms/img/install2.webp').default;
const CMS_URL = 'http://localhost:8055';
const DEFAULT_TRANSLATION_ID = 'bd337b7e-55d7-4515-919f-74a57af7faa5';
const CMS_ACCESS_KEY = 'wiki-cms-access-token';
const CMS_REFRESH_KEY = 'wiki-cms-refresh-token';

const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);
const ImageIcon = () => (
  <Icon>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="9" r="2" />
    <path d="m21 15-5-5L5 20" />
  </Icon>
);
const LinkIcon = () => (
  <Icon>
    <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
  </Icon>
);
const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      })[char] || char,
  );
const imageSources: Record<string, string> = {
  'panda-sense-pro-title.webp': titleImage,
  'baozhuang.webp': packageImage,
  'size.webp': sizeImage,
  'install1.webp': install1,
  'install2.webp': install2,
};
const htmlFromCms = (item: Record<string, any>) =>
  `<h1>${escapeHtml(item.title)}</h1><div class="wiki-intro">${item.hero_image_name ? `<img class="wiki-product-image" src="${imageSources[item.hero_image_name] || ''}" alt="${escapeHtml(item.title)}" data-name="${escapeHtml(item.hero_image_name)}" draggable="true">` : ''}${item.download_url ? `<p>${item.languages_code === 'en' ? 'Download' : '打印件下载链接'}：<a href="${escapeHtml(item.download_url)}">${escapeHtml(item.download_label)}</a></p>` : ''}<h2>${item.languages_code === 'en' ? 'Introduction' : '产品简介'}</h2><p>${escapeHtml(item.introduction)}</p><h2>${item.languages_code === 'en' ? 'Specifications' : '技术规格'}</h2><table><thead><tr><th>${escapeHtml(item.title)}</th><th>${item.languages_code === 'en' ? 'Specification' : '规格'}</th></tr></thead><tbody>${(item.specs || []).map((row: any) => `<tr><td>${escapeHtml(row.label)}</td><td>${escapeHtml(row.value)}</td></tr>`).join('')}</tbody></table></div><h2>${item.languages_code === 'en' ? 'Features' : '产品特点'}</h2><ul>${(item.features || []).map((x: string) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`;

const initialHtml = `
  <h1>Panda Sense Pro（CMS 演示）</h1>
  <div class="wiki-intro">
    <img class="wiki-product-image" src="${titleImage}" alt="Panda Sense Pro 产品图" data-name="panda-sense-pro-title.webp" draggable="true">
    <p>打印件下载链接：<a href="https://github.com/bigtreetech/PandaSensePro">Panda Sense Pro 打印件</a></p>
    <h2>产品简介</h2>
    <p>本页由 cms-codegen 从结构化字段生成，用于验收「填表 → 生成 MDX → 测试站预览」流程。完整功能说明仍见 Panda Sense Pro 主文档。</p>
    <h2>技术规格</h2>
    <table><thead><tr><th>Panda Sense Pro（CMS 演示）</th><th>规格</th></tr></thead><tbody><tr><td>产品外形尺寸</td><td>117.12mm × 79.78mm × 73.67mm</td></tr><tr><td>电源输入</td><td>USB-C DC5V 2A</td></tr><tr><td>MCU</td><td>ESP32-S3-WROOM-1-N16R8</td></tr></tbody></table>
  </div>
  <h2>产品特点</h2>
  <ul><li>按模板字段编辑，无需手写 MDX</li><li>中英分字段维护</li><li>保存后可在测试环境预览</li></ul>
  <h2>包装清单</h2><img src="${packageImage}" alt="包装清单" data-name="baozhuang.webp" draggable="true" style="width:60%">
  <div class="wiki-warning"><b>注意</b><p>eTVOC 模块需要预热 5 分钟</p></div>
  <h2>产品尺寸</h2><img src="${sizeImage}" alt="产品尺寸" data-name="size.webp" draggable="true" style="width:60%">
  <h2>产品组装指南</h2><h3>安装屏幕与主板</h3><p>将屏幕连接主板后，将屏幕穿过壳体侧边的槽孔</p><img src="${install1}" alt="安装屏幕与主板" data-name="install1.webp" draggable="true" style="width:60%">
  <h3>安装打印按钮</h3><p>将打印按钮缺口朝上，穿过按键孔</p><div class="wiki-tip"><b>提示</b><p>演示 tip 字段会渲染为提示信息。</p></div><img src="${install2}" alt="安装打印按钮" data-name="install2.webp" draggable="true" style="width:60%">
`;

export default function ProductEditor() {
  const splitRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const editorScrollRef = useRef<HTMLDivElement>(null);
  const previewScrollRef = useRef<HTMLElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceFileRef = useRef<HTMLInputElement>(null);
  const draggedRef = useRef<HTMLImageElement | null>(null);
  const previousImageRef = useRef<HTMLImageElement | null>(null);
  const savedRange = useRef<Range | null>(null);
  const [html, setHtml] = useState(initialHtml);
  const [saved, setSaved] = useState(true);
  const [selectedImage, setSelectedImage] = useState<HTMLImageElement | null>(
    null,
  );
  const [selectedLink, setSelectedLink] = useState<HTMLAnchorElement | null>(
    null,
  );
  const [linkText, setLinkText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [selectedCell, setSelectedCell] = useState<HTMLTableCellElement | null>(
    null,
  );
  const [width, setWidth] = useState(60);
  const [leftWidth, setLeftWidth] = useState(50);
  const [cmsToken, setCmsToken] = useState('');
  const [cmsUser, setCmsUser] = useState('未登录');
  const [workflowStatus, setWorkflowStatus] = useState('editing');
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [history, setHistory] = useState<
    Array<{
      id: string;
      timestamp: string;
      action: string;
      user?: { first_name?: string; last_name?: string };
    }>
  >([]);
  const [showHistory, setShowHistory] = useState(false);
  const [pageTitle, setPageTitle] = useState('Panda Sense Pro（CMS 演示）');
  const [translationId, setTranslationId] = useState(DEFAULT_TRANSLATION_ID);
  const [editorLocale, setEditorLocale] = useState('zh-Hans');
  const [savingCms, setSavingCms] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent) => {
      const rect = splitRef.current?.getBoundingClientRect();
      if (!rect) return;
      const percent = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftWidth(Math.min(72, Math.max(28, percent)));
    };
    const stop = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', stop);
      document.body.classList.remove('resizingEditor');
    };
    document.body.classList.add('resizingEditor');
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', stop);
  };

  const syncScroll = () => {
    const source = editorScrollRef.current;
    const target = previewScrollRef.current;
    if (!source || !target) return;
    const sourceRange = source.scrollHeight - source.clientHeight;
    const targetRange = target.scrollHeight - target.clientHeight;
    const progress = sourceRange > 0 ? source.scrollTop / sourceRange : 0;
    target.scrollTop = progress * Math.max(0, targetRange);
  };

  useEffect(() => {
    if (editorRef.current && !editorRef.current.dataset.initialized) {
      editorRef.current.innerHTML = initialHtml;
      editorRef.current.dataset.initialized = 'true';
    }
  }, []);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    const lang = new URLSearchParams(window.location.search).get('lang');
    if (id) setTranslationId(id);
    if (lang) setEditorLocale(lang);
  }, []);
  useEffect(() => {
    void restoreCmsSession();
  }, [translationId]);
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(id);
  }, [notice]);
  const sync = () => {
    setHtml(editorRef.current?.innerHTML || '');
    setSaved(false);
  };
  useEffect(() => {
    if (saved) return;
    const id = window.setTimeout(() => setSaved(true), 700);
    return () => clearTimeout(id);
  }, [html, saved]);
  useEffect(() => {
    previousImageRef.current?.classList.remove('isSelected');
    if (selectedImage?.isConnected) {
      selectedImage.classList.add('isSelected');
      previousImageRef.current = selectedImage;
    } else previousImageRef.current = null;
  }, [selectedImage]);

  const rememberRange = () => {
    const selection = window.getSelection();
    if (
      selection?.rangeCount &&
      editorRef.current?.contains(selection.anchorNode)
    )
      savedRange.current = selection.getRangeAt(0).cloneRange();
  };
  const command = (name: string, value?: string) => {
    editorRef.current?.focus();
    if (savedRange.current) {
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(savedRange.current);
    }
    document.execCommand(name, false, value);
    sync();
  };
  const pointRange = (x: number, y: number) => {
    const doc = document as Document & {
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
      caretPositionFromPoint?: (
        x: number,
        y: number,
      ) => { offsetNode: Node; offset: number } | null;
    };
    if (doc.caretRangeFromPoint) return doc.caretRangeFromPoint(x, y);
    const pos = doc.caretPositionFromPoint?.(x, y);
    if (!pos) return null;
    const range = document.createRange();
    range.setStart(pos.offsetNode, pos.offset);
    range.collapse(true);
    return range;
  };
  const addFile = (file: File, range = savedRange.current) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = document.createElement('img');
      img.src = String(reader.result);
      img.alt = file.name.replace(/\.[^.]+$/, '');
      img.dataset.name = file.name;
      img.draggable = true;
      img.style.width = '60%';
      if (range && editorRef.current?.contains(range.commonAncestorContainer))
        range.insertNode(img);
      else editorRef.current?.append(img);
      img.after(document.createElement('p'));
      setSelectedImage(img);
      setWidth(60);
      sync();
    };
    reader.readAsDataURL(file);
  };
  const replaceImage = (file?: File) => {
    if (!file || !file.type.startsWith('image/') || !selectedImage) return;
    const target = selectedImage;
    const reader = new FileReader();
    reader.onload = () => {
      target.src = String(reader.result);
      target.alt = file.name.replace(/\.[^.]+$/, '');
      target.dataset.name = file.name;
      setSelectedImage(target);
      sync();
      if (replaceFileRef.current) replaceFileRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };
  const selectTarget = (target: EventTarget | null) => {
    if (
      target instanceof HTMLImageElement &&
      editorRef.current?.contains(target)
    ) {
      setSelectedImage(target);
      setSelectedLink(null);
      setWidth(parseInt(target.style.width) || 100);
      return;
    }
    setSelectedImage(null);
  };
  const selectLink = (target: EventTarget | null) => {
    const element = target instanceof Element ? target.closest('a') : null;
    if (
      element instanceof HTMLAnchorElement &&
      editorRef.current?.contains(element)
    ) {
      setSelectedImage(null);
      setSelectedLink(element);
      setLinkText(element.textContent || '');
      setLinkUrl(element.getAttribute('href') || '');
      return true;
    }
    setSelectedLink(null);
    return false;
  };
  const alignSelectedImage = (alignment: 'left' | 'center' | 'right') => {
    if (!selectedImage) return;
    if (alignment === 'center') {
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.display = 'block';
      selectedImage.style.margin = '16px auto';
      sync();
      return;
    }
    selectedImage.style.cssFloat = alignment;
    selectedImage.style.display = 'block';
    selectedImage.style.margin =
      alignment === 'left' ? '16px 20px 16px 0' : '16px 0 16px 20px';

    const parent = selectedImage.parentElement;
    let paragraph: HTMLElement | null = null;
    if (parent?.tagName === 'P') {
      paragraph = parent;
    } else {
      const next = selectedImage.nextElementSibling;
      if (next?.tagName === 'P') paragraph = next as HTMLElement;
      else {
        paragraph = document.createElement('p');
        paragraph.append(document.createElement('br'));
        selectedImage.after(paragraph);
      }
    }
    editorRef.current?.focus();
    const range = document.createRange();
    range.selectNodeContents(paragraph);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    savedRange.current = range.cloneRange();
    sync();
  };

  const connectCms = async (token: string, promptOnFailure = true) => {
    try {
      const [userRes, itemRes] = await Promise.all([
        fetch(`${CMS_URL}/users/me?fields=first_name,last_name,email`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(
          `${CMS_URL}/items/product_page_translations/${translationId}?fields=*`,
          { headers: { Authorization: `Bearer ${token}` } },
        ),
      ]);
      if (!userRes.ok || !itemRes.ok) throw new Error('登录已失效');
      const user = (await userRes.json()).data;
      const item = (await itemRes.json()).data;
      setCmsToken(token);
      localStorage.setItem(CMS_ACCESS_KEY, token);
      setCmsUser(
        `${user.first_name || ''}${user.last_name || ''}`.trim() || user.email,
      );
      setPageTitle(item.title || '产品内容');
      setWorkflowStatus(item.workflow_status || 'editing');
      const loadedHtml = item.editor_html || htmlFromCms(item);
      if (editorRef.current) {
        editorRef.current.innerHTML = loadedHtml;
        setHtml(loadedHtml);
      }
      setShowLogin(false);
      setLoginError('');
      return true;
    } catch (error) {
      localStorage.removeItem(CMS_ACCESS_KEY);
      setCmsToken('');
      if (promptOnFailure) {
        setLoginError(error instanceof Error ? error.message : '连接失败');
        setShowLogin(true);
      }
      return false;
    }
  };
  const refreshCmsAccess = async () => {
    const refreshToken = localStorage.getItem(CMS_REFRESH_KEY);
    if (!refreshToken) return '';
    try {
      const res = await fetch(`${CMS_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken, mode: 'json' }),
      });
      if (!res.ok) throw new Error();
      const body = await res.json();
      const token = body.data.access_token || '';
      if (!token) throw new Error();
      localStorage.setItem(CMS_ACCESS_KEY, token);
      if (body.data.refresh_token)
        localStorage.setItem(CMS_REFRESH_KEY, body.data.refresh_token);
      setCmsToken(token);
      return token;
    } catch {
      localStorage.removeItem(CMS_ACCESS_KEY);
      localStorage.removeItem(CMS_REFRESH_KEY);
      setCmsToken('');
      return '';
    }
  };
  const restoreCmsSession = async () => {
    const token =
      localStorage.getItem(CMS_ACCESS_KEY) ||
      sessionStorage.getItem('wiki-cms-token') ||
      '';
    if (token && (await connectCms(token, false))) {
      sessionStorage.removeItem('wiki-cms-token');
      return;
    }
    const refreshed = await refreshCmsAccess();
    if (refreshed && (await connectCms(refreshed, false))) return;
    setLoginError('');
    setShowLogin(true);
  };
  const loginCms = async () => {
    setLoginError('');
    try {
      const res = await fetch(`${CMS_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setLoginError('账号或密码错误');
        return;
      }
      const body = await res.json();
      localStorage.setItem(CMS_ACCESS_KEY, body.data.access_token);
      if (body.data.refresh_token)
        localStorage.setItem(CMS_REFRESH_KEY, body.data.refresh_token);
      await connectCms(body.data.access_token);
      setNotice({ type: 'success', text: '已登录内容中心' });
    } catch {
      setLoginError('无法连接 Directus，请先运行 yarn cms:up');
    }
  };
  const saveCms = async () => {
    if (!cmsToken) {
      setLoginError('');
      setShowLogin(true);
      return;
    }
    setSavingCms(true);
    setNotice({ type: 'info', text: '正在保存到 CMS…' });
    try {
      const content = editorRef.current?.innerHTML || '';
      const nextStatus =
        workflowStatus === 'editing' ? 'draft' : workflowStatus;
      const request = (token: string) =>
        fetch(`${CMS_URL}/items/product_page_translations/${translationId}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            editor_html: content,
            workflow_status: nextStatus,
          }),
        });
      let res = await request(cmsToken);
      if (res.status === 401) {
        const refreshed = await refreshCmsAccess();
        if (refreshed) res = await request(refreshed);
      }
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem(CMS_ACCESS_KEY);
        localStorage.removeItem(CMS_REFRESH_KEY);
        setCmsToken('');
        setShowLogin(true);
        setLoginError('登录已过期，请重新登录');
        setNotice(null);
        return;
      }
      if (!res.ok) throw new Error(await res.text());
      setSaved(true);
      setWorkflowStatus(nextStatus);
      setNotice({ type: 'success', text: '保存成功' });
    } catch (error) {
      setNotice({
        type: 'error',
        text: `保存失败：${error instanceof Error ? error.message : '无法连接 CMS'}`,
      });
    } finally {
      setSavingCms(false);
    }
  };
  const loadHistory = async () => {
    if (!cmsToken) {
      setShowLogin(true);
      return;
    }
    const url = `${CMS_URL}/activity?filter[collection][_eq]=product_page_translations&filter[item][_eq]=${translationId}&fields=id,timestamp,action,user.first_name,user.last_name&sort=-timestamp&limit=20`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${cmsToken}` },
    });
    if (!res.ok) {
      alert('无法读取修改记录');
      return;
    }
    setHistory((await res.json()).data || []);
    setShowHistory(true);
  };
  const changeWorkflow = async (next: 'pending_review' | 'approved') => {
    if (!cmsToken) {
      setShowLogin(true);
      return;
    }
    const payload =
      next === 'pending_review'
        ? {
            workflow_status: next,
            completed_by: cmsUser,
            completed_at: new Date().toISOString(),
          }
        : {
            workflow_status: next,
            reviewed_by: cmsUser,
            reviewed_at: new Date().toISOString(),
          };
    try {
      const res = await fetch(
        `${CMS_URL}/items/product_page_translations/${translationId}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${cmsToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) throw new Error(await res.text());
      setWorkflowStatus(next);
      setNotice({
        type: 'success',
        text: next === 'pending_review' ? '已提交待发布' : '审核通过',
      });
    } catch (error) {
      setNotice({
        type: 'error',
        text: `操作失败：${error instanceof Error ? error.message : '未知错误'}`,
      });
    }
  };
  const workflowLabel: Record<string, string> = {
    editing: '编辑中',
    draft: '草稿',
    pending_review: '待发布',
    approved: '审核通过',
    published: '已发布',
  };
  const tableRow = (where: 'before' | 'after', cell = selectedCell) => {
    const row = cell?.closest('tr');
    if (!row) return;
    const next = row.cloneNode(true) as HTMLTableRowElement;
    Array.from(next.cells).forEach((cell) => (cell.textContent = ''));
    where === 'before' ? row.before(next) : row.after(next);
    setSelectedCell(next.cells[0]);
    sync();
    next.cells[0]?.focus();
  };
  const deleteRow = () => {
    const row = selectedCell?.closest('tr');
    const body = row?.parentElement;
    if (row && body && body.children.length > 1) {
      row.remove();
      setSelectedCell(null);
      sync();
    }
  };
  const colorRow = (color: string) => {
    const row = selectedCell?.closest('tr');
    if (!row) return;
    row.style.backgroundColor = color;
    Array.from(row.cells).forEach(
      (cell) => (cell.style.backgroundColor = color),
    );
    sync();
  };

  return (
    <Layout title="Panda Sense Pro 内容编辑" noFooter>
      <div
        ref={splitRef}
        className="splitEditor"
        style={
          { '--editor-left-width': `${leftWidth}%` } as React.CSSProperties
        }
      >
        <header className="editorHeader">
          <div>
            <b>产品内容编辑</b>
            <span>{pageTitle}</span>
          </div>
          <small>
            <i className={saved ? 'saved' : ''} />
            {saved ? '所有更改已保存' : '有未保存更改'} · {cmsUser} ·{' '}
            <b className={`workflowBadge ${workflowStatus}`}>
              {workflowLabel[workflowStatus]}
            </b>
          </small>
          <a href="http://localhost:8055/admin/product-content">← 产品列表</a>
          <a
            href={`/${editorLocale === 'en' ? 'en' : 'zh'}/product-editor-preview?id=${encodeURIComponent(translationId)}`}
          >
            打开已保存预览 →
          </a>
          <button className="historyButton" onClick={loadHistory}>
            修改记录
          </button>
          {workflowStatus === 'draft' && (
            <button
              className="completeButton"
              onClick={() => changeWorkflow('pending_review')}
            >
              已编辑完成
            </button>
          )}
          {workflowStatus === 'pending_review' && (
            <button
              className="approveButton"
              onClick={() => changeWorkflow('approved')}
            >
              审核通过
            </button>
          )}
          <button onClick={saveCms} disabled={savingCms}>
            {savingCms ? '保存中…' : '保存到 CMS'}
          </button>
        </header>

        <section className="editPane">
          <div className="paneTitle">
            <div>
              <b>编辑内容</b>
              <span>所见即所得编辑</span>
            </div>
          </div>
          <div className="richToolbar" onMouseDown={rememberRange}>
            <select
              defaultValue="p"
              onChange={(e) => command('formatBlock', e.target.value)}
            >
              <option value="p">正文</option>
              <option value="h1">标题 1</option>
              <option value="h2">标题 2</option>
              <option value="h3">标题 3</option>
            </select>
            <i />
            <button onClick={() => command('bold')}>
              <b>B</b>
            </button>
            <button onClick={() => command('italic')}>
              <em>I</em>
            </button>
            <button onClick={() => command('underline')}>
              <u>U</u>
            </button>
            <i />
            <button
              title="无序列表"
              onClick={() => command('insertUnorderedList')}
            >
              • ☰
            </button>
            <button
              title="有序列表"
              onClick={() => command('insertOrderedList')}
            >
              1. ☰
            </button>
            <i />
            <button title="上传图片" onClick={() => fileRef.current?.click()}>
              <ImageIcon />
            </button>
            <button
              className="toolbarLinkButton"
              title="添加或编辑链接"
              aria-label="添加或编辑链接"
              onClick={() => {
                const url = prompt('请输入链接地址');
                if (url) command('createLink', url);
              }}
            >
              <LinkIcon />
              <span>链接</span>
            </button>
            <span />
            <button onClick={() => command('undo')}>↶</button>
            <button onClick={() => command('redo')}>↷</button>
            <input
              ref={fileRef}
              hidden
              type="file"
              accept="image/*"
              multiple
              onChange={(e) =>
                Array.from(e.target.files || []).forEach((f) => addFile(f))
              }
            />
          </div>
          <div
            className="editorScroll"
            ref={editorScrollRef}
            onScroll={syncScroll}
          >
            <div
              ref={editorRef}
              className="editableDocument"
              contentEditable
              suppressContentEditableWarning
              onInput={sync}
              onKeyUp={rememberRange}
              onMouseUp={rememberRange}
              onMouseDown={(e) => {
                if (e.target instanceof HTMLImageElement)
                  selectTarget(e.target);
              }}
              onClick={(e) => {
                if (e.target instanceof HTMLTableCellElement) {
                  setSelectedCell(e.target);
                  setSelectedImage(null);
                  setSelectedLink(null);
                  return;
                }
                setSelectedCell(null);
                if (selectLink(e.target)) {
                  e.preventDefault();
                  return;
                }
                if (!(e.target instanceof HTMLImageElement))
                  selectTarget(e.target);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  const node = window.getSelection()?.anchorNode;
                  const element =
                    node instanceof Element ? node : node?.parentElement;
                  const cell = element?.closest('td,th');
                  if (cell instanceof HTMLTableCellElement) {
                    const table = cell.closest('table');
                    const cells = table
                      ? Array.from(table.querySelectorAll('td,th'))
                      : [];
                    if (cells.at(-1) === cell) {
                      e.preventDefault();
                      tableRow('after', cell);
                    }
                  }
                }
              }}
              onDragStart={(e) => {
                if (e.target instanceof HTMLImageElement) {
                  draggedRef.current = e.target;
                  e.target.classList.add('isDragging');
                  e.dataTransfer.effectAllowed = 'move';
                }
              }}
              onDragEnd={() => {
                draggedRef.current?.classList.remove('isDragging');
                draggedRef.current = null;
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = e.dataTransfer.files.length
                  ? 'copy'
                  : 'move';
              }}
              onDrop={(e) => {
                e.preventDefault();
                const range = pointRange(e.clientX, e.clientY);
                const files = Array.from(e.dataTransfer.files).filter((f) =>
                  f.type.startsWith('image/'),
                );
                if (files.length) {
                  files.forEach((f) => addFile(f, range?.cloneRange()));
                  return;
                }
                if (
                  draggedRef.current &&
                  range &&
                  !draggedRef.current.contains(range.commonAncestorContainer)
                ) {
                  range.insertNode(draggedRef.current);
                  sync();
                }
              }}
            />
          </div>
          {selectedImage && (
            <div className="imageTools">
              <b>
                <i /> 已选中图片
              </b>
              <span>{selectedImage.dataset.name || selectedImage.alt}</span>
              <button
                className="closeImageTools"
                title="取消选择"
                onClick={() => setSelectedImage(null)}
              >
                ×
              </button>
              <label>
                宽度{' '}
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={width}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setWidth(n);
                    selectedImage.style.width = `${n}%`;
                    sync();
                  }}
                />{' '}
                {width}%
              </label>
              <div>
                <button
                  className="replaceImage"
                  onClick={() => replaceFileRef.current?.click()}
                >
                  <ImageIcon /> 替换图片
                </button>
                <input
                  ref={replaceFileRef}
                  hidden
                  type="file"
                  accept="image/*"
                  onChange={(e) => replaceImage(e.target.files?.[0])}
                />
                <button
                  title="图片靠左，文字环绕在右侧"
                  onClick={() => alignSelectedImage('left')}
                >
                  左对齐
                </button>
                <button
                  title="图片居中，不环绕文字"
                  onClick={() => alignSelectedImage('center')}
                >
                  居中
                </button>
                <button
                  title="图片靠右，文字环绕在左侧"
                  onClick={() => alignSelectedImage('right')}
                >
                  右对齐
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    selectedImage.remove();
                    setSelectedImage(null);
                    sync();
                  }}
                >
                  删除图片
                </button>
              </div>
            </div>
          )}
          {selectedLink && (
            <div className="linkTools">
              <b>编辑链接</b>
              <label>
                显示文字
                <input
                  value={linkText}
                  onChange={(e) => {
                    setLinkText(e.target.value);
                    selectedLink.textContent = e.target.value;
                    sync();
                  }}
                />
              </label>
              <label>
                链接地址
                <input
                  value={linkUrl}
                  onChange={(e) => {
                    setLinkUrl(e.target.value);
                    selectedLink.setAttribute('href', e.target.value);
                    sync();
                  }}
                />
              </label>
              <button
                onClick={() =>
                  window.open(
                    selectedLink.href,
                    '_blank',
                    'noopener,noreferrer',
                  )
                }
              >
                测试链接 ↗
              </button>
              <button
                className="danger"
                onClick={() => {
                  selectedLink.replaceWith(
                    document.createTextNode(selectedLink.textContent || ''),
                  );
                  setSelectedLink(null);
                  sync();
                }}
              >
                解除链接
              </button>
              <button
                className="closeLinkTools"
                onClick={() => setSelectedLink(null)}
              >
                ×
              </button>
            </div>
          )}
          {selectedCell && (
            <div className="tableTools">
              <b>表格行操作</b>
              <label className="rowColor">
                背景色
                <input
                  type="color"
                  defaultValue="#ffffff"
                  onChange={(e) => colorRow(e.target.value)}
                />
              </label>
              <button
                className="colorDot gray"
                title="浅灰色"
                onClick={() => colorRow('#f1f3f5')}
              />
              <button
                className="colorDot green"
                title="浅绿色"
                onClick={() => colorRow('#eaf6eb')}
              />
              <button
                className="colorDot yellow"
                title="浅黄色"
                onClick={() => colorRow('#fff7d6')}
              />
              <button onClick={() => colorRow('')}>清除颜色</button>
              <button onClick={() => tableRow('before')}>
                ＋ 上方新增一行
              </button>
              <button onClick={() => tableRow('after')}>＋ 下方新增一行</button>
              <button className="danger" onClick={deleteRow}>
                删除当前行
              </button>
              <button onClick={() => setSelectedCell(null)}>×</button>
            </div>
          )}
        </section>
        {showLogin && (
          <div className="cmsModal">
            <div>
              <h3>登录内容中心</h3>
              <p>登录后可保存草稿、继续编辑并记录操作人。</p>
              <label>
                邮箱
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                密码
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void loginCms();
                  }}
                />
              </label>
              {loginError && <em>{loginError}</em>}
              <footer>
                <button onClick={() => setShowLogin(false)}>取消</button>
                <button onClick={loginCms}>登录</button>
              </footer>
            </div>
          </div>
        )}
        {showHistory && (
          <div className="cmsModal">
            <div className="historyModal">
              <h3>修改记录</h3>
              {history.length ? (
                history.map((item) => (
                  <div className="historyItem" key={item.id}>
                    <b>{item.action === 'update' ? '更新内容' : item.action}</b>
                    <span>
                      {item.user
                        ? `${item.user.first_name || ''}${item.user.last_name || ''}`
                        : '系统用户'}
                    </span>
                    <time>
                      {new Date(item.timestamp).toLocaleString('zh-CN')}
                    </time>
                  </div>
                ))
              ) : (
                <p>暂无修改记录</p>
              )}
              <footer>
                <button onClick={() => setShowHistory(false)}>关闭</button>
              </footer>
            </div>
          </div>
        )}
        {notice && (
          <div className={`cmsNotice ${notice.type}`}>
            {notice.type === 'success'
              ? '✓'
              : notice.type === 'error'
                ? '!'
                : '…'}{' '}
            {notice.text}
          </div>
        )}

        <div
          className="paneResizer"
          role="separator"
          aria-label="调整编辑区和预览区宽度"
          aria-valuenow={Math.round(leftWidth)}
          onPointerDown={startResize}
        >
          <span>⋮</span>
        </div>

        <section className="previewPane">
          <div className="paneTitle">
            <div>
              <b>实时预览</b>
              <span>与 Wiki 正式页面样式一致</span>
            </div>
            <span className="liveDot">实时</span>
          </div>
          <div className="wikiPreviewShell">
            <aside className="wikiSidebar">
              <b>Panda Series</b>
              <span>返回首页</span>
              <span>产品系列</span>
              <span className="current">Panda Sense Pro</span>
              <span>快速入门</span>
              <span>故障排查</span>
            </aside>
            <main className="wikiArticle" ref={previewScrollRef}>
              <nav>主页 › Panda Series › Module › Panda Sense Pro</nav>
              <article dangerouslySetInnerHTML={{ __html: html }} />
            </main>
          </div>
        </section>
      </div>
    </Layout>
  );
}
