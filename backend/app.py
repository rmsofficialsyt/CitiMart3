"""CITIMART Daily Operations -- FastAPI entrypoint.

Run with:
    uvicorn app:app --reload          # host/port from uvicorn's own flags
    python app.py                      # host/port from HOST/PORT in backend/.env

Every route here reads and writes MongoDB. Unlike the Analytics & Forecasting
sub-project, there is no DATASET.xlsx to parse, so startup is immediate and
there is no background warm-up, no 503-while-loading window, and no
dataset_cache/ bundle to ship -- the only startup work is a best-effort
account seed so a fresh deployment can log in.

The frontend is a Vite/React SPA built to ../frontend/dist/. This app serves
that build as static files when it's present, which is how a local
single-process run works; the deployed setup instead puts the SPA on Vercel
and points it at this API (see frontend/DEPLOYMENT.md). For active frontend
development, run `npm run dev` in ../frontend (Vite dev server on :5173,
proxying /api to this server) alongside `uvicorn app:app` here.
"""
from __future__ import annotations

import asyncio
import contextlib
import logging
import secrets
import time
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.middleware.gzip import GZipMiddleware
from starlette.requests import Request
from starlette.responses import Response

from api.auth import get_current_user, require_admin, require_non_pos
from api.routes_advisor import router as advisor_router
from api.routes_alerts import router as alerts_router
from api.routes_auth import router as auth_router
from api.routes_charts import router as charts_router
from api.routes_chat import router as chat_router
from api.routes_daily import router as daily_router
from api.routes_directives import router as directives_router
from api.routes_kpi_thresholds import router as kpi_thresholds_router
from api.routes_meta import router as meta_router
from api.routes_notifications import router as notifications_router
from api.routes_requisitions import router as requisitions_router
from api.routes_staff import router as staff_router
from api.routes_stocks import router as stocks_router
from api.routes_targets import router as targets_router
from config.env import assert_production_secrets, env
from config.logging_config import reset_request_id, set_request_id, setup_logging
from config.settings import PROJECT_ROOT
from db.engine import warmup_database
from db.redis_client import close_redis, ping_redis, redis_configured, warmup_redis
from src.daily_midnight_job import run_midnight_finalizer

# Initialize centralized logging (rotates logs in logs/app.log, logs/error.log, etc.)
setup_logging("api")
logger = logging.getLogger(__name__)
access_logger = logging.getLogger("citimart.access")

APP_STARTED_AT = datetime.now()


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Correlates requests via X-Request-ID and writes access logs (method, path, status, latency ms)."""

    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("x-request-id") or request.headers.get("x-correlation-id")
        if not request_id:
            request_id = f"req_{secrets.token_hex(6)}"

        token = set_request_id(request_id)
        start_time = time.perf_counter()

        try:
            response: Response = await call_next(request)
        except Exception as exc:
            duration_ms = (time.perf_counter() - start_time) * 1000.0
            client_ip = request.client.host if request.client else "-"
            access_logger.error(
                "HTTP %s %s 500 error duration=%.2fms client=%s error=%s",
                request.method, request.url.path, duration_ms, client_ip, exc,
            )
            reset_request_id(token)
            raise exc

        duration_ms = (time.perf_counter() - start_time) * 1000.0
        client_ip = request.client.host if request.client else "-"
        response.headers["X-Request-ID"] = request_id

        # Keep health check noise at DEBUG level; log all other endpoints at INFO
        if request.url.path == "/api/health":
            access_logger.debug(
                "HTTP %s %s %d %.2fms client=%s",
                request.method, request.url.path, response.status_code, duration_ms, client_ip,
            )
        else:
            access_logger.info(
                "HTTP %s %s %d %.2fms client=%s",
                request.method, request.url.path, response.status_code, duration_ms, client_ip,
            )

        reset_request_id(token)
        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Adds baseline HTTP security headers to all responses (WEB-02, WEB-04)."""

    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        if request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response


