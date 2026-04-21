"""资产管理模块测试"""
import pytest


class TestCharacter:
    """人物管理测试"""

    def test_create_character(self, client, auth_headers):
        """创建人物"""
        response = client.post("/api/v1/assets/characters", headers=auth_headers, json={
            "name": "测试人物",
            "description": "一个测试用的人物角色",
            "gender": "female",
            "age_range": "20-30",
            "style_tags": ["写实", "现代"],
            "reference_images": [],
            "thumbnail_url": "",
            "is_public": True
        })
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "创建成功"
        assert data["data"]["name"] == "测试人物"
        assert data["data"]["gender"] == "female"
        assert "id" in data["data"]

    def test_get_characters(self, client, auth_headers):
        """获取人物列表"""
        # 先创建几个人物
        for i in range(3):
            client.post("/api/v1/assets/characters", headers=auth_headers, json={
                "name": f"人物{i}",
                "description": f"测试人物{i}",
                "gender": "male",
            })
        # 获取列表
        response = client.get("/api/v1/assets/characters", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert "items" in data["data"]
        assert data["data"]["total"] >= 3
        assert data["data"]["page"] == 1

    def test_update_character(self, client, auth_headers):
        """更新人物"""
        # 先创建
        create_resp = client.post("/api/v1/assets/characters", headers=auth_headers, json={
            "name": "待更新人物",
            "description": "原始描述",
            "gender": "male",
        })
        character_id = create_resp.json()["data"]["id"]

        # 更新
        response = client.put(
            f"/api/v1/assets/characters/{character_id}",
            headers=auth_headers,
            json={
                "name": "已更新人物",
                "description": "更新后的描述",
                "gender": "female",
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["data"]["name"] == "已更新人物"
        assert data["data"]["description"] == "更新后的描述"
        assert data["data"]["gender"] == "female"

    def test_delete_character(self, client, auth_headers):
        """删除人物"""
        # 先创建
        create_resp = client.post("/api/v1/assets/characters", headers=auth_headers, json={
            "name": "待删除人物",
            "description": "即将删除",
        })
        character_id = create_resp.json()["data"]["id"]

        # 删除
        response = client.delete(
            f"/api/v1/assets/characters/{character_id}",
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "删除成功"

        # 确认已删除
        get_resp = client.get(
            f"/api/v1/assets/characters/{character_id}",
            headers=auth_headers,
        )
        assert get_resp.status_code == 404

    def test_get_character_detail(self, client, auth_headers):
        """获取人物详情"""
        # 先创建
        create_resp = client.post("/api/v1/assets/characters", headers=auth_headers, json={
            "name": "详情人物",
            "description": "查看详情用",
            "gender": "female",
            "age_range": "25-35",
        })
        character_id = create_resp.json()["data"]["id"]

        # 获取详情
        response = client.get(
            f"/api/v1/assets/characters/{character_id}",
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["data"]["name"] == "详情人物"
        assert data["data"]["age_range"] == "25-35"


class TestCostume:
    """服装管理测试"""

    def test_create_costume(self, client, auth_headers):
        """创建服装"""
        response = client.post("/api/v1/assets/costumes", headers=auth_headers, json={
            "name": "测试服装",
            "category": "上装",
            "image_url": "https://example.com/costume.jpg",
            "thumbnail_url": "",
            "character_ids": [],
            "tags": ["现代", "休闲"]
        })
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == 200
        assert data["data"]["name"] == "测试服装"
        assert data["data"]["category"] == "上装"
        assert "id" in data["data"]

    def test_get_costumes(self, client, auth_headers):
        """获取服装列表"""
        response = client.get("/api/v1/assets/costumes", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert "items" in data["data"]


class TestScene:
    """场景管理测试"""

    def test_create_scene(self, client, auth_headers):
        """创建场景"""
        response = client.post("/api/v1/assets/scenes", headers=auth_headers, json={
            "name": "测试场景",
            "category": "室内",
            "image_url": "https://example.com/scene.jpg",
            "thumbnail_url": "",
            "lighting": "自然光",
            "atmosphere": "温馨",
            "color_tone": "暖色调",
            "tags": ["室内", "客厅"]
        })
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == 200
        assert data["data"]["name"] == "测试场景"
        assert data["data"]["category"] == "室内"
        assert data["data"]["lighting"] == "自然光"
        assert "id" in data["data"]

    def test_get_scenes(self, client, auth_headers):
        """获取场景列表"""
        response = client.get("/api/v1/assets/scenes", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert "items" in data["data"]


class TestProp:
    """道具管理测试"""

    def test_create_prop(self, client, auth_headers):
        """创建道具"""
        response = client.post("/api/v1/assets/props", headers=auth_headers, json={
            "name": "测试道具",
            "image_url": "https://example.com/prop.jpg",
            "thumbnail_url": "",
            "has_transparent_bg": True,
            "scene_ids": [],
            "tags": ["家具", "椅子"]
        })
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == 200
        assert data["data"]["name"] == "测试道具"
        assert data["data"]["has_transparent_bg"] is True
        assert "id" in data["data"]

    def test_get_props(self, client, auth_headers):
        """获取道具列表"""
        response = client.get("/api/v1/assets/props", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert "items" in data["data"]


class TestAssetAuth:
    """资产接口认证测试"""

    def test_unauthorized_access(self, client):
        """未认证无法访问资产接口"""
        response = client.get("/api/v1/assets/characters")
        assert response.status_code == 401

    def test_cannot_update_other_user_character(self, client):
        """无法更新其他用户的人物"""
        # 用户A注册并创建人物
        client.post("/api/v1/auth/register", json={
            "email": "user_a@example.com",
            "password": "test123456",
            "nickname": "用户A"
        })
        login_a = client.post("/api/v1/auth/login", json={
            "email": "user_a@example.com",
            "password": "test123456"
        })
        token_a = login_a.json()["data"]["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        create_resp = client.post("/api/v1/assets/characters", headers=headers_a, json={
            "name": "A的人物",
        })
        character_id = create_resp.json()["data"]["id"]

        # 用户B尝试更新
        client.post("/api/v1/auth/register", json={
            "email": "user_b@example.com",
            "password": "test123456",
            "nickname": "用户B"
        })
        login_b = client.post("/api/v1/auth/login", json={
            "email": "user_b@example.com",
            "password": "test123456"
        })
        token_b = login_b.json()["data"]["access_token"]
        headers_b = {"Authorization": f"Bearer {token_b}"}

        response = client.put(
            f"/api/v1/assets/characters/{character_id}",
            headers=headers_b,
            json={"name": "被篡改"}
        )
        assert response.status_code == 403
