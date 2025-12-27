// src/utils/parser.js

function normalizeSpaces(s) {
  return (s || "")
    .replace(/\u00A0/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function normalizeDateVN(dateStr) {
  const s = normalizeSpaces(dateStr);

  const m1 = s.match(/(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})/);
  if (m1) {
    const dd = String(m1[1]).padStart(2, "0");
    const mm = String(m1[2]).padStart(2, "0");
    const yyyy = m1[3];
    return `${dd}/${mm}/${yyyy}`;
  }

  const m2 = s
    .toLowerCase()
    .replace(/\s+/g, " ")
    .match(/(?:ngày\s*)?(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i);
  if (m2) {
    const dd = String(m2[1]).padStart(2, "0");
    const mm = String(m2[2]).padStart(2, "0");
    const yyyy = m2[3];
    return `${dd}/${mm}/${yyyy}`;
  }

  return s;
}

function extractFirstDate(text) {
  const s = normalizeSpaces(text);

  const m1 = s.match(/(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})/);
  if (m1) return normalizeDateVN(m1[0]);

  const m2 = s.match(/(?:ngày\s*)?\d{1,2}\s*tháng\s*\d{1,2}\s*năm\s*\d{4}/i);
  if (m2) return normalizeDateVN(m2[0]);

  return "";
}

/**
 * Tách rawText theo tiêu đề văn bản pháp luật:
 *  "3. Nghị định ...", "10. Thông tư ...", ...
 */
function splitRawTextByLegalHeading(text) {
  const keywords =
    "(Nghị\\s*định|Nghị\\s*quyết|Luật|Thông\\s*tư|Quyết\\s*định|Chỉ\\s*thị|Công\\s*văn)";
  const re = new RegExp(`(^|\\n)\\s*(\\d{1,4})\\.\\s+${keywords}\\b[^\\n]*`, "gi");

  const starts = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    const startIndex = m.index + (m[1] === "\n" ? 1 : 0);
    const number = m[2];
    starts.push({ startIndex, number });
  }

  if (!starts.length) return [];

  return starts.map((s, i) => {
    const endIndex = i + 1 < starts.length ? starts[i + 1].startIndex : text.length;
    const blockText = text.slice(s.startIndex, endIndex).trim();
    const firstLine = normalizeSpaces((blockText.split("\n")[0] || "").trim());
    return {
      number: s.number,
      title: firstLine,
      blockText,
    };
  });
}

/**
 * Parse danh sách nghị định từ raw text
 */
export function parseDocsFromRawText(rawText) {
  if (!rawText || !rawText.trim()) return [];

  const text = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const blocks = splitRawTextByLegalHeading(text);

  const safeBlocks =
    blocks.length > 0
      ? blocks
      : [
          {
            number: "1",
            title: normalizeSpaces(text.split("\n")[0] || "Văn bản"),
            blockText: text,
          },
        ];

  const items = [];

  safeBlocks.forEach((b) => {
    const idx = b.blockText.search(/Hiệu\s*lực/i);
    if (idx === -1) return;

    const tail = b.blockText.slice(idx, idx + 160);
    const afterColon = tail.split(":").slice(1).join(":");
    const effectiveDate = extractFirstDate(afterColon);
    const fallbackDate = extractFirstDate(tail);
    const finalDate = effectiveDate || fallbackDate;

    if (!finalDate) return;

    items.push({
      id: String(items.length + 1),
      number: b.number,
      anchorId: `doc-${b.number}`,
      title: b.title || `Văn bản ${b.number}`,
      effectiveDate: finalDate,
      effectiveDateRaw: finalDate,
    });
  });

  return items;
}

/**
 * Gắn id anchor vào HTML tại đúng chỗ tiêu đề "3. Nghị định ..."
 */
export function decorateHtmlWithAnchors(html) {
  if (!html) return "";
  if (typeof DOMParser === "undefined") return html;

  const doc = new DOMParser().parseFromString(html, "text/html");

  const headingRegex =
    /^\s*(\d{1,4})\.\s+(Nghị\s*định|Nghị\s*quyết|Luật|Thông\s*tư|Quyết\s*định|Chỉ\s*thị|Công\s*văn)\b/i;

  const candidates = doc.body.querySelectorAll("p, td, th, div, span");

  candidates.forEach((el) => {
    const t = normalizeSpaces(el.textContent || "");
    const m = t.match(headingRegex);
    if (!m) return;

    const number = m[1];
    const id = `doc-${number}`;

    if (!el.id) {
      el.setAttribute("id", id);
      el.classList.add("doc-anchor");
    }
  });

  return doc.body.innerHTML;
}

/**
 * CẮT HTML: chỉ lấy đúng phần nghị định (dựa trên anchorId doc-<number>)
 * - Nếu anchor nằm trong 1 bảng: lấy các <tr> từ dòng chứa anchor đến trước dòng chứa anchor kế tiếp.
 * - Nếu không nằm trong bảng: lấy từ block chứa anchor đến trước block có anchor kế tiếp.
 */
export function extractHtmlForAnchor(fullHtml, anchorId) {
  if (!fullHtml || !anchorId) return "";
  if (typeof DOMParser === "undefined") return "";

  const doc = new DOMParser().parseFromString(fullHtml, "text/html");
  const el = doc.getElementById(anchorId);
  if (!el) return "";

  const isDocAnchorId = (id) => /^doc-\d+$/i.test(String(id || ""));

  // CASE 1: nằm trong table -> cắt theo row
  const tr = el.closest("tr");
  const table = el.closest("table");

  if (table && tr) {
    const rows = Array.from(table.querySelectorAll("tr"));
    const startIndex = rows.findIndex((r) => r.contains(el));
    if (startIndex === -1) return "";

    let endIndex = rows.length;
    for (let i = startIndex + 1; i < rows.length; i++) {
      const anchors = Array.from(rows[i].querySelectorAll(".doc-anchor[id]"));
      const hasOtherAnchor = anchors.some(
        (a) => isDocAnchorId(a.id) && a.id !== anchorId
      );
      if (hasOtherAnchor) {
        endIndex = i;
        break;
      }
    }

    const newTable = doc.createElement("table");
    if (table.className) newTable.className = table.className;

    const colgroup = table.querySelector("colgroup");
    if (colgroup) newTable.appendChild(colgroup.cloneNode(true));

    const tbody = doc.createElement("tbody");
    rows.slice(startIndex, endIndex).forEach((r) => tbody.appendChild(r.cloneNode(true)));
    newTable.appendChild(tbody);

    return newTable.outerHTML;
  }

  // CASE 2: không nằm trong table -> cắt theo block sibling
  const block = el.closest("p, div, section, article") || el;
  const wrap = doc.createElement("div");
  wrap.appendChild(block.cloneNode(true));

  let next = block.nextSibling;
  while (next) {
    if (next.nodeType === 1) {
      const nextAnchors = Array.from(next.querySelectorAll(".doc-anchor[id]"));
      const hasAnchor = nextAnchors.some((a) => isDocAnchorId(a.id));
      if (hasAnchor) break;
    }
    wrap.appendChild(next.cloneNode(true));
    next = next.nextSibling;
  }

  return wrap.innerHTML;
}