def _seed_accounts_best_effort() -> None:
    """Idempotently ensure the four fixed accounts exist in MongoDB so a fresh
    deployment can log in immediately."""
    try:
        from config.auth_users import AUTH_USERS, ENV_PASSWORD_SUFFIX
        from db.session import session_scope
        from src.password_policy import validate_password
        from src.user_store import get_user, seed_account, seed_password_for

        created: list[str] = []
        skipped: list[tuple[str, str]] = []
        with session_scope() as db:
            for username in AUTH_USERS:
                if get_user(db, username) is not None:
                    continue  # already seeded -- never reset here
                password = seed_password_for(username)
                errors = validate_password(password, username)
                if errors:
                    skipped.append((username, "; ".join(errors)))
                    continue
                if seed_account(db, username, password):
                    created.append(username)
    except Exception as error:  # noqa: BLE001 -- startup must not hard-fail here
        logger.warning("Could not seed dashboard accounts (login will fail until fixed): %s", error)
        return

    if created:
        logger.info("Seeded dashboard account(s): %s", ", ".join(created))
    for username, reason in skipped:
        env_var = f"{ENV_PASSWORD_SUFFIX.get(username, username)}_INITIAL_PASSWORD"
        logger.warning(
            "Did NOT seed %r: its initial password fails policy (%s). Set a valid "
            "%s and redeploy, or run scripts/seed_users.py.", username, reason, env_var,
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Refuse to start a real deployment (MONGODB_URI set) that's still on the
    # shipped dev JWT secret -- the public default could forge admin tokens.
    assert_production_secrets()

    # Every DB route is a sync `def` run in anyio's threadpool (default 40
    # threads) -- that, not the event loop, is what caps concurrent requests
    # per worker during a login burst.
    import anyio.to_thread

    anyio.to_thread.current_default_thread_limiter().total_tokens = env.threadpool_size

    import os

    workers = os.environ.get("WEB_CONCURRENCY") or os.environ.get("UVICORN_WORKERS") or "1"
    if not redis_configured() and workers.isdigit() and int(workers) > 1:
        logger.error(
            "WEB_CONCURRENCY=%s but REDIS_URL is unset: sessions, rate limits and the "
            "dashboard cache are per-process, so users will be logged out at random "
            "and limits multiply. Set REDIS_URL or run a single worker.", workers,
        )

    app.state.background_tasks = []

    async def _keep_alive() -> None:
        """Self-ping every 10 minutes to prevent Render free instance from spinning down due to inactivity."""
        await asyncio.sleep(60)  # Wait 1 minute after boot
        import httpx
        url = f"http://127.0.0.1:{env.port}/api/health"
        while True:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    await client.get(url)
                    logger.debug("Keep-alive self-ping sent to %s", url)
            except Exception as exc:
                logger.warning("Keep-alive self-ping failed: %s", exc)
            await asyncio.sleep(600)  # Ping every 10 minutes

    async def _warmup() -> None:
        # Pre-warm DB + Redis connection pools and seed accounts in background
        await asyncio.to_thread(warmup_database)
        if redis_configured() and not await asyncio.to_thread(warmup_redis):
            logger.error("REDIS_URL is set but Redis is unreachable; authenticated requests will 503 until it recovers.")
        await asyncio.to_thread(_seed_accounts_best_effort)
        if env.run_in_process_midnight_job:
            app.state.background_tasks.append(asyncio.create_task(run_midnight_finalizer()))
        if env.whatsapp_alerts_enabled and not env.bullmq_active():
            from src.alerts.scheduler import run_in_process_alert_scheduler
            app.state.background_tasks.append(asyncio.create_task(run_in_process_alert_scheduler()))
        if not env.bullmq_active():
            from src.notifications.runner import run_in_process_notification_loop
            app.state.background_tasks.append(asyncio.create_task(run_in_process_notification_loop()))
        if env.self_ping_enabled:
            app.state.background_tasks.append(asyncio.create_task(_keep_alive()))

    app.state.background_tasks.append(asyncio.create_task(_warmup()))
    logger.info("Startup complete.")
    yield
    for task in app.state.background_tasks:
        task.cancel()
    for task in app.state.background_tasks:
        with contextlib.suppress(asyncio.CancelledError, Exception):
            await task
    from src.queue.bullmq_client import close_producer

    await asyncio.to_thread(close_producer)
    await asyncio.to_thread(close_redis)


docs_url = "/docs" if env.is_docs_enabled() else None
redoc_url = "/redoc" if env.is_docs_enabled() else None
openapi_url = "/openapi.json" if env.is_docs_enabled() else None

app = FastAPI(
    title="CITIMART Daily Operations",
    lifespan=lifespan,
    docs_url=docs_url,
    redoc_url=redoc_url,
    openapi_url=openapi_url,
)

# Request tracing and access logging middleware (logs/access.log)
app.add_middleware(RequestLoggingMiddleware)

# Baseline HTTP security headers middleware (WEB-02, WEB-04)
app.add_middleware(SecurityHeadersMiddleware)

# High-efficiency GZip compression middleware:
# Automatically compresses responses > 500 bytes, dramatically decreasing payload transfer times
app.add_middleware(GZipMiddleware, minimum_size=500)

# Cross-origin access, off unless explicitly configured (config/env.py). The
# two supported frontend deployments differ here: serving ../frontend/dist
# from this same app (the StaticFiles mount below) and Vercel's /api/* rewrite
# are both *same-origin* to the browser and need no CORS at all, so a
# deployment that leaves these env vars blank installs no middleware. Only the
# direct browser -> Render mode (frontend built with VITE_API_BASE_URL) needs it.
#
# allow_credentials stays False on purpose: auth is a bearer token in the
# Authorization header, never a cookie, so no credentialed request is ever
# made -- and keeping it False avoids the spec rule that bans a wildcard
# origin alongside credentials. Content-Disposition must be exposed or the
# report download can't read the server-supplied filename
# (frontend/src/components/DailyExportMenu.tsx).
_cors_origins = env.cors_origins()
if _cors_origins or env.cors_allow_origin_regex:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_cors_origins,
        allow_origin_regex=env.cors_allow_origin_regex or None,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
        expose_headers=["Content-Disposition"],
        max_age=3600,
    )
    logger.info(
        "CORS enabled for origins=%s regex=%s",
        _cors_origins or "-", env.cors_allow_origin_regex or "-",
    )


