import type { Company, CompanyStatus } from "./types";

const STATUSES = new Set<CompanyStatus>([
  "Active",
  "Strike Off",
  "Amalgamated",
  "Under Liquidation",
]);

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

  for (const [key, value] of Object.entries(index)) {
    if (value < 0) {
      throw new Error(`The company list is missing the ${key} column.`);
    }
  }

  const companies: Company[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (row.every((cell) => cell.trim() === "")) continue;

    const status = row[index.status]?.trim() as CompanyStatus;
    if (!STATUSES.has(status)) {
      throw new Error(`Unknown status on row ${i + 1}.`);
    }

    companies.push({
      companyNumber: row[index.companyNumber].trim(),
      name: row[index.name].trim(),
      oldName: (row[index.oldName] ?? "").trim(),
      state: row[index.state].trim(),
      incorporated: row[index.incorporated].trim(),
      status,
      paidUpCapitalInr: Number(row[index.paidUpCapital].trim()),
    });
  }

  return companies;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}
