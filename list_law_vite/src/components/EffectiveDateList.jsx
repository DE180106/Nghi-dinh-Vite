// src/components/EffectiveDateList.js
import React, { useMemo, useState } from "react";
import "./EffectiveDateList.css";

export default function EffectiveDateList({ groups = [], selectedId, onSelect }) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return groups;

    return groups.filter((g) => {
      const hitDate = (g.date || "").toLowerCase().includes(s);
      const hitTitle = (g.items || []).some((it) =>
        (it.title || "").toLowerCase().includes(s)
      );
      return hitDate || hitTitle;
    });
  }, [groups, q]);

  return (
    <div className="list">
      <div className="list__top">
        <div className="list__title">Danh sách ngày có hiệu lực</div>

        <input
          className="list__search"
          placeholder="Tìm theo ngày / tiêu đề…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <div className="list__count">
          {filtered.length}/{groups.length} ngày
        </div>
      </div>

      <div className="list__items">
        {filtered.length === 0 ? (
          <div className="list__empty">Chưa có dữ liệu (hãy upload file .docx).</div>
        ) : (
          filtered.map((g) => (
            <button
              type="button"
              key={g.id}
              className={`list__item ${selectedId === g.id ? "isActive" : ""}`}
              onClick={() => onSelect(g.id)}
              title={`Có ${g.count} nghị định`}
            >
              <div className="list__dateWrap">
                <div className="list__date">{g.date}</div>
                <div className="list__badge">{g.count}</div>
              </div>

              <div className="list__meta">
                <div className="list__lawTitle">{g.count} nghị định</div>
                <div className="list__hint">Click để xem danh sách nghị định</div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
