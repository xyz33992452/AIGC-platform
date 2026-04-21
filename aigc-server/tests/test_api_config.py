"""接口管理模块测试"""
import pytest


class TestApiConfigTemplates:
    """预设模板测试"""

    def test_get_templates(self, client, auth_headers):
        """获取预设模板"""
        response = client.get("/api/v1/api-config/templates", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "success"
        # 模板应该是一个列表
        assert isinstance(data["data"], list)


class TestApiConfigCRUD:
    """API配置增删改查测试"""

    def test_create_api_config(self, client, auth_headers):
        """创建API配置"""
        response = client.post("/api/v1/api-config", headers=auth_headers, json={
            "name": "测试配置",
            "provider": "runninghub",
            "function_type": "character_gen",
            "api_url": "https://api.example.com/submit",
            "auth_type": "bearer",
            "auth_config": {"api_key": "test-key"},
            "request_template": {},
            "priority": 10,
            "is_active": True,
            "is_default": False
        })
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "创建成功"
        assert data["data"]["name"] == "测试配置"
        assert data["data"]["provider"] == "runninghub"
        assert data["data"]["function_type"] == "character_gen"
        assert data["data"]["priority"] == 10
        assert data["data"]["is_active"] is True
        assert "id" in data["data"]

    def test_get_api_configs(self, client, auth_headers):
        """获取配置列表"""
        # 先创建一个配置
        client.post("/api/v1/api-config", headers=auth_headers, json={
            "name": "列表测试配置",
            "provider": "runninghub",
            "function_type": "character_gen",
            "api_url": "https://api.example.com/list-test",
            "is_active": True,
        })
        # 获取列表
        response = client.get("/api/v1/api-config", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert "items" in data["data"]
        assert data["data"]["total"] >= 1

    def test_update_api_config(self, client, auth_headers):
        """更新配置"""
        # 先创建
        create_resp = client.post("/api/v1/api-config", headers=auth_headers, json={
            "name": "待更新配置",
            "provider": "runninghub",
            "function_type": "character_gen",
            "api_url": "https://api.example.com/original",
            "priority": 5,
        })
        config_id = create_resp.json()["data"]["id"]

        # 更新
        response = client.put(
            f"/api/v1/api-config/{config_id}",
            headers=auth_headers,
            json={
                "name": "已更新配置",
                "priority": 20,
                "is_active": False,
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["data"]["name"] == "已更新配置"
        assert data["data"]["priority"] == 20
        assert data["data"]["is_active"] is False

    def test_delete_api_config(self, client, auth_headers):
        """删除配置"""
        # 先创建
        create_resp = client.post("/api/v1/api-config", headers=auth_headers, json={
            "name": "待删除配置",
            "provider": "runninghub",
            "function_type": "character_gen",
            "api_url": "https://api.example.com/to-delete",
        })
        config_id = create_resp.json()["data"]["id"]

        # 删除
        response = client.delete(
            f"/api/v1/api-config/{config_id}",
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "删除成功"

    def test_activate_api_config(self, client, auth_headers):
        """激活配置"""
        # 先创建一个非激活的配置
        create_resp = client.post("/api/v1/api-config", headers=auth_headers, json={
            "name": "待激活配置",
            "provider": "runninghub",
            "function_type": "character_gen",
            "api_url": "https://api.example.com/to-activate",
            "is_active": False,
        })
        config_id = create_resp.json()["data"]["id"]

        # 激活
        response = client.put(
            f"/api/v1/api-config/{config_id}/activate",
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "激活成功"
        assert data["data"]["is_active"] is True


class TestApiConfigAuth:
    """接口管理认证测试"""

    def test_unauthorized_access(self, client):
        """未认证无法访问配置接口"""
        response = client.get("/api/v1/api-config")
        assert response.status_code == 401

    def test_unauthorized_create(self, client):
        """未认证无法创建配置"""
        response = client.post("/api/v1/api-config", json={
            "name": "未认证配置",
            "provider": "runninghub",
            "function_type": "character_gen",
        })
        assert response.status_code == 401


class TestApiConfigFilter:
    """配置筛选测试"""

    def test_filter_by_function_type(self, client, auth_headers):
        """按功能类型筛选"""
        response = client.get(
            "/api/v1/api-config",
            params={"function_type": "character_gen"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        for item in data["data"]["items"]:
            assert item["function_type"] == "character_gen"

    def test_filter_by_active_status(self, client, auth_headers):
        """按激活状态筛选"""
        response = client.get(
            "/api/v1/api-config",
            params={"is_active": True},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        for item in data["data"]["items"]:
            assert item["is_active"] is True
