// src/components/Footer.js
import React from "react";
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="app-footer__inner">
        © {new Date().getFullYear()} •
      </div>
    </footer>
  );
}
