"""Fail unless OpenAPI is 0.1.3 and officer triage PATCHes are declared."""

from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
DOC = yaml.safe_load((ROOT / "openapi" / "openapi.yaml").read_text(encoding="utf-8"))

assert DOC["info"]["version"] == "0.1.3", DOC["info"]["version"]
report_patch = DOC["paths"]["/reports/{reportId}"]["patch"]
assert report_patch["operationId"] == "updateReportStatus"
alert_patch = DOC["paths"]["/alerts/{alertId}"]["patch"]
assert alert_patch["operationId"] == "updateAlertStatus"
alert = DOC["components"]["schemas"]["Alert"]
assert "status" in alert["required"]
assert "/maps/breeding-areas" not in DOC["paths"]
print("ok")
