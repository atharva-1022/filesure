import "./styles.css";
import { parseCompaniesCsv } from "./csv";
import {
  escapeHtml,
  formatDate,
  formatInr,
  highlight,
  statusClass,
} from "./format";
import {
  MAX_QUERY_LENGTH,
  searchCompanies,
  uniqueSorted,
} from "./search";
import type { Company, SearchHit } from "./types";

const EXAMPLES = [
  { label: "Kaveria Trading", query: "Kaveria Trading" },
  { label: "Everline Foods", query: "Everline Foods" },
  { label: "U91543WB1991PTC100411", query: "U91543WB1991PTC100411" },
  { label: "Bluepeak", query: "Bluepeak" },
];

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) {
  throw new Error("App root missing");
}
const app: HTMLDivElement = root;

interface UiState {
  companies: Company[];
  query: string;
  state: string;
  status: string;
  selected: string | null;
  loadError: string | null;
  loading: boolean;
}

const state: UiState = {
  companies: [],
  query: "",
  state: "",
  status: "",
  selected: null,
  loadError: null,
  loading: true,
};

function readUrl(): void {
  const params = new URLSearchParams(window.location.search);
  state.query = params.get("q") ?? "";
  state.state = params.get("state") ?? "";
  state.status = params.get("status") ?? "";
  state.selected = params.get("cin");
}

function writeUrl(): void {
  const params = new URLSearchParams();
  if (state.query.trim()) params.set("q", state.query.trim());
  if (state.state) params.set("state", state.state);
  if (state.status) params.set("status", state.status);
  if (state.selected) params.set("cin", state.selected);
  const next = params.toString();
  const url = next ? `${window.location.pathname}?${next}` : window.location.pathname;
  window.history.replaceState(null, "", url);
}

function states(): string[] {
  return uniqueSorted(state.companies.map((company) => company.state));
}

function statuses(): string[] {
  return uniqueSorted(state.companies.map((company) => company.status));
}

function selectedCompany(): Company | undefined {
  return state.companies.find((company) => company.companyNumber === state.selected);
}

function render(): void {
  writeUrl();

  if (state.loading) {
    app.innerHTML = shell(`<div class="panel loading"><h2>Loading the register</h2><p>Reading the company list…</p></div>`);
    return;
  }

  if (state.loadError) {
    app.innerHTML = shell(`
      <div class="panel error">
        <h2>The company list could not be loaded</h2>
        <p>${escapeHtml(state.loadError)}</p>
        <ol class="steps">
          <li>Refresh the page.</li>
          <li>If you opened this as a file, serve the folder with a local web server.</li>
        </ol>
      </div>
    `);
    return;
  }

  const outcome = searchCompanies(state.companies, {
    text: state.query,
    state: state.state,
    status: state.status,
  });

  app.innerHTML = shell(`
    ${hero()}
    ${resultsBlock(outcome.hits, outcome)}
    ${drawer()}
  `);

  bind();
  const input = document.querySelector<HTMLInputElement>("#q");
  if (input && document.activeElement !== input && !state.selected) {
    const caret = input.value.length;
    input.focus();
    input.setSelectionRange(caret, caret);
  }
}

function shell(content: string): string {
  return `
    <div class="page">
      <header class="topbar">
        <a class="brand" href="./">
          <img class="brand-mark" src="./favicon.svg" alt="" />
          <div>
            <div class="brand-name">FILESURE</div>
            <div class="brand-sub">Company register</div>
          </div>
        </a>
        <div class="brand-sub">${state.companies.length || 600} companies</div>
      </header>
      ${content}
      <p class="footer">Sample register for this search task. Names, CINs and figures come from the supplied company list. This is not a live MCA extract.</p>
    </div>
  `;
}

