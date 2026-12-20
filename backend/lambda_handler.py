"""AWS Lambda ASGI entrypoint for FrostOps (used by AWS SAM template.yaml)."""

from __future__ import annotations

from mangum import Mangum

from main import app

handler = Mangum(app, lifespan="auto")
