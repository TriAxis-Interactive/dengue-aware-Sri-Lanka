/** Stable district codes — keep in sync with constants/districts.json */
export const DISTRICT_CODES = [
  "COL",
  "GAM",
  "KAL",
  "KAN",
  "MAT",
  "NUE",
  "GAL",
  "MTR",
  "HAM",
  "JAF",
  "KIL",
  "MAN",
  "VAV",
  "MUL",
  "BAT",
  "AMP",
  "TRI",
  "KUR",
  "PUT",
  "ANU",
  "POL",
  "BAD",
  "MON",
  "RAT",
  "KEG",
] as const;

export type DistrictCode = (typeof DISTRICT_CODES)[number];

/** RDHS reporting units — keep in sync with constants/rdhs.json (includes Kalmunai). */
export const RDHS_CODES = [
  "COL",
  "GAM",
  "KAL",
  "KAN",
  "MAT",
  "NUE",
  "GAL",
  "MTR",
  "HAM",
  "JAF",
  "KIL",
  "MAN",
  "VAV",
  "MUL",
  "BAT",
  "AMP",
  "KLM",
  "TRI",
  "KUR",
  "PUT",
  "ANU",
  "POL",
  "BAD",
  "MON",
  "RAT",
  "KEG",
] as const;

export type RdhsCode = (typeof RDHS_CODES)[number];

export const REPORT_STATUSES = [
  "submitted",
  "queued",
  "analyzing",
  "analyzed",
  "rejected",
  "closed",
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const CNN_LABELS = [
  "breeding_likely",
  "breeding_unlikely",
  "uncertain",
  "invalid_image",
] as const;

export type CnnLabel = (typeof CNN_LABELS)[number];

export const CNN_REVIEW_ACTIONS = ["confirm", "relabel", "drop"] as const;

export type CnnReviewAction = (typeof CNN_REVIEW_ACTIONS)[number];

export const RISK_LEVELS = ["low", "moderate", "high", "very_high"] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];

export const ALERT_LEVELS = ["info", "watch", "warning", "critical"] as const;

export type AlertLevel = (typeof ALERT_LEVELS)[number];

export const ALERT_STATUSES = ["active", "acknowledged", "resolved"] as const;

export type AlertStatus = (typeof ALERT_STATUSES)[number];

export interface GeoPoint {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
}

export interface Alert {
  id: string;
  level: AlertLevel;
  districtCode?: DistrictCode | null;
  title: string;
  message: string;
  relatedReportId?: string | null;
  createdAt: string;
  expiresAt?: string | null;
  status: AlertStatus;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
}

export interface Forecast {
  districtCode: DistrictCode;
  horizonDays: number;
  riskLevel: RiskLevel;
  predictedIncidence: number;
  predictedDeaths?: number | null;
  confidenceLow?: number | null;
  confidenceHigh?: number | null;
  modelVersion: string;
  generatedAt: string;
}

export interface Report {
  id: string;
  status: ReportStatus;
  districtCode?: DistrictCode | null;
  location: GeoPoint;
  notes?: string | null;
  photoUrl?: string | null;
  capturedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  cnn?: CnnAnalysis | null;
  needsReview?: boolean;
  cnnReview?: CnnLabelReview | null;
}

export interface CnnLabelReview {
  reportId: string;
  correctedLabel: CnnLabel;
  action: CnnReviewAction;
  notes?: string | null;
  reviewer: string;
  reviewedAt: string;
  modelLabel?: CnnLabel | null;
  modelConfidence?: number | null;
  photoUrl?: string | null;
}

export interface CnnAnalysis {
  reportId: string;
  label: CnnLabel;
  confidence: number;
  modelVersion: string;
  analyzedAt: string;
  extras?: Record<string, unknown>;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
