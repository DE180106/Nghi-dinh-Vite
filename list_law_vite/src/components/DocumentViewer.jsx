import React, { useMemo } from "react";
import DOMPurify from "dompurify";
import "./DocumentViewer.css";

export default function DocumentViewer({ item, html }) {
  const cleanHtml = useMemo(() => {
    return DOMPurify.sanitize(html || "", {
      USE_PROFILES: { html: true },
      ADD_TAGS: ["style"],              // giữ <style> của docx-preview
      ADD_ATTR: ["style", "class"],     // giữ style inline + class
    });
  }, [html]);

  if (!item) return null;

  return (
    <div className="viewer">
      <div className="viewer__header">
        <div className="viewer__title">Nội dung nghị định đã chọn</div>
        <div className="viewer__pill">
          Hiệu lực: <b>{item.effectiveDate || "Không rõ"}</b>
        </div>
      </div>

      <div className="viewer__meta">
        <div className="viewer__lawTitle">{item.title || "Nghị định"}</div>
      </div>

      <div
        className="viewer__html"
        dangerouslySetInnerHTML={{ __html: cleanHtml }}
      />
    </div>
  );
}
