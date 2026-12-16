"""Fail unless OpenAPI is 0.1.2 and POST /auth/login is declared."""

from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
DOC = yaml.safe_load((ROOT / "openapi" / "openapi.yaml").read_text(encoding="utf-8"))

assert DOC["info"]["version"] == "0.1.2", DOC["info"]["version"]
login = DOC["paths"]["/auth/login"]["post"]
assert login["operationId"] == "login"
assert login.get("security") == []
schema = login["requestBody"]["content"]["application/json"]["schema"]
assert schema["$ref"].endswith("/LoginRequest")
print("ok")