function hero(): string {
  const tooLong = state.query.trim().length > MAX_QUERY_LENGTH;
  return `
    <section class="hero">
      <p class="kicker">Find the right company</p>
      <h1>Search by name, former name, or CIN</h1>
      <p class="lede">People rarely type a registered name exactly. This page still finds the company, including spelling mistakes, and shows enough detail to tell near-identical names apart.</p>
      <div class="search-row">
        <label class="search-box" for="q">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/>
            <path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <input id="q" name="q" type="search" maxlength="200" autocomplete="off" spellcheck="false"
            placeholder="Try a name, old name, or company number"
            value="${escapeHtml(state.query)}" />
        </label>
        <button class="clear-btn" type="button" id="clear">Clear</button>
      </div>
      <div class="hint-row">
        <span class="hint-label">Try</span>
        ${EXAMPLES.map(
          (example) =>
            `<button class="chip" type="button" data-example="${escapeHtml(example.query)}">${escapeHtml(example.label)}</button>`,
        ).join("")}
      </div>
      <div class="filters">
        <label class="filter">
          <span>State</span>
          <select id="state">
            <option value="">All states</option>
            ${states()
              .map(
                (item) =>
                  `<option value="${escapeHtml(item)}" ${item === state.state ? "selected" : ""}>${escapeHtml(item)}</option>`,
              )
              .join("")}
          </select>
        </label>
        <label class="filter">
          <span>Status</span>
          <select id="status">
            <option value="">All statuses</option>
            ${statuses()
              .map(
                (item) =>
                  `<option value="${escapeHtml(item)}" ${item === state.status ? "selected" : ""}>${escapeHtml(item)}</option>`,
              )
              .join("")}
          </select>
        </label>
        <button class="ghost-btn" type="button" id="reset-filters">Reset filters</button>
      </div>
      ${
        tooLong
          ? `<p class="notice">That query is very long, so only the first ${MAX_QUERY_LENGTH} characters are used.</p>`
          : ""
      }
    </section>
  `;
}

function resultsBlock(
  hits: SearchHit[],
  outcome: ReturnType<typeof searchCompanies>,
): string {
  if (outcome.tooShort) {
    return `
      <div class="panel" style="margin-top:22px">
        <h2>Keep typing</h2>
        <p>Enter at least two letters, or a few digits from the company number.</p>
      </div>
    `;
  }

  if (outcome.emptyQuery && !state.state && !state.status) {
    return `
      <div class="panel" style="margin-top:22px">
        <h2>Start with whatever you remember</h2>
        <p>A current name, a former name, or a CIN all work. You can also filter by state and status without typing a name.</p>
        <ol class="steps">
          <li>Type a short name such as <strong>Bluepeak</strong> if you are unsure of the full registered name.</li>
          <li>If the company was renamed, search the old name. <strong>Everline Foods</strong> is one example in this list.</li>
          <li>If two companies share a name, compare CIN, state, status, year and paid-up capital.</li>
        </ol>
      </div>
    `;
  }

  if (hits.length === 0) {
    const generic =
      outcome.queryUsed &&
      !/\d/.test(outcome.queryUsed) &&
      outcome.queryUsed.trim().split(/\s+/).every((word) =>
        ["private", "limited", "pvt", "ltd", "india", "the", "and", "company"].includes(
          word.toLowerCase(),
        ),
      );

    return `
      <div class="panel" style="margin-top:22px">
        <h2>${generic ? "Add a distinctive word from the name" : "No company matches this search"}</h2>
        <p>${
          generic
            ? "Words like Private, Limited or India appear in almost every registered name, so they cannot pick out one company."
            : `Nothing in the register matched <strong>${escapeHtml(outcome.queryUsed || "these filters")}</strong>${filterSummary()}.`
        }</p>
        <ol class="steps">
          <li>Check the spelling, or type fewer words from the name.</li>
          <li>Try the former name, if the company was renamed.</li>
          <li>Paste the 21-character CIN, or the last digits of it.</li>
          <li>Clear the state or status filter, in case the company is registered elsewhere.</li>
        </ol>
      </div>
    `;
  }

  const twins = hasTwinNames(hits);
  const heading = outcome.emptyQuery
    ? `${hits.length} ${hits.length === 1 ? "company" : "companies"} in this filter`
    : `${hits.length} ${hits.length === 1 ? "match" : "matches"}`;

  return `
    <div class="results-head">
      <h2>${heading}</h2>
      <p>${outcome.emptyQuery ? "Sorted by name" : "Best match first"}</p>
    </div>
    ${
      twins
        ? `<p class="twin-note">Some of these companies share a name. Use CIN, state, status, incorporation date and paid-up capital to tell them apart.</p>`
        : ""
    }
    <div class="cards">
      ${hits.map((hit) => card(hit, outcome.queryUsed)).join("")}
    </div>
  `;
}

function filterSummary(): string {
  const parts = [];
  if (state.state) parts.push(state.state);
  if (state.status) parts.push(state.status);
  return parts.length ? ` in ${parts.join(" · ")}` : "";
}

