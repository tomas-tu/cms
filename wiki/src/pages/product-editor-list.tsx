import React, { useEffect, useState } from 'react';
import Layout from '@theme/Layout';
import './product-editor-list.css';
import './product-workflow.css';

const CMS_URL = 'http://localhost:8055';
type Translation = {
  id: string;
  languages_code: string;
  title: string;
  editor_html?: string;
  workflow_status?: string;
};
type Product = {
  id: string;
  slug: string;
  status: string;
  date_updated?: string;
  translations: Translation[];
};

export default function ProductEditorList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showLogin, setShowLogin] = useState(false);
  const [editors, setEditors] = useState<Record<string, string>>({});
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('');

  const load = async (token: string) => {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [res, activityRes] = await Promise.all([
        fetch(
          `${CMS_URL}/items/product_pages?fields=id,slug,status,date_updated,translations.id,translations.languages_code,translations.title,translations.editor_html,translations.workflow_status&sort=-date_updated`,
          { headers },
        ),
        fetch(
          `${CMS_URL}/activity?filter[collection][_eq]=product_page_translations&fields=item,user.first_name,user.last_name,user.email&sort=-timestamp&limit=500`,
          { headers },
        ),
      ]);
      if (res.status === 401 || res.status === 403) {
        sessionStorage.removeItem('wiki-cms-token');
        setShowLogin(true);
        return;
      }
      if (!res.ok) throw new Error(await res.text());
      setProducts((await res.json()).data || []);
      if (activityRes.ok) {
        const map: Record<string, string> = {};
        for (const activity of (await activityRes.json()).data || []) {
          if (map[activity.item]) continue;
          const user = activity.user;
          map[activity.item] = user
            ? `${user.first_name || ''}${user.last_name || ''}`.trim() ||
              user.email ||
              '系统用户'
            : '系统用户';
        }
        setEditors(map);
      }
      setShowLogin(false);
    } catch {
      setError('无法连接内容中心，请确认 Directus 已启动');
      setShowLogin(true);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const token = sessionStorage.getItem('wiki-cms-token');
    if (token) void load(token);
    else setShowLogin(true);
  }, []);
  const login = async () => {
    setError('');
    try {
      const res = await fetch(`${CMS_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError('账号或密码错误');
        return;
      }
      const token = (await res.json()).data.access_token;
      sessionStorage.setItem('wiki-cms-token', token);
      await load(token);
    } catch {
      setError('无法连接内容中心，请先运行 yarn cms:up');
    }
  };
  const rows = products.flatMap((product) =>
    product.translations.map((tr) => ({ product, tr })),
  );
  return (
    <Layout title="产品内容列表" noFooter>
      <main className="productListPage">
        <header>
          <div>
            <h1>产品内容</h1>
            <p>管理产品介绍页面及多语言内容</p>
          </div>
          <div className="listHeaderActions">
            <a
              href="http://localhost:8055/admin/content/product_pages/+"
              target="_blank"
              rel="noreferrer"
            >
              ＋ 新增产品
            </a>
            <button
              onClick={() => {
                const token = sessionStorage.getItem('wiki-cms-token');
                if (token) void load(token);
                else setShowLogin(true);
              }}
            >
              刷新列表
            </button>
          </div>
        </header>
        <section className="productListCard">
          <table>
            <thead>
              <tr>
                <th>产品</th>
                <th>语言</th>
                <th>状态</th>
                <th>内容</th>
                <th>编辑人</th>
                <th>最后修改</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ product, tr }) => {
                const ws = tr.workflow_status || 'editing';
                const labels: Record<string, string> = {
                  editing: '编辑中',
                  draft: '草稿',
                  pending_review: '待发布',
                  approved: '审核通过',
                  published: '已发布',
                };
                return (
                  <tr key={tr.id}>
                    <td>
                      <b>{tr.title || product.slug}</b>
                      <small>{product.slug}</small>
                    </td>
                    <td>
                      {tr.languages_code === 'zh-Hans' ? '简体中文' : 'English'}
                    </td>
                    <td>
                      <span className={`status ${ws}`}>{labels[ws]}</span>
                    </td>
                    <td>{tr.editor_html ? '已有保存内容' : '尚未编辑'}</td>
                    <td>{editors[tr.id] || '—'}</td>
                    <td>
                      {product.date_updated
                        ? new Date(product.date_updated).toLocaleString('zh-CN')
                        : '—'}
                    </td>
                    <td>
                      <a
                        className="editProductButton"
                        href={`/zh/product-editor?id=${encodeURIComponent(tr.id)}&lang=${encodeURIComponent(tr.languages_code)}`}
                      >
                        编辑内容
                      </a>
                    </td>
                  </tr>
                );
              })}
              {!loading && !rows.length && (
                <tr>
                  <td colSpan={7} className="emptyRow">
                    暂无产品记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {loading && <div className="listLoading">正在加载…</div>}
        </section>
        {showLogin && (
          <div className="listLogin">
            <div>
              <h3>登录内容中心</h3>
              <p>登录后查看并编辑产品内容。</p>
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
                    if (e.key === 'Enter') void login();
                  }}
                />
              </label>
              {error && <em>{error}</em>}
              <button onClick={login}>登录</button>
            </div>
          </div>
        )}
      </main>
    </Layout>
  );
}