@app.get("/api/health", include_in_schema=False)
def health() -> dict[str, object]:
    """Unauthenticated liveness probe for a hosting platform's health check.
    Point Render's health check at this path, not "/" -- "/" serves the SPA
    shell only when frontend/dist happens to be built locally, and in the
    deployed split it isn't there at all.

    `redis` is "disabled" (REDIS_URL unset), "ok" or "degraded". A degraded
    Redis still answers 200 here: the process is alive, and restarting it
    wouldn't fix Redis -- the status field is for dashboards/alerts."""
    redis_status = ping_redis()
    return {
        "status": "degraded" if redis_status == "degraded" else "ok",
        "redis": redis_status,
        "started_at": APP_STARTED_AT.isoformat(),
    }


@app.get("/", include_in_schema=False)
def root_info() -> dict[str, str]:
    """Root info endpoint for Render and browser health checks."""
    info = {
        "status": "ok",
        "message": "CITIMART Daily Operations Backend API is running.",
        "health": "/api/health",
    }
    if env.is_docs_enabled():
        info["docs"] = "/docs"
    return info


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    """Empty 204 response for browser favicon requests."""
    from fastapi.responses import Response
    return Response(status_code=204)



# Routers first: Starlette matches routes in registration order, and the
# StaticFiles mount below is a catch-all at "/" -- it must be registered
# last or it would shadow every /api/* request.
#
# Every /api/* router below is gated by Depends(get_current_user) -> 401
# without a valid bearer token. `daily`, `charts` and `meta` are shared by
# managers and admin; store scope is clamped in api/deps.py::
# parse_daily_chart_state and asserted again in api/routes_charts.py and
# api/routes_daily.py::_guard. `targets` (Sales Target entry) and
# `kpi-thresholds` (status bands) are admin-only.
_authed = [Depends(get_current_user)]
_non_pos = [Depends(get_current_user), Depends(require_non_pos)]
_admin_only = [Depends(get_current_user), Depends(require_admin)]

app.include_router(auth_router)  # public: POST /api/auth/login

app.include_router(daily_router, dependencies=_authed)
app.include_router(requisitions_router, dependencies=_non_pos)
app.include_router(stocks_router, dependencies=_non_pos)
app.include_router(staff_router, dependencies=_non_pos)
app.include_router(chat_router, dependencies=_non_pos)
app.include_router(advisor_router, dependencies=_authed)
app.include_router(directives_router, dependencies=_non_pos)
app.include_router(charts_router, dependencies=_authed)
app.include_router(meta_router, dependencies=_authed)
app.include_router(notifications_router, dependencies=_non_pos)
app.include_router(targets_router, dependencies=_admin_only)
app.include_router(kpi_thresholds_router, dependencies=_admin_only)
app.include_router(alerts_router, dependencies=_admin_only)

# The React SPA lives *outside* the backend package: PROJECT_ROOT is
# backend/, and frontend/ is its sibling in this sub-project.
FRONTEND_DIST = PROJECT_ROOT.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    _INDEX_HTML = FRONTEND_DIST / "index.html"

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa_fallback(full_path: str):
        """Serve the SPA shell for any non-/api path so client-side routes
        (/login, ...) survive a hard refresh. Registered after every /api
        router (so those still win) and before the StaticFiles mount; real
        asset files are still served here directly."""
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found.")
        candidate = (FRONTEND_DIST / full_path).resolve()
        if candidate.is_file() and str(candidate).startswith(str(FRONTEND_DIST.resolve())):
            return FileResponse(candidate)
        return FileResponse(_INDEX_HTML)

    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
else:
    logger.warning(
        "frontend/dist not found -- run `npm run build` in ../frontend first, or "
        "ignore this if the SPA is deployed separately (Vercel). API routes are "
        "still available under /api/*."
    )


if __name__ == "__main__":
    import os
    import uvicorn

    # Support multi-worker load balancing via WEB_CONCURRENCY (standard on Render/cloud)
    workers_str = os.environ.get("WEB_CONCURRENCY") or os.environ.get("UVICORN_WORKERS") or "1"
    workers = int(workers_str) if workers_str.isdigit() else 1

    uvicorn.run("app:app", host=env.host, port=env.port, workers=workers, reload=False)
