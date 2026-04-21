"""视频处理模块测试"""
import pytest


class TestDeAiTask:
    """去AI味任务测试"""

    def test_create_de_ai_task(self, client, auth_headers):
        """创建去AI味任务"""
        response = client.post("/api/v1/video-process/de-ai", headers=auth_headers, json={
            "input_url": "https://example.com/video.mp4",
            "params": {
                "remove_metadata": True,
                "add_noise": True,
                "noise_level": 0.02,
                "color_shift": True,
                "frame_jitter": True,
            }
        })
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == 200
        assert data["message"] == "任务创建成功"
        assert data["data"]["task_type"] == "de_ai"
        assert data["data"]["status"] == "pending"
        assert "id" in data["data"]
        assert "credits_cost" in data["data"]

    def test_create_de_ai_task_minimal(self, client, auth_headers):
        """创建最小参数的去AI味任务"""
        response = client.post("/api/v1/video-process/de-ai", headers=auth_headers, json={
            "input_url": "https://example.com/video2.mp4",
            "params": {}
        })
        assert response.status_code == 201
        data = response.json()
        assert data["data"]["task_type"] == "de_ai"


class TestVideoTasks:
    """视频任务列表测试"""

    def test_get_video_tasks(self, client, auth_headers):
        """获取任务列表"""
        # 先创建几个任务
        for i in range(3):
            client.post("/api/v1/video-process/de-ai", headers=auth_headers, json={
                "input_url": f"https://example.com/video{i}.mp4",
                "params": {}
            })
        # 获取列表
        response = client.get("/api/v1/video-process/tasks", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert "items" in data["data"]
        assert data["data"]["total"] >= 3
        assert "page" in data["data"]
        assert "total_pages" in data["data"]

    def test_get_video_task(self, client, auth_headers):
        """获取任务详情"""
        # 先创建任务
        create_resp = client.post("/api/v1/video-process/de-ai", headers=auth_headers, json={
            "input_url": "https://example.com/detail-video.mp4",
            "params": {"remove_metadata": True}
        })
        task_id = create_resp.json()["data"]["id"]

        # 获取详情
        response = client.get(
            f"/api/v1/video-process/tasks/{task_id}",
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        assert data["data"]["id"] == task_id
        assert data["data"]["task_type"] == "de_ai"
        assert data["data"]["input_url"] == "https://example.com/detail-video.mp4"
        assert "status" in data["data"]
        assert "credits_cost" in data["data"]

    def test_get_video_task_not_found(self, client, auth_headers):
        """获取不存在的任务"""
        response = client.get(
            "/api/v1/video-process/tasks/nonexistent-id",
            headers=auth_headers
        )
        assert response.status_code == 404

    def test_get_video_tasks_with_filter(self, client, auth_headers):
        """按类型筛选任务"""
        response = client.get(
            "/api/v1/video-process/tasks",
            params={"task_type": "de_ai"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == 200
        for item in data["data"]["items"]:
            assert item["task_type"] == "de_ai"

    def test_get_video_tasks_pagination(self, client, auth_headers):
        """分页测试"""
        # 创建多个任务
        for i in range(5):
            client.post("/api/v1/video-process/de-ai", headers=auth_headers, json={
                "input_url": f"https://example.com/page{i}.mp4",
                "params": {}
            })
        # 第一页，每页2条
        response = client.get(
            "/api/v1/video-process/tasks",
            params={"page": 1, "page_size": 2},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert len(data["data"]["items"]) <= 2
        assert data["data"]["page_size"] == 2


class TestVideoTaskAuth:
    """视频处理接口认证测试"""

    def test_unauthorized_create_task(self, client):
        """未认证无法创建任务"""
        response = client.post("/api/v1/video-process/de-ai", json={
            "input_url": "https://example.com/test.mp4",
            "params": {}
        })
        assert response.status_code == 401

    def test_unauthorized_get_tasks(self, client):
        """未认证无法获取任务列表"""
        response = client.get("/api/v1/video-process/tasks")
        assert response.status_code == 401
