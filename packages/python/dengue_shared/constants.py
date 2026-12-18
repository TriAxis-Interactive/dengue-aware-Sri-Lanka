"""Stable codes mirrored from constants/*.json."""

DISTRICT_CODES = (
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
)

# RDHS reporting units — keep in sync with constants/rdhs.json (includes Kalmunai).
RDHS_CODES = (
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
)

REPORT_STATUSES = (
    "submitted",
    "queued",
    "analyzing",
    "analyzed",
    "rejected",
    "closed",
)

CNN_LABELS = (
    "breeding_likely",
    "breeding_unlikely",
    "uncertain",
    "invalid_image",
)

RISK_LEVELS = ("low", "moderate", "high", "very_high")

ALERT_LEVELS = ("info", "watch", "warning", "critical")

ALERT_STATUSES = ("active", "acknowledged", "resolved")

CNN_REVIEW_ACTIONS = ("confirm", "relabel", "drop")
