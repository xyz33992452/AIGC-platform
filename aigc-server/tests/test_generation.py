"""生成模块测试"""
import pytest


class TestCharacterGeneration:
    """文生图测试"""

    def test_create_character_gen_task(self, client, auth_headers):
        """创建文生图任务"""
        response = client.post("/api/v1/generation/character", headers=auth_headers, json={
            "prompt": "一个穿着白色连衣裙的年轻女性，站在樱花树下，写实风格",
            "reference_images": [],
            "style": "realistic",
            "aspect_ratio": "1:1",
            "character_id": None
        })
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "任务创建成功"
        assert data["data"]["task_type"] == "character_gen"
        assert data["data"]["status"] == "pending"
        assert "id" in data["data"]
        assert "credits_cost" in data["data"]

    def test_create_character_gen_with_style(self, client, auth_headers):
        """创建不同风格的文生图任务"""
        styles = ["anime", "realistic", "illustration"]
        for style in styles:
            response = client.post("/api/v1/generation/character", headers=auth_headers, json={
                "prompt": f"测试{style}风格",
                "style": style,
                "aspect_ratio": "16:9"
            })
            assert response.status_code == 201
            data = response.json()
            assert data["data"]["task_type"] == "character_gen"

    def test_create_character_gen_empty_prompt(self, client, auth_headers):
        """空prompt创建任务失败"""
        response = client.post("/api/v1/generation/character", headers=auth_headers, json={
            "prompt": "",
            "style": "realistic"
        })
        assert response.status_code == 422


class TestGenerationTasks:
    """生成任务列表测试"""

    def test_get_generation_tasks(self, client, auth_headers):
        """获取任务列表"""
        # 先创建几个任务
        for i in range(3):
            client.post("/api/v1/generation/character", headers=auth_headers, json={
                "prompt": f"测试任务{i}",
                "style": "realistic"
            })
        # 获取列表
        response = client.get("/api/v1/generation/tasks", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert "items" in data["data"]
        assert data["data"]["total"] >= 3
        assert "page" in data["data"]
        assert "total_pages" in data["data"]

    def test_get_generation_tasks_with_filter(self, client, auth_headers):
        """按类型筛选任务"""
        response = client.get(
            "/api/v1/generation/tasks",
            params={"task_type": "character_gen"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        # 所有返回的任务应该是 character_gen 类型
        for item in data["data"]["items"]:
            assert item["task_type"] == "character_gen"

    def test_get_generation_task(self, client, auth_headers):
        """获取任务详情"""
        # 先创建任务
        create_resp = client.post("/api/v1/generation/character", headers=auth_headers, json={
            "prompt": "查看详情的任务",
            "style": "realistic"
        })
        task_id = create_resp.json()["data"]["id"]

        # 获取详情
        response = client.get(
            f"/api/v1/generation/character/{task_id}",
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["data"]["id"] == task_id
        assert data["data"]["task_type"] == "character_gen"
        assert "status" in data["data"]
        assert "input_params" in data["data"]

    def test_get_generation_task_not_found(self, client, auth_headers):
        """获取不存在的任务"""
        response = client.get(
            "/api/v1/generation/character/nonexistent-id",
            headers=auth_headers
        )
        assert response.status_code == 404

    def test_get_generation_tasks_pagination(self, client, auth_headers):
        """分页测试"""
        # 创建多个任务
        for i in range(5):
            client.post("/api/v1/generation/character", headers=auth_headers, json={
                "prompt": f"分页任务{i}",
                "style": "realistic"
            })
        # 第一页，每页2条
        response = client.get(
            "/api/v1/generation/tasks",
            params={"page": 1, "page_size": 2},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert len(data["data"]["items"]) <= 2
        assert data["data"]["page_size"] == 2


class TestGenerationAuth:
    """生成接口认证测试"""

    def test_unauthorized_create_task(self, client):
        """未认证无法创建任务"""
        response = client.post("/api/v1/generation/character", json={
            "prompt": "未认证测试",
            "style": "realistic"
        })
        assert response.status_code == 401

    def test_unauthorized_get_tasks(self, client):
        """未认证无法获取任务列表"""
        response = client.get("/api/v1/generation/tasks")
        assert response.status_code == 401
