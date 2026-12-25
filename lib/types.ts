// The shapes of the site's data files in data/real/. All of it is real data.

/** How sure we are of a claim, from most to least. */
export type ConfidenceLevel = "confirmed" | "reported" | "estimated" | "unknown";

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
  /** NIL money that a document or the school describes, off the athlete-pay line. */
  nil_money: NilMoney | null;
  notes: string;
  sources: SourceRef[];
}

/** The kinds measure different things, so amounts of different kinds are never added. */
export interface NilMoney {
  amount: number;
  kind: "invoices" | "preliminary_total" | "cost_rise";
  note: string;
  source: SourceRef;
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
