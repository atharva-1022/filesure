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

  it("does not throw when a long query starts with a real name and then extra words", () => {
    const result = search(
      "Bluepeak Infra India Limited extra extra extra extra extra extra extra extra extra",
    );
    expect(result.truncated).toBe(true);
    expect(result.queryUsed.length).toBe(80);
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

  it("does not match hundreds of companies from an incomplete legal suffix", () => {
    for (const query of ["Private L", "Private Li", "Pvt L"]) {
      const result = search(query);
      expect(result.hits.length).toBeLessThan(5);
    }
  });

  it("gives an exact CIN the highest priority", () => {
    const result = search("U91543WB1991PTC100411");
    expect(result.hits[0]?.matchKind).toBe("cin");
    expect(result.hits[0]?.score).toBeGreaterThan(900);
    expect(result.hits).toHaveLength(1);
  });

  it("ranks the typed registered name above a parenthesis twin", () => {
    const withParens = search("Udayan Agro (India) Limited");
    expect(withParens.hits[0]?.company.companyNumber).toBe("U71287TN1999PLC160554");
    expect(withParens.hits[0]?.company.name).toBe("Udayan Agro (India) Limited");

    const withoutParens = search("Udayan Agro India Limited");
    expect(withoutParens.hits[0]?.company.companyNumber).toBe("U46920DL2013PLC165075");
    expect(withoutParens.hits[0]?.company.name).toBe("Udayan Agro India Limited");
  });

  it("ranks an exact former name above approximate current-name matches", () => {
    const result = search("Everline Foods Pvt Ltd");
    expect(result.hits[0]?.matchKind).toBe("old_name");
    expect(result.hits[0]?.company.companyNumber).toBe("U91543WB1991PTC100411");
    expect(result.hits[0]?.score).toBeGreaterThan(430);
  });

  it("does not let legal suffixes dominate relevance", () => {
    const result = search("Bluepeak Infra India Ltd");
    expect(result.hits[0]?.company.name).toBe("Bluepeak Infra India Limited");
    expect(search("Pvt Ltd").hits).toHaveLength(0);
    expect(search("Limited").hits).toHaveLength(0);
  });

  it("does not run a two-letter brand prefix search", () => {
    const result = search("ma");
    expect(result.tooShort).toBe(true);
    expect(result.hits).toHaveLength(0);
  });

  it("does not treat a short internal fragment as a broad match", () => {
    const result = search("peak");
    expect(result.hits.every((hit) => hit.company.name.toLowerCase().includes("peak"))).toBe(true);
    expect(result.hits.length).toBeLessThan(25);
  });

  it("keeps duplicate registered names separate by CIN", () => {
    const result = search("Kaveriya Trading Private Limited");
    const twins = result.hits.filter(
      (hit) => hit.company.name === "Kaveriya Trading Private Limited",
    );
    const cins = twins.map((hit) => hit.company.companyNumber);
    expect(new Set(cins).size).toBe(twins.length);
    expect(twins.length).toBeGreaterThanOrEqual(5);
  });

  it("keeps relevance order after state and status filters", () => {
    const unfiltered = search("Kaveriya Trading");
    const filtered = search("Kaveriya Trading", "Maharashtra", "Strike Off");
    const expected = unfiltered.hits
      .filter((hit) => hit.company.state === "Maharashtra" && hit.company.status === "Strike Off")
      .map((hit) => hit.company.companyNumber);
    expect(filtered.hits.map((hit) => hit.company.companyNumber)).toEqual(expected);
  });

  it("returns no hits for unrelated queries", () => {
    for (const query of ["zzzxxyyqq", "banana helicopter", "gst invoice", "hari"]) {
      expect(search(query).hits).toHaveLength(0);
    }
  });

  it("ranks a closer misspelled legal name above a near-twin variant", () => {
    const result = search("chndika Textiles Private Limited");
    expect(result.hits[0]?.company.name).toBe("Chandika Textiles Private Limited");
  });

  it("treats empty and whitespace-only input as an empty search", () => {
    for (const query of ["", "   \t  "]) {
      const result = search(query);
      expect(result.emptyQuery).toBe(true);
      expect(result.tooShort).toBe(false);
      expect(result.hits).toHaveLength(0);
    }
  });

  it("still finds a company when the query contains punctuation", () => {
    const result = search("Bluepeak, Infra (India) Ltd.");
    expect(result.hits[0]?.company.companyNumber).toBe("U26441RJ1988PLC100137");
  });

  it("finds a company from a numeric-only CIN fragment", () => {
    const result = search("100411");
    expect(result.tooShort).toBe(false);
    expect(result.hits.some((hit) => hit.company.companyNumber === "U91543WB1991PTC100411")).toBe(
      true,
    );
  });

  it("finds a company from an incomplete CIN prefix", () => {
    const result = search("U91543WB1991");
    expect(result.hits[0]?.company.companyNumber).toBe("U91543WB1991PTC100411");
  });

  it("returns no hits for an incorrect full CIN", () => {
    const result = search("U00000XX0000XXX000000");
    expect(result.hits).toHaveLength(0);
    expect(result.tooShort).toBe(false);
  });

  it("keeps browsing the filtered register after the search is cleared", () => {
    const result = search("", "Kerala", "");
    expect(result.emptyQuery).toBe(true);
    expect(result.hits.length).toBeGreaterThan(0);
    expect(result.hits.every((hit) => hit.company.state === "Kerala")).toBe(true);
  });

  it("asks for more CIN characters instead of reporting no match", () => {
    for (const query of ["123", "U91", "100"]) {
      const result = search(query);
      expect(result.tooShort).toBe(true);
      expect(result.hits).toHaveLength(0);
    }
  });

  it("finds a CIN written with spaces, hyphens or lowercase", () => {
    for (const query of [
      "U91543 WB1991 PTC100411",
      "U91543-WB1991-PTC100411",
      "u91543wb1991ptc100411",
    ]) {
      const result = search(query);
      expect(result.hits[0]?.company.companyNumber).toBe("U91543WB1991PTC100411");
    }
  });

  it("still finds a company from a one-character CIN typo", () => {
    const result = search("U91543WB1991PTC100412");
    expect(result.hits[0]?.company.companyNumber).toBe("U91543WB1991PTC100411");
  });

  it("marks punctuation-only queries as unsearchable", () => {
    const result = search("!!!");
    expect(result.unsearchableQuery).toBe(true);
    expect(result.hits).toHaveLength(0);
  });

  it("distinguishes a filtered-out company from a missing company", () => {
    const excluded = search("Bluepeak Infra India Limited", "Kerala", "");
    expect(excluded.hits).toHaveLength(0);
    expect(excluded.excludedByFilters).toBe(true);
    expect(excluded.unfilteredHitCount).toBeGreaterThan(0);

    const missing = search("zzzxxyyqq", "Kerala", "Active");
    expect(missing.hits).toHaveLength(0);
    expect(missing.excludedByFilters).toBe(false);
    expect(missing.unfilteredHitCount).toBe(0);
  });

  it("finds every company by exact current name and CIN", () => {
    for (const company of companies) {
      const byName = search(company.name);
      expect(byName.hits.some((hit) => hit.company.companyNumber === company.companyNumber)).toBe(
        true,
      );
      const byCin = search(company.companyNumber);
      expect(byCin.hits[0]?.company.companyNumber).toBe(company.companyNumber);
    }
  });

  it("finds every former name and keeps the renamed company in the results", () => {
    const former = companies.filter((company) => company.oldName.trim());
    expect(former).toHaveLength(90);
    for (const company of former) {
      const result = search(company.oldName);
      const hit = result.hits.find((item) => item.company.companyNumber === company.companyNumber);
      expect(hit?.matchKind).toBe("old_name");
    }
  });

  it("returns every company in each duplicate-name group", () => {
    const groups = new Map<string, typeof companies>();
    for (const company of companies) {
      const key = company.name.toLowerCase();
      const list = groups.get(key) ?? [];
      list.push(company);
      groups.set(key, list);
    }
    const duplicates = [...groups.values()].filter((list) => list.length > 1);
    expect(duplicates.length).toBeGreaterThan(100);
    for (const list of duplicates) {
      const found = new Set(search(list[0].name).hits.map((hit) => hit.company.companyNumber));
      for (const company of list) {
        expect(found.has(company.companyNumber)).toBe(true);
      }
    }
  });

  it("still finds every company after a one-transposition typo in the first word", () => {
    for (const company of companies) {
      const first = company.name.split(" ")[0] ?? "";
      if (first.length < 5) continue;
      const typo = `${first.slice(0, -2)}${first.at(-1)}${first.at(-2)} ${company.name
        .split(" ")
        .slice(1)
        .join(" ")}`;
      const result = search(typo);
      expect(result.hits.some((hit) => hit.company.companyNumber === company.companyNumber)).toBe(
        true,
      );
    }
  });

  it("reports an empty filter combination separately from a missing name", () => {
    const result = searchCompanies(
      [
        {
          companyNumber: "U26441RJ1988PLC100137",
          name: "Bluepeak Infra India Limited",
          oldName: "",
          state: "Rajasthan",
          incorporated: "1988-03-18",
          status: "Active",
          paidUpCapitalInr: 1500000,
        },
      ],
      { text: "", state: "Kerala", status: "Active" },
    );
    expect(result.hits).toHaveLength(0);
    expect(result.noCompaniesInFilter).toBe(true);
  });
});
