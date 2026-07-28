import React from 'react';

export default function CmsHtml({ html }: { html: string }) {
  return (
    <div
      className="cms-html-content"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
