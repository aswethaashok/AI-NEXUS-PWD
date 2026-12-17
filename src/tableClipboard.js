// Copy only the rendered table, preserving rows and columns. Use safe text,
// not raw model-supplied HTML. Rich clipboard for docs, TSV for plain paste.
export function readTableRows(table) {
  return Array.from(table?.rows || [], row =>
    Array.from(row.cells, cell => String(cell.innerText ?? cell.textContent ?? "")
      .replace(/\s+/g, " ").trim())
  );
}

export function tableToTsv(rows) {
  return rows.map(row => row.join("\t")).join("\n");
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c => (
    {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]
  ));
}

export function tableToHtml(rows) {
  const cells = (row, tag) => row.map(value =>
    `<${tag} style="border:1px solid #aaa;padding:6px 10px">${escapeHtml(value)}</${tag}>`).join("");
  if (!rows.length) return "";
  return `<table style="border-collapse:collapse"><thead><tr>${cells(rows[0],"th")}</tr></thead><tbody>${rows.slice(1).map(row=>`<tr>${cells(row,"td")}</tr>`).join("")}</tbody></table>`;
}

export async function copyRenderedTable(table, clipboard = navigator.clipboard) {
  const rows = readTableRows(table);
  if (!rows.length) throw new Error("No table to copy.");
  if (!clipboard) throw new Error("Clipboard is unavailable.");
  const plain = tableToTsv(rows);
  if (typeof ClipboardItem !== "undefined" && typeof clipboard.write === "function") {
    try {
      await clipboard.write([new ClipboardItem({
        "text/plain": new Blob([plain], {type:"text/plain"}),
        "text/html": new Blob([tableToHtml(rows)], {type:"text/html"})
      })]);
      return;
    } catch {
      // If the browser rejects rich clipboard, try plain text.
    }
  }
  await clipboard.writeText(plain);
}
