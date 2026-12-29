import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { isCompanyCsvPayload, parseCompaniesCsv } from "../src/csv";

const header =
  "company_number,name,old_name,state,incorporated,status,paid_up_capital_inr";
const good =
  "U26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000";

describe("csv parser", () => {
  it("loads the supplied register", () => {
    const companies = parseCompaniesCsv(
      readFileSync(resolve(__dirname, "../companies.csv"), "utf8"),
    );
    expect(companies).toHaveLength(600);
  });

  it("accepts a quoted comma in a company name", () => {
    const companies = parseCompaniesCsv(
      `${header}\nU26441RJ1988PLC100137,"Bluepeak, Infra India Limited",,Rajasthan,1988-03-18,Active,1500000`,
    );
    expect(companies[0]?.name).toBe("Bluepeak, Infra India Limited");
  });

  it("rejects a missing required column with the CSV header name", () => {
    expect(() => parseCompaniesCsv("company_number,name\nU1,Foo")).toThrow(
      /missing the old_name column/,
    );
  });

  it("rejects a short row without calling it an unknown status", () => {
    expect(() =>
      parseCompaniesCsv(`${header}\nU26441RJ1988PLC100137,Bluepeak`),
    ).toThrow(/missing one or more fields/);
  });

  it("rejects blank identifying fields", () => {
    expect(() =>
      parseCompaniesCsv(
        `${header}\n,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000`,
      ),
    ).toThrow(/missing a company number/);
    expect(() =>
      parseCompaniesCsv(
        `${header}\nU26441RJ1988PLC100137,,,Rajasthan,1988-03-18,Active,1500000`,
      ),
    ).toThrow(/missing a company name/);
    expect(() =>
      parseCompaniesCsv(
        `${header}\nU26441RJ1988PLC100137,Bluepeak Infra India Limited,,,1988-03-18,Active,1500000`,
      ),
    ).toThrow(/missing a state/);
  });

  it("rejects malformed capital, date, status and CIN values", () => {
    expect(() =>
      parseCompaniesCsv(
        `${header}\nU26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,not-a-number`,
      ),
    ).toThrow(/malformed paid-up capital/);
    expect(() =>
      parseCompaniesCsv(
        `${header}\nU26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,18-03-1988,Active,1500000`,
      ),
    ).toThrow(/malformed incorporation date/);
    expect(() =>
      parseCompaniesCsv(
        `${header}\nU26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Dissolved,1500000`,
      ),
    ).toThrow(/unknown status/);
    expect(() =>
      parseCompaniesCsv(
        `${header}\nBADCIN,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000`,
      ),
    ).toThrow(/malformed company number/);
  });

  it("rejects duplicate company numbers", () => {
    expect(() => parseCompaniesCsv(`${header}\n${good}\n${good}`)).toThrow(
      /repeats company number/,
    );
  });

  it("rejects an unclosed quote", () => {
    expect(() =>
      parseCompaniesCsv(
        `${header}\nU26441RJ1988PLC100137,"Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000`,
      ),
    ).toThrow(/unclosed quote/);
  });

  it("rejects an HTML fallback page as a failed company-list download", () => {
    expect(isCompanyCsvPayload("<!doctype html><html><body>App</body></html>")).toBe(false);
    expect(isCompanyCsvPayload("")).toBe(false);
    expect(
      isCompanyCsvPayload(
        "company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n",
      ),
    ).toBe(true);
  });
});
