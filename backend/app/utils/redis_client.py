import redis.asyncio as aioredis
from app.config import get_settings

_redis = None


async def get_redis():
    global _redis
    if _redis is None:
        _redis = await aioredis.from_url(get_settings().redis_url, decode_responses=True)
    return _redis
