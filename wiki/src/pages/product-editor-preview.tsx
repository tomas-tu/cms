import React, { useEffect, useState } from 'react';
import Layout from '@theme/Layout';
import './product-editor-preview.css';
import './product-table-colors.css';

const CMS_URL = 'http://localhost:8055';
export default function ProductEditorPreview() {
  const [html, setHtml] = useState('');
  const [title, setTitle] = useState('产品页面预览');
  const [error, setError] = useState('');
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    const token = sessionStorage.getItem('wiki-cms-token');
    if (!id) {
      setError('缺少内容记录 ID');
      return;
    }
    if (!token) {
      setError('请先从产品列表登录内容中心');
      return;
    }
    void fetch(
      `${CMS_URL}/items/product_page_translations/${id}?fields=title,editor_html`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
      .then(async (res) => {
        if (!res.ok) throw new Error('无法读取已保存内容');
        const item = (await res.json()).data;
        setTitle(item.title || '产品页面预览');
        if (!item.editor_html) throw new Error('该页面尚未保存富文本内容');
        setHtml(item.editor_html);
      })
      .catch((err) => setError(err.message));
  }, []);
  return (
    <Layout title={title}>
      <main className="savedWikiPreview">
        <div className="savedPreviewBadge">CMS 已保存内容预览</div>
        {error ? (
          <div className="savedPreviewError">
            <h2>无法打开预览</h2>
            <p>{error}</p>
          </div>
        ) : (
          <article dangerouslySetInnerHTML={{ __html: html }} />
        )}
      </main>
    </Layout>
  );
}