function hasTwinNames(hits: SearchHit[]): boolean {
  const seen = new Set<string>();
  for (const hit of hits) {
    const key = hit.company.name.toLowerCase();
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}

function card(hit: SearchHit, query: string): string {
  const company = hit.company;
  return `
    <button class="card" type="button" data-cin="${escapeHtml(company.companyNumber)}">
      <div class="card-top">
        <div>
          <h3>${highlight(company.name, query)}</h3>
          ${
            company.oldName
              ? `<p class="former">Formerly ${highlight(company.oldName, query)}</p>`
              : ""
          }
        </div>
        <span class="status ${statusClass(company.status)}">${escapeHtml(company.status)}</span>
      </div>
      <dl class="meta">
        <div class="cin-field"><dt>CIN</dt><dd class="cin">${highlight(company.companyNumber, query)}</dd></div>
        <div><dt>State</dt><dd>${escapeHtml(company.state)}</dd></div>
        <div><dt>Incorporated</dt><dd>${escapeHtml(formatDate(company.incorporated))}</dd></div>
        <div><dt>Paid-up capital</dt><dd>${escapeHtml(formatInr(company.paidUpCapitalInr))}</dd></div>
      </dl>
      <div class="match">${escapeHtml(hit.matchLabel)}</div>
    </button>
  `;
}

function drawer(): string {
  const company = selectedCompany();
  if (!company) return "";
  return `
    <div class="drawer-backdrop" id="backdrop">
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <button class="ghost-btn drawer-close" type="button" id="close-drawer">Close</button>
        <p class="kicker">Company record</p>
        <h2 id="detail-title">${escapeHtml(company.name)}</h2>
        <span class="status ${statusClass(company.status)}">${escapeHtml(company.status)}</span>
        <div class="detail-list">
          <div><dt>CIN</dt><dd>${escapeHtml(company.companyNumber)}</dd></div>
          <div><dt>Former name</dt><dd>${company.oldName ? escapeHtml(company.oldName) : "None on this register"}</dd></div>
          <div><dt>State</dt><dd>${escapeHtml(company.state)}</dd></div>
          <div><dt>Incorporated</dt><dd>${escapeHtml(formatDate(company.incorporated))}</dd></div>
          <div><dt>Paid-up capital</dt><dd>${escapeHtml(formatInr(company.paidUpCapitalInr))}</dd></div>
        </div>
        <button class="chip" type="button" id="copy-cin">Copy CIN</button>
      </aside>
    </div>
  `;
}

function bind(): void {
  const input = document.querySelector<HTMLInputElement>("#q");
  input?.addEventListener("input", () => {
    state.query = input.value;
    state.selected = null;
    render();
  });

  document.querySelector("#clear")?.addEventListener("click", () => {
    state.query = "";
    state.selected = null;
    render();
  });

  document.querySelector("#state")?.addEventListener("change", (event) => {
    state.state = (event.target as HTMLSelectElement).value;
    state.selected = null;
    render();
  });

  document.querySelector("#status")?.addEventListener("change", (event) => {
    state.status = (event.target as HTMLSelectElement).value;
    state.selected = null;
    render();
  });

  document.querySelector("#reset-filters")?.addEventListener("click", () => {
    state.state = "";
    state.status = "";
    state.selected = null;
    render();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-example]").forEach((button) => {
    button.addEventListener("click", () => {
      state.query = button.dataset.example ?? "";
      state.selected = null;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-cin]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selected = button.dataset.cin ?? null;
      render();
    });
  });

  document.querySelector("#close-drawer")?.addEventListener("click", closeDrawer);
  document.querySelector("#backdrop")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeDrawer();
  });

  document.querySelector("#copy-cin")?.addEventListener("click", async () => {
    const company = selectedCompany();
    if (!company) return;
    try {
      await navigator.clipboard.writeText(company.companyNumber);
      const button = document.querySelector("#copy-cin");
      if (button) button.textContent = "CIN copied";
    } catch {
      const button = document.querySelector("#copy-cin");
      if (button) button.textContent = company.companyNumber;
    }
  });

}

function closeDrawer(): void {
  state.selected = null;
  render();
}

function onKey(event: KeyboardEvent): void {
  if (event.key === "Escape" && state.selected) {
    closeDrawer();
  }
}

async function load(): Promise<void> {
  document.addEventListener("keydown", onKey);
  readUrl();
  render();
  try {
    const response = await fetch("./companies.csv");
    if (!response.ok) {
      throw new Error("The company file did not download.");
    }
    const text = await response.text();
    state.companies = parseCompaniesCsv(text);
    state.loading = false;
    render();
  } catch (error) {
    state.loading = false;
    state.loadError = error instanceof Error ? error.message : "Unknown error";
    render();
  }
}

void load();
