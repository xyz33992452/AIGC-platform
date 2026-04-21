"""认证模块测试"""
import pytest


class TestRegister:
    """注册接口测试"""

    def test_register(self, client):
        """注册成功"""
        response = client.post("/api/v1/auth/register", json={
            "email": "newuser@example.com",
            "password": "test123456",
            "nickname": "新用户"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "注册成功"
        assert data["data"]["email"] == "newuser@example.com"
        assert data["data"]["nickname"] == "新用户"
        assert "id" in data["data"]

    def test_register_duplicate_email(self, client):
        """重复邮箱注册失败"""
        # 先注册一个用户
        client.post("/api/v1/auth/register", json={
            "email": "dup@example.com",
            "password": "test123456",
            "nickname": "用户A"
        })
        # 用相同邮箱再次注册
        response = client.post("/api/v1/auth/register", json={
            "email": "dup@example.com",
            "password": "test654321",
            "nickname": "用户B"
        })
        assert response.status_code == 400

    def test_register_short_password(self, client):
        """密码过短注册失败"""
        response = client.post("/api/v1/auth/register", json={
            "email": "short@example.com",
            "password": "123",
            "nickname": "短密码"
        })
        assert response.status_code == 422

    def test_register_invalid_email(self, client):
        """无效邮箱注册失败"""
        response = client.post("/api/v1/auth/register", json={
            "email": "not-an-email",
            "password": "test123456",
            "nickname": "无效邮箱"
        })
        assert response.status_code == 422


class TestLogin:
    """登录接口测试"""

    def test_login(self, client):
        """登录成功获取token"""
        # 先注册
        client.post("/api/v1/auth/register", json={
            "email": "login@example.com",
            "password": "test123456",
            "nickname": "登录用户"
        })
        # 登录
        response = client.post("/api/v1/auth/login", json={
            "email": "login@example.com",
            "password": "test123456"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "登录成功"
        assert "access_token" in data["data"]
        assert data["data"]["token_type"] == "bearer"
        assert "user" in data["data"]
        assert data["data"]["user"]["email"] == "login@example.com"

    def test_login_wrong_password(self, client):
        """错误密码登录失败"""
        # 先注册
        client.post("/api/v1/auth/register", json={
            "email": "wrong@example.com",
            "password": "test123456",
            "nickname": "密码错误"
        })
        # 用错误密码登录
        response = client.post("/api/v1/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401

    def test_login_nonexistent_user(self, client):
        """不存在的用户登录失败"""
        response = client.post("/api/v1/auth/login", json={
            "email": "nonexistent@example.com",
            "password": "test123456"
        })
        assert response.status_code == 401


class TestGetMe:
    """获取当前用户信息测试"""

    def test_get_me(self, client, auth_headers):
        """获取当前用户信息"""
        response = client.get("/api/v1/auth/me", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert "@example.com" in data["data"]["email"]
        assert data["data"]["nickname"] == "测试用户"
        assert "id" in data["data"]
        assert "credits_balance" in data["data"]

    def test_get_me_unauthorized(self, client):
        """未认证访问失败"""
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401

    def test_get_me_invalid_token(self, client):
        """无效token访问失败"""
        response = client.get("/api/v1/auth/me", headers={
            "Authorization": "Bearer invalid_token_here"
        })
        assert response.status_code == 401
