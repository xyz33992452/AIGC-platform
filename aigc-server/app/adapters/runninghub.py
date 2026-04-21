import io
import logging
from typing import Any

import httpx

from app.adapters.base import BaseAdapter
from app.config import settings

logger = logging.getLogger(__name__)


class RunningHubAdapter(BaseAdapter):
    """RunningHub API 适配器"""

    def __init__(self, api_key: str | None = None):
        self.api_key = (api_key or settings.RUNNINGHUB_API_KEY).strip() if (api_key or settings.RUNNINGHUB_API_KEY) else ""
        self.base_url = (settings.RUNNINGHUB_BASE_URL).strip()
        self.character_app_id = settings.RUNNINGHUB_CHARACTER_APP_ID.strip()
        self.motion_app_id = settings.RUNNINGHUB_MOTION_APP_ID.strip()

    def _get_headers(self) -> dict[str, str]:
        """获取请求头"""
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    def health_check(self) -> bool:
        """检查 RunningHub API 连通性（同步版本）"""
        try:
            with httpx.Client(timeout=10) as client:
                response = client.get(
                    f"{self.base_url}/openapi/v2/status",
                    headers=self._get_headers(),
                )
                return response.status_code in (200, 400, 401, 404)
        except httpx.HTTPError:
            return False

    def submit_task_sync(
        self,
        app_id: str,
        node_info_list: list[dict[str, Any]],
        instance_type: str = "plus",
        use_personal_queue: bool = False,
    ) -> str:
        """
        提交任务到 RunningHub (同步版本，使用 requests)
        返回 task_id
        """
        import requests

        payload = {
            "randomSeed": True,
            "instanceType": instance_type,
            "nodeInfoList": node_info_list,
            "retainSeconds": 0,
            "usePersonalQueue": use_personal_queue,
        }

        url = f"{self.base_url}/openapi/v2/run/ai-app/{app_id}"

        headers = self._get_headers()

        response = requests.post(
            url,
            headers=headers,
            json=payload,
            timeout=60
        )
        logger.info(f"Submit task response status: {response.status_code}")
        logger.info(f"Submit task response body: {response.text}")
        response.raise_for_status()
        data = response.json()

        # 提取 task_id（可能的字段名：taskId、task_id、data.taskId）
        task_id = data.get("taskId", "")
        if not task_id:
            # 尝试其他字段名
            task_id = data.get("task_id", "")
        if not task_id:
            # 尝试从 data 子对象中提取
            task_id = data.get("data", {}).get("taskId", "")
        if not task_id:
            task_id = data.get("data", {}).get("task_id", "")

        if not task_id:
            logger.error(f"RunningHub response missing task_id: {data}")
            raise RuntimeError(f"RunningHub returned empty task_id, response: {data}")

        logger.info(f"Submitted task to RunningHub, task_id={task_id}, status={data.get('status', 'UNKNOWN')}")
        return task_id

    def query_task_sync(self, task_id: str) -> dict[str, Any]:
        """
        查询 RunningHub 任务状态 (同步版本，使用 requests)
        返回包含 status, results 等字段的字典
        """
        import requests

        payload = {"taskId": task_id}

        headers = self._get_headers()

        response = requests.post(
            f"{self.base_url}/openapi/v2/query",
            headers=headers,
            json=payload,
            timeout=30
        )
        response.raise_for_status()
        data = response.json()

        status = data.get("status", "UNKNOWN")
        results = data.get("results", [])

        result_url = ""
        if results and len(results) > 0:
            first_result = results[0]
            result_url = first_result.get("url", "")

        return {
            "task_id": task_id,
            "status": status,
            "progress": 100 if status == "SUCCESS" else 0,
            "results": results,
            "result_url": result_url,
            "error_message": data.get("errorMessage", "") or data.get("failedReason", ""),
        }

    def upload_file_sync(self, file_path_or_bytes: str | bytes, filename: str = "") -> str:
        """
        上传文件到 RunningHub (同步版本，用于 Huey Worker)
        使用 requests 库替代 httpx（更稳定）
        返回 openapi/ 格式的文件名，用于任务提交的 fieldValue
        """
        import requests

        if isinstance(file_path_or_bytes, str):
            with open(file_path_or_bytes, "rb") as f:
                file_bytes = f.read()
            if not filename:
                filename = file_path_or_bytes.split("/")[-1]
        else:
            file_bytes = file_path_or_bytes
            if not filename:
                filename = "upload.bin"

        logger.info(f"Uploading file to RunningHub: filename={filename}, size={len(file_bytes)} bytes")

        # 使用 requests 库
        files = {"file": (filename, file_bytes)}
        headers = {"Authorization": f"Bearer {self.api_key}"}

        response = requests.post(
            f"{self.base_url}/openapi/v2/media/upload/binary",
            headers=headers,
            files=files,
            timeout=120
        )

        logger.info(f"Upload response status: {response.status_code}")
        response.raise_for_status()
        data = response.json()
        logger.info(f"Upload response data: {data}")

        code = data.get("code")
        if code != 0:
            error_msg = data.get("msg") or data.get("message") or "Unknown error"
            raise RuntimeError(f"RunningHub upload file failed (code={code}): {error_msg}")

        # 返回 openapi/ 格式的文件名（用于任务提交的 fieldValue）
        file_name = data.get("data", {}).get("fileName", "")
        if not file_name:
            raise RuntimeError("RunningHub returned empty fileName")

        # fileName 格式: "openapi/xxxxx.jpg" 或 "xxxxx.jpg"
        # 确保格式为 openapi/xxxxx.ext
        if not file_name.startswith("openapi/"):
            file_name = f"openapi/{file_name}"

        logger.info(f"Uploaded file to RunningHub successfully, fieldValue={file_name}")
        return file_name

    async def submit_task(
        self,
        app_id: str,
        node_info_list: list[dict[str, Any]],
        instance_type: str = "default",
        use_personal_queue: bool = False,
    ) -> str:
        """异步版本"""
        return self.submit_task_sync(app_id, node_info_list, instance_type, use_personal_queue)

    async def query_task(self, task_id: str) -> dict[str, Any]:
        """异步版本"""
        return self.query_task_sync(task_id)

    async def upload_file(self, file_path_or_bytes: str | bytes, filename: str = "") -> str:
        """异步版本"""
        return self.upload_file_sync(file_path_or_bytes, filename)

    async def generate_character(
        self,
        prompt: str,
        reference_images: list[str] | None = None,
        style: str = "realistic",
        aspect_ratio: str = "1:1",
    ) -> str:
        """创建文生图任务"""
        node_info_list = [
            {
                "nodeId": "114",
                "fieldName": "text",
                "fieldValue": prompt,
            },
        ]

        if reference_images:
            for idx, img_url in enumerate(reference_images):
                node_info_list.append({
                    "nodeId": "114",
                    "fieldName": f"referenceImage{idx + 1}",
                    "fieldValue": img_url,
                })

        return await self.submit_task(
            app_id=self.character_app_id,
            node_info_list=node_info_list,
            use_personal_queue=False,
        )

    async def transfer_motion(
        self,
        character_image_url: str,
        motion_video_url: str,
        prompt: str = "",
    ) -> str:
        """创建动作迁移任务"""
        node_info_list = [
            {
                "nodeId": "275",
                "fieldName": "video",
                "fieldValue": motion_video_url,
                "description": "video",
            },
            {
                "nodeId": "299",
                "fieldName": "image",
                "fieldValue": character_image_url,
                "description": "image",
            },
        ]

        if prompt:
            node_info_list.append({
                "nodeId": "275",
                "fieldName": "text",
                "fieldValue": prompt,
            })

        return await self.submit_task(
            app_id=self.motion_app_id,
            node_info_list=node_info_list,
            instance_type="plus",
            use_personal_queue=False,
        )

    # 同步版本的生成方法
    def generate_character_sync(
        self,
        prompt: str,
        reference_images: list[str] | None = None,
        style: str = "realistic",
        aspect_ratio: str = "1:1",
    ) -> str:
        """创建文生图任务（同步版本）"""
        node_info_list = [
            {
                "nodeId": "114",
                "fieldName": "text",
                "fieldValue": prompt,
            },
        ]

        if reference_images:
            for idx, img_url in enumerate(reference_images):
                node_info_list.append({
                    "nodeId": "114",
                    "fieldName": f"referenceImage{idx + 1}",
                    "fieldValue": img_url,
                })

        return self.submit_task_sync(
            app_id=self.character_app_id,
            node_info_list=node_info_list,
            use_personal_queue=False,
        )

    def transfer_motion_sync(
        self,
        character_image_url: str,
        motion_video_url: str,
        prompt: str = "",
    ) -> str:
        """创建动作迁移任务（同步版本）"""
        node_info_list = [
            {
                "nodeId": "275",
                "fieldName": "video",
                "fieldValue": motion_video_url,
                "description": "video",
            },
            {
                "nodeId": "299",
                "fieldName": "image",
                "fieldValue": character_image_url,
                "description": "image",
            },
        ]

        if prompt:
            node_info_list.append({
                "nodeId": "275",
                "fieldName": "text",
                "fieldValue": prompt,
            })

        return self.submit_task_sync(
            app_id=self.motion_app_id,
            node_info_list=node_info_list,
            instance_type="plus",
            use_personal_queue=False,
        )


def get_runninghub_adapter() -> RunningHubAdapter:
    """获取 RunningHubAdapter 实例"""
    return RunningHubAdapter()