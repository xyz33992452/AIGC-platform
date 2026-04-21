from abc import ABC, abstractmethod
from typing import Any


class BaseAdapter(ABC):
    """适配器基类，定义统一的接口规范"""

    @abstractmethod
    def health_check(self) -> bool:
        """检查服务健康状态"""
        raise NotImplementedError

    @abstractmethod
    async def submit_task(self, params: dict[str, Any]) -> str:
        """提交任务，返回任务 ID"""
        raise NotImplementedError

    @abstractmethod
    async def query_task(self, task_id: str) -> dict[str, Any]:
        """查询任务状态和结果"""
        raise NotImplementedError
