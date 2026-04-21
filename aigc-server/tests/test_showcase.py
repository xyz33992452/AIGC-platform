"""作品展示模块测试"""
import pytest


class TestWorks:
    """作品展示测试"""

    def test_get_works(self, client, auth_headers):
        """获取作品列表"""
        response = client.get("/api/v1/showcase/works", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "success"
        assert "items" in data["data"]
        assert "total" in data["data"]
        assert "page" in data["data"]
        assert "total_pages" in data["data"]

    def test_get_works_empty(self, client, auth_headers):
        """空作品列表"""
        response = client.get("/api/v1/showcase/works", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        # 即使没有作品也应该返回正确的结构
        assert isinstance(data["data"]["items"], list)
        assert data["data"]["total"] >= 0

    def test_get_works_with_pagination(self, client, auth_headers):
        """分页获取作品"""
        response = client.get(
            "/api/v1/showcase/works",
            params={"page": 1, "page_size": 10},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["data"]["page"] == 1
        assert data["data"]["page_size"] == 10

    def test_get_works_with_category_filter(self, client, auth_headers):
        """按分类筛选作品"""
        response = client.get(
            "/api/v1/showcase/works",
            params={"category": "character_gen"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200


class TestTags:
    """标签测试"""

    def test_get_tags(self, client, auth_headers):
        """获取标签列表"""
        response = client.get("/api/v1/showcase/tags", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "success"
        # 标签应该是一个列表
        assert isinstance(data["data"], list)


class TestShowcaseAuth:
    """作品展示认证测试"""

    def test_public_get_works(self, client):
        """作品列表为公开接口，无需认证即可访问"""
        response = client.get("/api/v1/showcase/works")
        assert response.status_code == 200

    def test_public_get_tags(self, client):
        """标签列表为公开接口，无需认证即可访问"""
        response = client.get("/api/v1/showcase/tags")
        assert response.status_code == 200
