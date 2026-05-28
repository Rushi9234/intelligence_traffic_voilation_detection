import pytest
from httpx import AsyncClient, ASGITransport
from unittest.mock import patch, MagicMock
from app.main import app


@pytest.fixture
def mock_supabase():
    with patch("app.utils.supabase_client.get_supabase") as mock:
        client = MagicMock()
        client.table.return_value.select.return_value.order.return_value.range.return_value.execute.return_value.data = []
        client.table.return_value.insert.return_value.execute.return_value.data = [{"id": "test-id"}]
        mock.return_value = client
        yield client


@pytest.mark.asyncio
async def test_health():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_list_violations_unauthorized():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/api/violations")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_list_cameras_unauthorized():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/api/cameras")
    assert resp.status_code == 401
