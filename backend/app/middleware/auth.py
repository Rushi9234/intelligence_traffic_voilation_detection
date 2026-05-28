"""
Auth middleware — validates Supabase JWT on protected routes.
"""
from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from app.utils.supabase_client import get_supabase

PUBLIC_PATHS = {"/", "/docs", "/openapi.json", "/health", "/api/detect/live-feed"}


class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        
        # Check if the request should bypass authentication
        is_public = (
            path == "/" 
            or any(path.startswith(p) for p in PUBLIC_PATHS if p != "/")
            or path.startswith("/ws")
        )
        
        if request.method == "OPTIONS" or is_public:
            return await call_next(request)
        token = request.headers.get("Authorization", "").removeprefix("Bearer ").strip()
        if not token:
            return JSONResponse({"detail": "Unauthorized"}, status_code=401)
        try:
            supabase = get_supabase()
            user = supabase.auth.get_user(token)
            request.state.user = user.user
        except Exception:
            return JSONResponse({"detail": "Invalid token"}, status_code=401)
        return await call_next(request)
