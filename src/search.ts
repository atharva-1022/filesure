import type { Company, SearchHit, SearchOutcome, SearchQuery } from "./types";

export const MAX_QUERY_LENGTH = 80;
export const MIN_QUERY_LENGTH = 3;
export const MIN_CIN_QUERY_LENGTH = 4;

const LEGAL_WORDS = new Set([
  "private",
  "limited",
  "pvt",
  "ltd",
  "llp",
  "the",
  "and",
  "company",
  "co",
  "india",
]);

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bpvt\b/g, "private")
    .replace(/\bltd\b/g, "limited")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeExact(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9()]+/g, " ")
    .replace(/\bpvt\b/g, "private")
    .replace(/\bltd\b/g, "limited")
    .replace(/\s+/g, " ")
    .trim();
}

export function compactCin(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export function significantTokens(value: string): string[] {
  return normalizeText(value)
    .split(" ")
    .filter((token) => token.length > 0 && !LEGAL_WORDS.has(token));
}

export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;

  const prev = new Array<number>(bl + 1);
  const curr = new Array<number>(bl + 1);
  const prev2 = new Array<number>(bl + 1);

  for (let j = 0; j <= bl; j += 1) prev[j] = j;

  for (let i = 1; i <= al; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= bl; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        curr[j] = Math.min(curr[j], prev2[j - 2] + 1);
      }
    }
    for (let j = 0; j <= bl; j += 1) {
      prev2[j] = prev[j];
      prev[j] = curr[j];
    }
  }

  return prev[bl];
}

function maxEdits(token: string): number {
  if (token.length <= 3) return 0;
  if (token.length <= 5) return 1;
  if (token.length <= 9) return 2;
  return 3;
}

function tokenMatchScore(queryToken: string, fieldTokens: string[]): number {
  let best = 0;
  for (const fieldToken of fieldTokens) {
    if (fieldToken === queryToken) return 1;
    if (
      fieldToken.startsWith(queryToken) &&
      queryToken.length >= 3 &&
      fieldToken.length - queryToken.length <= 4
    ) {
      best = Math.max(best, 0.92);
      continue;
    }
    if (
      queryToken.startsWith(fieldToken) &&
      fieldToken.length >= 4 &&
      queryToken.length - fieldToken.length <= 2
    ) {
      best = Math.max(best, 0.84);
      continue;
    }

    const allowed = maxEdits(queryToken);
    if (allowed === 0) continue;
    if (Math.abs(fieldToken.length - queryToken.length) > allowed) continue;

    const distance = editDistance(queryToken, fieldToken);
    if (distance > 0 && distance <= allowed) {
      best = Math.max(best, 1 - distance / (queryToken.length + 1));
    }
  }
  return best;
}

function fieldScore(query: string, field: string): {
  score: number;
  spellingClose: boolean;
} {
  if (!field) return { score: 0, spellingClose: false };

  const qExact = normalizeExact(query);
  const fExact = normalizeExact(field);
  if (qExact && fExact && qExact === fExact) {
    return { score: 900, spellingClose: false };
  }

  const qNorm = normalizeText(query);
  const fNorm = normalizeText(field);
  if (!qNorm || !fNorm) return { score: 0, spellingClose: false };

  if (qNorm === fNorm) return { score: 820, spellingClose: false };

  const qTokens = significantTokens(query);
  const fTokens = significantTokens(field);
  const qSig = qTokens.join(" ");
  const fSig = fTokens.join(" ");
  if (qSig.length >= 3 && fSig.startsWith(qSig)) return { score: 430, spellingClose: false };
  if (fSig.includes(qSig) && qSig.length >= 5) {
    return { score: 360, spellingClose: false };
  }

  const qCompact = qSig.replace(/ /g, "");
  const fCompact = fSig.replace(/ /g, "");
  if (qCompact.length >= 6 && fCompact.includes(qCompact)) {
    return { score: 340, spellingClose: false };
  }
  if (qTokens.length === 0 || fTokens.length === 0) {
    return { score: 0, spellingClose: false };
  }

  let total = 0;
  let matched = 0;
  let spellingClose = false;

  for (const token of qTokens) {
    const tokenScore = tokenMatchScore(token, fTokens);
    if (tokenScore >= 0.72) {
      matched += 1;
      total += tokenScore;
      if (tokenScore < 1) spellingClose = true;
    }
  }

  if (matched === 0) return { score: 0, spellingClose: false };

  const coverage = matched / qTokens.length;
  if (coverage < 1 && qTokens.length > 1 && coverage < 0.66) {
    return { score: 0, spellingClose: false };
  }

  const average = total / qTokens.length;
  const score = 120 + coverage * 160 + average * 80;
  return { score, spellingClose };
}

function cinScore(query: string, cin: string): number {
  const compactQuery = compactCin(query);
  if (compactQuery.length < 3) return 0;
  if (!/\d/.test(compactQuery)) return 0;

  const compact = compactCin(cin);
  if (compact === compactQuery) return 1000;
  if (compact.startsWith(compactQuery) && compactQuery.length >= 4) return 860;
  if (compact.includes(compactQuery) && compactQuery.length >= 4) return 740;
  if (compactQuery.length >= 18 && editDistance(compactQuery, compact) <= 2) {
    return 680;
  }
  return 0;
}

