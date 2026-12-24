// Core domain types for the NIL & Transfer Portal app.
// These are the single source of truth — seed JSON, the data layer, and the
// UI all conform to the interfaces below.

export type ConfidenceLevel = "confirmed" | "reported" | "estimated" | "unknown";
export type AmountType = "exact" | "range" | "estimated" | "unknown";
export type Position =
  | "QB"
  | "RB"
  | "WR"
  | "TE"
  | "OL"
  | "DL"
  | "LB"
  | "CB"
  | "S"
  | "K"
  | "P"
  | "ATH";
export type ClassYear = "FR" | "SO" | "JR" | "SR" | "GR";

export interface Player {
  player_id: string;
  player_name: string;
  position: Position;
  class_year: ClassYear;
  season: number;
  from_school: string;
  to_school: string;
  from_conference: string;
  to_conference: string;
  transfer_date: string | null; // ISO date or null
  source_url: string | null;
  source_name: string | null;
}

export interface NILDeal {
  deal_id: string;
  player_id: string;
  season: number;
  school: string;
  reported_amount: number | null; // USD; null if unknown
  amount_type: AmountType;
  confidence_level: ConfidenceLevel;
  source_url: string | null;
  source_name: string | null;
  notes: string; // required — must explain the data limitation
}

export interface SeasonSummary {
  season: number;
  total_transfers: number;
  total_reported_nil_value: number | null;
  estimated_nil_market_size: number | null;
  source_url: string | null;
  source_name: string | null;
  notes: string;
}

export interface School {
  school_id: string;
  name: string;
  conference: string;
  state: string;
  latitude: number;
  longitude: number;
}

// ---------------------------------------------------------------------------
// Seed-file envelope. Every JSON seed file carries a `_meta` block so the
// "this is sample data" disclaimer travels with the data itself.
// ---------------------------------------------------------------------------

export interface SeedMeta {
  is_sample_data: boolean;
  last_updated: string;
  disclaimer: string;
}

export interface SeedFile<T> {
  _meta: SeedMeta;
  data: T[];
}

// ---------------------------------------------------------------------------
// Derived / view-model types used by the data-access layer and charts.
// ---------------------------------------------------------------------------

/** A single year point for the transfer timeline. */
export interface TransferYearPoint {
  season: number;
  total_transfers: number;
  /** Event label when this year is annotated (portal launch, NIL rules). */
  event: string | null;
}

/** One directed flow edge for the Sankey diagram. */
export interface FlowEdge {
  from: string;
  to: string;
  count: number;
}

/** Aggregated flow graph for a season (conference- or school-level). */
export interface FlowGraph {
  season: number;
  level: "conference" | "school";
  nodes: string[];
  edges: FlowEdge[];
}

/** A NIL deal joined to its player for table/chart display. */
export interface NILDealWithPlayer extends NILDeal {
  player: Player | null;
}

/** Aggregated NIL value for a category (position / school / conference). */
export interface NILAggregate {
  key: string;
  total_reported: number;
  deal_count: number;
  /** Worst (least certain) confidence level present in the bucket. */
  confidence: ConfidenceLevel;
}

/** Inbound vs outbound transfer counts for a conference. */
export interface ConferenceFlowBalance {
  conference: string;
  inbound: number;
  outbound: number;
  net: number;
}

// ---------------------------------------------------------------------------
// Real data (data/real/). Kept apart from the sample seed files so the two can
// never be mixed. Everything above this line describes SAMPLE data.
// ---------------------------------------------------------------------------

export interface SourceRef {
  name: string;
  url: string;
}

export interface RealDataMeta {
  is_sample_data: false;
  last_updated: string;
  disclaimer: string;
  /** Terms for the data, which differ from the repository's MIT license. */
  license: string;
  credits: (SourceRef & { terms: string })[];
}

/** One public SEC school's NCAA financial report for fiscal 2025. */
export interface SchoolFinance {
  school: string;
  athlete_pay_line: number; // USD; $0 can also mean the line was left blank
  general_line: string | null; // the general cost line that jumped, if any
  general_line_fy2024: number | null;
  general_line_fy2025: number | null;
  /** How sure we are that the rise is athlete pay. Null when no line jumped. */
  nil_link: ConfidenceLevel | null;
  known_nil_money: number | null; // documented money for athletes' NIL, off the pay line
  known_nil_money_note: string | null;
  notes: string;
  sources: SourceRef[];
}

/** A test fixed before the new schools were compared. */
export interface JumpTest {
  schools_tested: number;
  cutoff: number; // rise as a share of the prior year's total spending
  ratio_needed: number;
  years: { year: string; jumps: number }[];
  near_miss: { school: string; rise: number };
}

/** One Oklahoma sport: spending and NCAA results. */
export interface OUSport {
  sport: string;
  shares_revenue: boolean;
  spending_2018_19: number;
  spending_2024_25: number;
  sec_median_growth: number | null; // null when too few SEC schools have the sport
  sec_schools_compared: number;
  /** Oklahoma's growth in its NCAA report. Null for gymnastics, which that report does not split. */
  ncaa_report_growth: number | null;
  score_before: number; // Directors' Cup points: 100 = title, 0 = did not qualify
  score_2021_25: number;
  score_2025_26: number;
}

/** Spending index, 2018-19 = 100. */
export interface SpendingIndexPoint {
  year: string;
  ou: number;
  sec_median: number;
  prices: number;
}

/** The index as stored: once for all 15 unpaid teams, once without track. */
export interface UnpaidIndexRow extends SpendingIndexPoint {
  ou_without_track: number;
  sec_median_without_track: number;
}

/** Spending growth, 2018-19 to 2024-25, as one of the two reports schools file shows it. */
export interface GrowthComparison {
  group: string;
  report: "federal" | "ncaa";
  ou: number;
  sec_median: number;
  sec_schools_compared: number;
}

/** How one school's figures held up when they were checked a second time. */
export interface SchoolCheck {
  school: string;
  own_reports_read: string | null; // null when we read none
  yearly_totals: number;
  yearly_totals_outside: number; // matched by a school report, an audit or the press
  sport_totals: number | null; // null when no NCAA figures by sport are held
  sport_totals_second_source: number | null;
}

export interface DataChecks {
  checked_on: string;
  own_reports: { schools: number; figures: number; same: number };
  yearly_totals: {
    held: number;
    outside_source: number;
    two_databases: number;
    one_database: number;
    latest_year_held: number;
    latest_year_outside_source: number;
  };
  sport_totals_in_groups: number; // matched only as part of a larger sum
  by_school: SchoolCheck[];
}

/** A limit on what the figures can show. Travels with the data. */
export interface Caveat {
  text: string;
  sources: SourceRef[];
}

export interface SecFinancesFile {
  _meta: RealDataMeta;
  caveats: Caveat[];
  schools: SchoolFinance[];
  jump_test: JumpTest;
  ou_sports: OUSport[];
  ou_sources: SourceRef[];
  unpaid_index: UnpaidIndexRow[];
  growth_two_ways: GrowthComparison[];
  checks: DataChecks;
}

/** A cost line that jumped, ready for the chart. */
export interface CostJump {
  school: string;
  line: string;
  rise: number;
  nil_link: ConfidenceLevel;
}
