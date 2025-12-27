// src/App.js
import React, { useMemo, useRef, useState, useEffect } from "react";
import * as mammoth from "mammoth";

import Header from "./components/Header";
import Footer from "./components/Footer";
import UploadCard from "./components/UploadCard";
import MonthGrid from "./components/MonthGrid";
import DecreeList from "./components/DecreeList";
import DocumentViewer from "./components/DocumentViewer";
import "./App.css";

import {
  parseDocsFromRawText,
  decorateHtmlWithAnchors,
  extractHtmlForAnchor,
} from "./utils/parser";

import { renderAsync } from "docx-preview";

function getMonthFromDDMMYYYY(s) {
  const m = String(s || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const month = Number(m[2]);
  if (!Number.isFinite(month) || month < 1 || month > 12) return null;
  return month;
}

function sortByDateThenTitle(a, b) {
  const da = String(a.effectiveDate || "").trim();
  const db = String(b.effectiveDate || "").trim();

  const ma = da.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const mb = db.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  const ka = ma
    ? `${ma[3]}-${String(ma[2]).padStart(2, "0")}-${String(ma[1]).padStart(
        2,
        "0"
      )}`
    : "";
  const kb = mb
    ? `${mb[3]}-${String(mb[2]).padStart(2, "0")}-${String(mb[1]).padStart(
        2,
        "0"
      )}`
    : "";

  if (ka && kb && ka !== kb) return ka.localeCompare(kb);
  return String(a.title || "").localeCompare(String(b.title || ""));
}

export default function App() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const [docs, setDocs] = useState([]);
  const [fullHtml, setFullHtml] = useState("");
  const [docCss, setDocCss] = useState("");

  // QUAN TRỌNG: parse xong KHÔNG auto chọn gì cả
  const [selectedMonth, setSelectedMonth] = useState(null); // null => chưa chọn
  const [selectedDocId, setSelectedDocId] = useState(null); // null => chưa chọn

  const viewerWrapRef = useRef(null);

  const monthGroups = useMemo(() => {
    const base = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      label: `Tháng ${i + 1}`,
      items: [],
      count: 0,
    }));

    docs.forEach((it) => {
      const mm = getMonthFromDDMMYYYY(it.effectiveDate);
      if (!mm) return;
      base[mm - 1].items.push(it);
    });

    base.forEach((g) => {
      g.items.sort(sortByDateThenTitle);
      g.count = g.items.length;
    });

    return base;
  }, [docs]);

  const selectedGroup = useMemo(() => {
    if (!selectedMonth) return null;
    return monthGroups.find((g) => g.month === selectedMonth) || null;
  }, [monthGroups, selectedMonth]);

  const selectedDoc = useMemo(() => {
    if (!selectedGroup || !selectedDocId) return null;
    return selectedGroup.items.find((x) => x.id === selectedDocId) || null;
  }, [selectedGroup, selectedDocId]);

  const selectedHtml = useMemo(() => {
  if (!selectedDoc) return "";
  const fragment = extractHtmlForAnchor(fullHtml, selectedDoc.anchorId);
  // Ghép CSS docx-preview + fragment để màu/format vẫn còn
  return `${docCss || ""}${fragment || ""}`;
}, [docCss, fullHtml, selectedDoc]);


  function onPickFile(f) {
    setFile(f || null);

    // reset tất cả
    setDocs([]);
    setFullHtml("");
    setSelectedMonth(null);
    setSelectedDocId(null);

    setError("");
    setStatus(f ? "Đã chọn file. Bấm “Đọc & trích…” để xử lý." : "");
  }

  async function onParse() {
    setError("");
    setStatus("");

    // reset selection trước khi parse
    setDocs([]);
    setFullHtml("");
    setSelectedMonth(null);
    setSelectedDocId(null);

    if (!file) {
      setError("Vui lòng chọn file .docx trước.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".docx")) {
      setError("Định dạng không đúng. Vui lòng chọn file .docx.");
      return;
    }

    try {
      setStatus("Đang đọc file Word…");
      const arrayBuffer = await file.arrayBuffer();

      setStatus("Đang chuyển Word → HTML (giữ bảng)...");
      // Render DOCX -> HTML giữ màu bằng docx-preview
      setStatus("Đang chuyển Word → HTML (giữ bảng + màu)...");
      const bodyContainer = document.createElement("div");
      const styleContainer = document.createElement("div");

      // docx-preview sẽ đổ CSS vào styleContainer (thường là <style>...)
      await renderAsync(arrayBuffer, bodyContainer, styleContainer, {
        inWrapper: false,
        ignoreWidth: false,
        ignoreHeight: false,
      });

      const bodyHtml = bodyContainer.innerHTML || "";
      const cssHtml = styleContainer.innerHTML || "";

      setDocCss(cssHtml);

      // Gắn anchor vào BODY (không gắn vào CSS)
      const decoratedBody = decorateHtmlWithAnchors(bodyHtml);
      setFullHtml(decoratedBody);

      setStatus("Đang tách nghị định và trích “Hiệu lực: …”...");
      const textRes = await mammoth.extractRawText({ arrayBuffer });
      const rawText = textRes.value || "";

      const parsedDocs = parseDocsFromRawText(rawText);
      if (!parsedDocs.length) {
        setStatus("");
        setError(
          "Không tách được nghị định/hiệu lực từ file. Hãy kiểm tra trong file có dạng “<số>. Nghị định …” và có “Hiệu lực: …”."
        );
        return;
      }

      setDocs(parsedDocs);
      setStatus(
        `Hoàn tất. Tìm thấy ${parsedDocs.length} nghị định. (Chọn tháng để xem danh sách)`
      );
    } catch (e) {
      setStatus("");
      setError(`Có lỗi khi đọc file: ${e?.message || String(e)}`);
    }
  }

  // Khi chọn nghị định => auto cuộn xuống viewer (để đúng “bên dưới cùng”)
  useEffect(() => {
    if (!selectedDoc) return;
    const el = viewerWrapRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedDoc]);

  return (
    <div className="app-shell">
      <Header />

      <main className="app-main">
        <div className="app-container">
          <UploadCard
            fileName={file?.name || ""}
            onPickFile={onPickFile}
            onParse={onParse}
            disabledParse={!file}
            statusText={status}
            errorText={error}
          />

          {/* TOP: chỉ có chọn tháng + danh sách nghị định */}
          <div className="app-gridTop">
            <MonthGrid
              months={monthGroups}
              selectedMonth={selectedMonth}
              onSelect={(m) => {
                setSelectedMonth(m); // chỉ chọn tháng
                setSelectedDocId(null); // đổi tháng => chưa chọn nghị định
              }}
            />

            {/* Chỉ hiện list sau khi đã chọn tháng */}
            {selectedMonth ? (
              <DecreeList
                monthLabel={selectedGroup?.label || ""}
                items={selectedGroup?.items || []}
                selectedId={selectedDocId}
                onSelect={(id) => setSelectedDocId(id)}
              />
            ) : (
              <div className="panel-placeholder">
                Chọn một tháng ở bên trái để hiện danh sách nghị định.
              </div>
            )}
          </div>

          {/* BOTTOM: chỉ hiện khi đã chọn nghị định */}
          <div ref={viewerWrapRef} />
          {selectedDoc ? (
            <div className="app-viewerBottom">
              <DocumentViewer item={selectedDoc} html={selectedHtml} />
            </div>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}
