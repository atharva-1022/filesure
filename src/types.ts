export type CompanyStatus =
  | "Active"
  | "Strike Off"
  | "Amalgamated"
  | "Under Liquidation";

export interface Company {
  companyNumber: string;
  name: string;
  oldName: string;
  state: string;
  incorporated: string;
  status: CompanyStatus;
  paidUpCapitalInr: number;
}

export type MatchKind = "cin" | "name" | "old_name" | "browse";

export interface SearchHit {
  company: Company;
  score: number;
  matchKind: MatchKind;
  matchLabel: string;
  spellingClose: boolean;
}

export interface SearchQuery {
  text: string;
  state: string;
  status: string;
}

export interface SearchOutcome {
  hits: SearchHit[];
  queryUsed: string;
  truncated: boolean;
  tooShort: boolean;
  emptyQuery: boolean;
  excludedByFilters: boolean;
  unfilteredHitCount: number;
  noCompaniesInFilter: boolean;
  unsearchableQuery: boolean;
}
