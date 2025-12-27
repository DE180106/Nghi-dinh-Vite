// src/components/UploadCard.js
import React from "react";
import "./UploadCard.css";

export default function UploadCard({
  fileName,
  onPickFile,
  onParse,
  disabledParse,
  statusText,
  errorText,
}) {
  return (
    <div className="upload-card">
      <div className="upload-card__row">
        <div>
          <div className="upload-card__label">File Word (.docx)</div>
          <div className="upload-card__hint">
            Hệ thống sẽ tìm các cụm “Ngày có hiệu lực …” / “Có hiệu lực từ …” và tạo danh sách.
          </div>
        </div>
      </div>

      <div className="upload-card__actions">
        <label className="upload-card__fileBtn">
          Chọn file
          <input
            type="file"
            accept=".docx"
            onChange={(e) => onPickFile(e.target.files && e.target.files[0])}
            style={{ display: "none" }}
          />
        </label>

        <button
          className="upload-card__parseBtn"
          onClick={onParse}
          disabled={disabledParse}
          type="button"
        >
          Đọc & trích ngày có hiệu lực
        </button>

        <div className="upload-card__fileName" title={fileName || ""}>
          {fileName ? `Đã chọn: ${fileName}` : "Chưa chọn file"}
        </div>
      </div>

      {statusText ? <div className="upload-card__status">{statusText}</div> : null}
      {errorText ? <div className="upload-card__error">{errorText}</div> : null}
    </div>
  );
}
