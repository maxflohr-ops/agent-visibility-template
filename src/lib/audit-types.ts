/** Types for the free AI Visibility Audit. Shared by worker and client. */

export type CheckStatus = "pass" | "warn" | "fail" | "skip";

export interface AuditCheck {
  id: string;
  label: string;
  status: CheckStatus;
  /** Points available for this check. */
  weight: number;
  /** Points earned (0..weight). */
  earned: number;
  detail: string;
  fix?: string;
}

export interface AiBotVerdict {
  bot: string;
  vendor: string;
  role: "search" | "training" | "both";
  allowed: boolean;
  explicit: boolean;
}

export interface AuditResult {
  url: string;
  finalUrl: string;
  fetchedAt: string;
  ms: number;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  headline: string;
  checks: AuditCheck[];
  bots: AiBotVerdict[];
  cached?: boolean;
}
