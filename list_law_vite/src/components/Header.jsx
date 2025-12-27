// src/components/Header.js
import React from "react";
import "./Header.css";

export default function Header() {
  return (
    <header className="app-header">
      <div className="app-header__brand">
        <div className="app-header__title">Công cụ Tra cứu Ngày Có Hiệu Lực</div>
        <div className="app-header__subtitle">
          Tải file Word (.docx) và chọn “ngày có hiệu lực” để xem nội dung tương ứng.
        </div>
      </div>
    </header>
  );
}
