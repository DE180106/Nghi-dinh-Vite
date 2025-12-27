// src/components/DecreeList.js
import React from "react";
import "./DecreeList.css";

export default function DecreeList({ monthLabel, items = [], selectedId, onSelect }) {
  return (
    <div className="decree">
      <div className="decree__top">
        <div className="decree__title">Danh sách nghị định</div>
        <div className="decree__sub">
          {monthLabel ? (
            <>
              Tháng: <b>{monthLabel}</b> • <b>{items.length}</b> nghị định
            </>
          ) : (
            "Chưa chọn tháng"
          )}
        </div>
      </div>

      <div className="decree__items">
        {!monthLabel ? (
          <div className="decree__empty">Chọn một tháng để xem nghị định có hiệu lực trong tháng đó.</div>
        ) : items.length === 0 ? (
          <div className="decree__empty">Không có nghị định hiệu lực trong tháng này.</div>
        ) : (
          items.map((it) => (
            <button
              key={it.id}
              type="button"
              className={`decree__item ${selectedId === it.id ? "isActive" : ""}`}
              onClick={() => onSelect(it.id)}
              title={it.title || ""}
            >
              <div className="decree__itemTitle">{it.title || "Nghị định"}</div>
              <div className="decree__itemMeta">
                Hiệu lực: {it.effectiveDate || it.effectiveDateRaw || "Không rõ"}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
