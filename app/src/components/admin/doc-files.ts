// Word, Excel and CSV import and export for Docs. The libraries are large, so they load only when used.
import type { JSONContent } from "@tiptap/react";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const safeName = (title: string) => (title.trim() || "Untitled").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 80);

// ── Import ──────────────────────────────────────────────────────────────────
const MAX_ROWS = 2000;
const MAX_COLS = 60;

function tableHtml(rows: string[][]) {
  const width = Math.min(MAX_COLS, Math.max(1, ...rows.map((r) => r.length)));
  const body = rows.slice(0, MAX_ROWS).map((row, i) => {
    const cell = i === 0 ? "th" : "td";
    const cells = Array.from({ length: width }, (_, c) => `<${cell}><p>${esc(row[c] ?? "")}</p></${cell}>`).join("");
    return `<tr>${cells}</tr>`;
  });
  return `<table><tbody>${body.join("")}</tbody></table>`;
}

/** Reads comma or tab separated text, including quoted cells. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  const delimiter = (text.split("\n", 1)[0] ?? "").includes("\t") ? "\t" : ",";
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export async function importFile(file: File): Promise<{ title: string; html: string; note?: string }> {
  const name = file.name.replace(/\.[^.]+$/, "");
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (file.size > 25 * 1024 * 1024) throw new Error("That file is over 25 MB. Try a smaller one.");

  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const out = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
    const note = out.messages.length ? "Some Word formatting could not be carried over." : undefined;
    return { title: name, html: out.value || "<p></p>", note };
  }

  if (ext === "xlsx") {
    const { default: ExcelJS } = await import("exceljs");
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await file.arrayBuffer());
    let cut = false;
    const parts = book.worksheets.map((sheet) => {
      const rows: string[][] = [];
      sheet.eachRow({ includeEmpty: false }, (row) => {
        if (rows.length >= MAX_ROWS) return void (cut = true);
        const cells: string[] = [];
        for (let c = 1; c <= Math.min(sheet.columnCount, MAX_COLS); c++) cells.push(row.getCell(c).text ?? "");
        rows.push(cells);
      });
      if (sheet.columnCount > MAX_COLS) cut = true;
      return `<h2>${esc(sheet.name)}</h2>${rows.length ? tableHtml(rows) : "<p></p>"}`;
    });
    return { title: name, html: parts.join("") || "<p></p>", note: cut ? `Large sheets were cut to ${MAX_ROWS} rows and ${MAX_COLS} columns.` : undefined };
  }

  if (ext === "csv" || ext === "tsv" || ext === "txt") {
    const rows = parseCsv(await file.text());
    return { title: name, html: rows.length ? tableHtml(rows) : "<p></p>", note: rows.length > MAX_ROWS ? `Only the first ${MAX_ROWS} rows were imported.` : undefined };
  }

  throw new Error("Choose a Word (.docx), Excel (.xlsx) or CSV file.");
}

// ── Export ──────────────────────────────────────────────────────────────────
const textOf = (n: JSONContent): string => (n.type === "hardBreak" ? "\n" : (n.text ?? (n.content ?? []).map(textOf).join(n.type === "paragraph" || n.type === "heading" ? "" : "\n")));

function findTables(doc: JSONContent) {
  const tables: { name: string; rows: string[][] }[] = [];
  let heading = "";
  const walk = (n: JSONContent) => {
    if (n.type === "heading") heading = textOf(n).trim();
    if (n.type === "table") {
      const rows = (n.content ?? []).map((tr) => (tr.content ?? []).map((cell) => textOf(cell).replace(/\n+$/, "")));
      tables.push({ name: heading || `Table ${tables.length + 1}`, rows });
      heading = "";
      return;
    }
    (n.content ?? []).forEach(walk);
  };
  walk(doc);
  return tables;
}

export async function exportCsv(title: string, doc: JSONContent) {
  const table = findTables(doc)[0];
  if (!table) throw new Error("This doc has no table to export.");
  const csv = table.rows.map((r) => r.map((c) => (/[",\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\r\n");
  download(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }), `${safeName(title)}.csv`);
}

export async function exportXlsx(title: string, doc: JSONContent) {
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  const tables = findTables(doc);
  const used = new Set<string>();
  const sheetName = (raw: string) => {
    const base = raw.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 28) || "Sheet";
    let name = base;
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${base} ${i}`;
    used.add(name.toLowerCase());
    return name;
  };
  if (tables.length === 0) {
    // No table: put each paragraph on its own row.
    const sheet = book.addWorksheet(sheetName("Document"));
    (doc.content ?? []).forEach((n) => sheet.addRow([textOf(n)]));
    sheet.getColumn(1).width = 100;
  }
  for (const t of tables) {
    const sheet = book.addWorksheet(sheetName(t.name));
    t.rows.forEach((r) => sheet.addRow(r));
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach((col) => {
      const longest = Math.max(...(col.values as unknown[]).map((v) => String(v ?? "").length), 8);
      col.width = Math.min(60, longest + 2);
    });
  }
  const buffer = await book.xlsx.writeBuffer();
  download(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${safeName(title)}.xlsx`);
}

export async function exportDocx(title: string, doc: JSONContent) {
  const d = await import("docx");
  const { Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ExternalHyperlink, BorderStyle, ShadingType, LevelFormat, AlignmentType } = d;
  type Child = InstanceType<typeof TextRun> | InstanceType<typeof ExternalHyperlink>;

  const runs = (nodes: JSONContent[] = []): Child[] =>
    nodes.flatMap((n): Child[] => {
      if (n.type === "hardBreak") return [new TextRun({ break: 1 })];
      if (n.type !== "text") return runs(n.content);
      const has = (t: string) => n.marks?.some((m) => m.type === t);
      const run = new TextRun({
        text: n.text ?? "",
        bold: has("bold"),
        italics: has("italic"),
        strike: has("strike"),
        underline: has("underline") || has("link") ? {} : undefined,
        font: has("code") ? "Consolas" : undefined,
        color: has("link") ? "0563C1" : undefined,
      });
      const href = n.marks?.find((m) => m.type === "link")?.attrs?.href as string | undefined;
      return [href && /^https?:|^mailto:/.test(href) ? new ExternalHyperlink({ link: href, children: [run] }) : run];
    });

  type Block = InstanceType<typeof Paragraph> | InstanceType<typeof Table>;
  const blocks = (nodes: JSONContent[] = [], level = 0, list?: "bullet" | "ordered"): Block[] =>
    nodes.flatMap((n): Block[] => {
      switch (n.type) {
        case "paragraph":
          return [
            new Paragraph({
              children: runs(n.content),
              ...(list === "bullet" ? { bullet: { level } } : list === "ordered" ? { numbering: { reference: "ordered", level } } : {}),
            }),
          ];
        case "heading": {
          const lvl = Math.min(6, Math.max(1, Number(n.attrs?.level ?? 1)));
          return [new Paragraph({ heading: HeadingLevel[`HEADING_${lvl}` as keyof typeof HeadingLevel], children: runs(n.content) })];
        }
        case "bulletList":
        case "orderedList":
          return (n.content ?? []).flatMap((item) => blocks(item.content, Math.min(level + (list ? 1 : 0), 7), n.type === "bulletList" ? "bullet" : "ordered"));
        case "listItem":
          return blocks(n.content, level, list);
        case "blockquote":
          return (n.content ?? []).flatMap((c) =>
            c.type === "paragraph"
              ? [new Paragraph({ children: runs(c.content), indent: { left: 720 }, border: { left: { style: BorderStyle.SINGLE, size: 12, color: "AAAAAA", space: 8 } } })]
              : blocks([c], level),
          );
        case "codeBlock":
          return textOf(n)
            .split("\n")
            .map((line) => new Paragraph({ children: [new TextRun({ text: line, font: "Consolas" })], shading: { type: ShadingType.CLEAR, fill: "F2F2F2" } }));
        case "horizontalRule":
          return [new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "999999", space: 1 } } })];
        case "table":
          return [
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: (n.content ?? []).map(
                (tr) =>
                  new TableRow({
                    children: (tr.content ?? []).map((cell) => {
                      const inner = blocks(cell.content);
                      return new TableCell({
                        children: inner.length ? (inner as InstanceType<typeof Paragraph>[]) : [new Paragraph("")],
                        shading: cell.type === "tableHeader" ? { type: ShadingType.CLEAR, fill: "E8EEF2" } : undefined,
                      });
                    }),
                  }),
              ),
            }),
            new Paragraph(""),
          ];
        default:
          return n.content ? blocks(n.content, level, list) : [];
      }
    });

  const levels = Array.from({ length: 8 }, (_, i) => ({ level: i, format: LevelFormat.DECIMAL, text: `%${i + 1}.`, alignment: AlignmentType.START, style: { paragraph: { indent: { left: 720 + i * 360, hanging: 360 } } } }));
  const file = new d.Document({
    numbering: { config: [{ reference: "ordered", levels }] },
    sections: [{ children: [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: title || "Untitled" })] }), ...blocks(doc.content)] }],
  });
  download(await d.Packer.toBlob(file), `${safeName(title)}.docx`);
}
