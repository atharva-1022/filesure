import type { Company, CompanyStatus } from "./types";

const STATUSES = new Set<CompanyStatus>([
  "Active",
  "Strike Off",
  "Amalgamated",
  "Under Liquidation",
]);

const REQUIRED_COLUMNS = [
  "company_number",
  "name",
  "old_name",
  "state",
  "incorporated",
  "status",
  "paid_up_capital_inr",
] as const;

const CIN_PATTERN = /^[A-Z][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isCompanyCsvPayload(text: string): boolean {
  const trimmed = text.trimStart();
  return trimmed.length > 0 && !trimmed.startsWith("<") && trimmed.includes("company_number");
}

export function parseCompaniesCsv(text: string): Company[] {
  const rows = parseCsv(text);
  if (rows.length < 2) {
    throw new Error("The company list is empty.");
  }

  const header = rows[0].map((cell) => cell.trim());
  const index = {
    companyNumber: header.indexOf("company_number"),
    name: header.indexOf("name"),
    oldName: header.indexOf("old_name"),
    state: header.indexOf("state"),
    incorporated: header.indexOf("incorporated"),
    status: header.indexOf("status"),
    paidUpCapital: header.indexOf("paid_up_capital_inr"),
  };

  for (const column of REQUIRED_COLUMNS) {
    if (header.indexOf(column) < 0) {
      throw new Error(`The company list is missing the ${column} column.`);
    }
  }

  const companies: Company[] = [];
  const seenCins = new Set<string>();

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (row.every((cell) => cell.trim() === "")) continue;

    if (row.length < header.length) {
      throw new Error(`Row ${i + 1} is missing one or more fields.`);
    }

    const companyNumber = cell(row, index.companyNumber).toUpperCase();
    const name = cell(row, index.name);
    const oldName = cell(row, index.oldName);
    const state = cell(row, index.state);
    const incorporated = cell(row, index.incorporated);
    const status = cell(row, index.status) as CompanyStatus;
    const capitalRaw = cell(row, index.paidUpCapital);

    if (!companyNumber) {
      throw new Error(`Row ${i + 1} is missing a company number.`);
    }
    if (!CIN_PATTERN.test(companyNumber)) {
      throw new Error(`Row ${i + 1} has a malformed company number.`);
    }
    if (seenCins.has(companyNumber)) {
      throw new Error(`Row ${i + 1} repeats company number ${companyNumber}.`);
    }
    if (!name) {
      throw new Error(`Row ${i + 1} is missing a company name.`);
    }
    if (!state) {
      throw new Error(`Row ${i + 1} is missing a state.`);
    }
    if (!DATE_PATTERN.test(incorporated) || !isRealDate(incorporated)) {
      throw new Error(`Row ${i + 1} has a malformed incorporation date.`);
    }
    if (!STATUSES.has(status)) {
      throw new Error(`Row ${i + 1} has an unknown status.`);
    }
    if (!/^\d+$/.test(capitalRaw)) {
      throw new Error(`Row ${i + 1} has a malformed paid-up capital.`);
    }

    seenCins.add(companyNumber);
    companies.push({
      companyNumber,
      name,
      oldName,
      state,
      incorporated,
      status,
      paidUpCapitalInr: Number(capitalRaw),
    });
  }

  if (companies.length === 0) {
    throw new Error("The company list is empty.");
  }

  return companies;
}

function cell(row: string[], index: number): string {
  return (row[index] ?? "").trim();
}

function isRealDate(iso: string): boolean {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cellValue = "";
  let inQuotes = false;

  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        cellValue += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cellValue += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cellValue);
      cellValue = "";
    } else if (char === "\n") {
      row.push(cellValue);
      rows.push(row);
      row = [];
      cellValue = "";
    } else if (char !== "\r") {
      cellValue += char;
    }
  }

  if (inQuotes) {
    throw new Error("The company list has an unclosed quote.");
  }

  if (cellValue.length > 0 || row.length > 0) {
    row.push(cellValue);
    rows.push(row);
  }

  return rows;
}
