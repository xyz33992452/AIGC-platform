import pytest
import sys
import os
import uuid
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.core.database import engine, Base, SessionLocal
from app.main import app
from fastapi.testclient import TestClient

@pytest.fixture(scope="session", autouse=True)
def setup_database():
    """创建测试数据库表"""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db():
    """获取数据库会话"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@pytest.fixture
def client():
    """FastAPI 测试客户端"""
    return TestClient(app)

@pytest.fixture
def auth_headers(client):
    """获取认证头（每个测试用唯一用户，避免积分耗尽）"""
    unique_id = uuid.uuid4().hex[:8]
    email = f"test_{unique_id}@example.com"
    # 注册测试用户
    client.post("/api/v1/auth/register", json={
        "email": email,
        "password": "test123456",
        "nickname": "测试用户"
    })
    # 登录
    response = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": "test123456"
    })
    token = response.json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}
