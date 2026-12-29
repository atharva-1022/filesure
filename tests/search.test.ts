import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCompaniesCsv } from "../src/csv";
import { searchCompanies } from "../src/search";

const companies = parseCompaniesCsv(
  readFileSync(resolve(__dirname, "../companies.csv"), "utf8"),
);

function search(text: string, state = "", status = "") {
  return searchCompanies(companies, { text, state, status });
}

describe("company register", () => {
  it("loads 600 unique companies", () => {
    expect(companies).toHaveLength(600);
    expect(new Set(companies.map((company) => company.companyNumber)).size).toBe(600);
  });
});

describe("search", () => {
  it("finds an exact current name", () => {
    const result = search("Bluepeak Infra India Limited");
    expect(result.hits[0]?.company.companyNumber).toBe("U26441RJ1988PLC100137");
  });

  it("finds a misspelled name", () => {
    const result = search("Kaveria Trading");
    const names = result.hits.map((hit) => hit.company.name);
    expect(names.some((name) => name.includes("Kaveriya Trading"))).toBe(true);
  });

  it("finds a company by former name", () => {
    const result = search("Everline Foods");
    expect(result.hits[0]?.company.companyNumber).toBe("U91543WB1991PTC100411");
    expect(result.hits[0]?.matchKind).toBe("old_name");
  });

  it("finds a former name written as Pvt Ltd", () => {
    const result = search("Everline Foods Pvt Ltd");
    expect(result.hits[0]?.company.name).toBe("Quillon Agro India Private Limited");
  });

  it("finds an exact CIN", () => {
    const result = search("U91543WB1991PTC100411");
    expect(result.hits).toHaveLength(1);
    expect(result.hits[0]?.company.name).toBe("Quillon Agro India Private Limited");
  });

  it("finds a company from the last digits of a CIN", () => {
    const result = search("100411");
    expect(result.hits.some((hit) => hit.company.companyNumber === "U91543WB1991PTC100411")).toBe(
      true,
    );
  });

  it("returns near-twin companies with distinguishing fields", () => {
    const result = search("Kaveriya Trading Private Limited");
    const twins = result.hits.filter(
      (hit) => hit.company.name === "Kaveriya Trading Private Limited",
    );
    expect(twins.length).toBeGreaterThanOrEqual(5);
    const states = new Set(twins.map((hit) => hit.company.state));
    expect(states.size).toBeGreaterThan(1);
  });

  it("filters by state and status", () => {
    const result = search("Kaveriya Trading", "Maharashtra", "Strike Off");
    expect(result.hits.length).toBeGreaterThan(0);
    for (const hit of result.hits) {
      expect(hit.company.state).toBe("Maharashtra");
      expect(hit.company.status).toBe("Strike Off");
    }
  });

  it("returns no hits for nonsense", () => {
    const result = search("zzzxxyyqq");
    expect(result.hits).toHaveLength(0);
  });

  it("does not search on a single letter", () => {
    const result = search("K");
    expect(result.tooShort).toBe(true);
    expect(result.hits).toHaveLength(0);
  });

  it("truncates a very long query without throwing", () => {
    const result = search("Bluepeak ".repeat(40));
    expect(result.truncated).toBe(true);
    expect(result.hits.length).toBeGreaterThan(0);
  });

  it("lists companies when only filters are set", () => {
    const result = search("", "Kerala", "Active");
    expect(result.hits.length).toBeGreaterThan(0);
    for (const hit of result.hits) {
      expect(hit.company.state).toBe("Kerala");
      expect(hit.company.status).toBe("Active");
    }
  });

  it("matches Pvt Ltd against Private Limited", () => {
    const result = search("Bluepeak Infra India Ltd");
    expect(result.hits[0]?.company.companyNumber).toBe("U26441RJ1988PLC100137");
  });

  it("ranks current-name matches above former-name matches", () => {
    const result = search("Nilgirica");
    expect(result.hits[0]?.matchKind).toBe("name");
    expect(result.hits[0]?.company.name.startsWith("Nilgirica")).toBe(true);
  });

  it("does not treat generic legal words as a search", () => {
    const result = search("Private Limited");
    expect(result.hits).toHaveLength(0);
  });
});
