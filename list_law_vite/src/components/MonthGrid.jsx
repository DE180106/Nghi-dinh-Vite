// src/components/MonthGrid.js
import React from "react";
import "./MonthGrid.css";

export default function MonthGrid({ months = [], selectedMonth, onSelect }) {
  return (
    <div className="month">
      <div className="month__top">
        <div className="month__title">Chọn tháng hiệu lực</div>
        <div className="month__sub">Chọn 1–12 để lọc nghị định theo tháng</div>
      </div>

      <div className="month__grid">
        {months.map((m) => (
          <button
            key={m.month}
            type="button"
            className={`month__btn ${selectedMonth === m.month ? "isActive" : ""}`}
            onClick={() => onSelect(m.month)}
            title={`Tháng ${m.month} • ${m.count} nghị định`}
          >
            <div className="month__num">{m.month}</div>
            <div className="month__badge">{m.count}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