function looksLikeCinQuery(query: string): boolean {
  const compact = compactCin(query);
  return compact.length >= 3 && /\d/.test(compact);
}

export function searchCompanies(
  companies: Company[],
  query: SearchQuery,
): SearchOutcome {
  const raw = query.text ?? "";
  const truncated = raw.trim().length > MAX_QUERY_LENGTH;
  const text = raw.trim().slice(0, MAX_QUERY_LENGTH);
  const emptyQuery = text.length === 0;
  const cinFragment = compactCin(text);
  const cinLike = looksLikeCinQuery(text);
  const tooShort =
    !emptyQuery &&
    ((text.length < MIN_QUERY_LENGTH && !cinLike) ||
      (cinLike &&
        cinFragment.length < MIN_CIN_QUERY_LENGTH &&
        significantTokens(text).length <= 1));
  const unsearchableQuery =
    !emptyQuery && !tooShort && !cinLike && significantTokens(text).length === 0 && normalizeText(text).length === 0;

  const filtered = companies.filter((company) => {
    if (query.state && company.state !== query.state) return false;
    if (query.status && company.status !== query.status) return false;
    return true;
  });

  const base = {
    queryUsed: text,
    truncated,
    tooShort: false,
    emptyQuery,
    excludedByFilters: false,
    unfilteredHitCount: 0,
    noCompaniesInFilter: false,
    unsearchableQuery: false,
  };

  if (emptyQuery) {
    const browsing = Boolean(query.state || query.status);
    const hits: SearchHit[] = browsing
      ? filtered
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name) || a.companyNumber.localeCompare(b.companyNumber))
          .map((company) => ({
            company,
            score: 1,
            matchKind: "browse" as const,
            matchLabel: "Matches the filters",
            spellingClose: false,
          }))
      : [];

    return {
      ...base,
      hits,
      noCompaniesInFilter: browsing && hits.length === 0,
    };
  }

  if (tooShort) {
    return { ...base, hits: [], tooShort: true };
  }

  if (unsearchableQuery || (!cinLike && significantTokens(text).length === 0)) {
    return {
      ...base,
      hits: [],
      unsearchableQuery: unsearchableQuery || normalizeText(text).length === 0,
    };
  }

  const hits: SearchHit[] = [];

  for (const company of filtered) {
    const cin = cinScore(text, company.companyNumber);
    const name = fieldScore(text, company.name);
    const oldName = fieldScore(text, company.oldName);

    let score = cin;
    let matchKind: SearchHit["matchKind"] = "cin";
    let matchLabel = "Matched company number";
    let spellingClose = false;

    if (name.score >= oldName.score && name.score > 0) {
      if (name.score > score) {
        score = name.score;
        matchKind = "name";
        matchLabel = name.spellingClose ? "Close spelling of the name" : "Matched current name";
        spellingClose = name.spellingClose;
      }
    } else if (oldName.score > 0 && oldName.score > score) {
      score =
        oldName.score >= 900 ? 860 : oldName.score >= 820 ? 800 : oldName.score;
      matchKind = "old_name";
      matchLabel = oldName.spellingClose
        ? "Close spelling of the former name"
        : "Matched former name";
      spellingClose = oldName.spellingClose;
    }

    if (cin > 0 && cin >= score) {
      score = cin;
      matchKind = "cin";
      matchLabel =
        compactCin(text) === company.companyNumber
          ? "Exact company number"
          : "Matched company number";
      spellingClose = compactCin(text) !== company.companyNumber && cin < 740;
    }

    if (score >= 120) {
      hits.push({ company, score, matchKind, matchLabel, spellingClose });
    }
  }

  const kindRank = { cin: 0, name: 1, old_name: 2, browse: 3 };

  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (kindRank[a.matchKind] !== kindRank[b.matchKind]) {
      return kindRank[a.matchKind] - kindRank[b.matchKind];
    }
    const closeness = hitCloseness(text, a) - hitCloseness(text, b);
    if (closeness !== 0) return closeness;
    if (a.company.status === "Active" && b.company.status !== "Active") return -1;
    if (b.company.status === "Active" && a.company.status !== "Active") return 1;
    return (
      a.company.name.localeCompare(b.company.name) ||
      a.company.companyNumber.localeCompare(b.company.companyNumber)
    );
  });

  if (hits.length === 0 && (query.state || query.status)) {
    const unrestricted = searchCompanies(companies, {
      text,
      state: "",
      status: "",
    });
    return {
      ...base,
      hits,
      excludedByFilters: unrestricted.hits.length > 0,
      unfilteredHitCount: unrestricted.hits.length,
    };
  }

  return { ...base, hits };
}

function hitCloseness(query: string, hit: SearchHit): number {
  if (hit.matchKind === "cin") {
    return editDistance(compactCin(query), hit.company.companyNumber);
  }
  const field = hit.matchKind === "old_name" ? hit.company.oldName : hit.company.name;
  return editDistance(normalizeExact(query), normalizeExact(field));
}

export function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}
