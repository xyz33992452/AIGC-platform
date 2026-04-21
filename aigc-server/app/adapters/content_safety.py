import re
import logging
from typing import Any

logger = logging.getLogger(__name__)

# MVP1 简化版：基本关键词过滤
BLOCKED_KEYWORDS = [
    # 暴力相关
    "暴力", "杀", "血", "枪", "炸弹", "恐怖", "袭击",
    # 色情相关
    "色情", "裸体", "性", "黄色",
    # 政治敏感
    "政治", "反动", "颠覆",
    # 违法相关
    "赌博", "毒品", "诈骗", "洗钱",
    # 其他
    "自残", "自杀",
]

# 内容安全检查结果
class SafetyCheckResult:
    def __init__(self, is_safe: bool, reason: str = "", matched_keywords: list[str] | None = None):
        self.is_safe = is_safe
        self.reason = reason
        self.matched_keywords = matched_keywords or []


class ContentSafetyAdapter:
    """内容安全适配器（MVP1 简化版，关键词过滤）"""

    def __init__(self, blocked_keywords: list[str] | None = None):
        self.blocked_keywords = blocked_keywords or BLOCKED_KEYWORDS
        # 编译正则表达式
        self.patterns = [re.compile(keyword) for keyword in self.blocked_keywords]

    def check_text(self, text: str) -> SafetyCheckResult:
        """检查文本内容安全性"""
        if not text:
            return SafetyCheckResult(is_safe=True)

        matched = []
        for pattern, keyword in zip(self.patterns, self.blocked_keywords):
            if pattern.search(text):
                matched.append(keyword)

        if matched:
            reason = f"内容包含敏感关键词: {', '.join(matched)}"
            logger.warning(f"Content safety check failed: {reason}")
            return SafetyCheckResult(
                is_safe=False,
                reason=reason,
                matched_keywords=matched,
            )

        return SafetyCheckResult(is_safe=True)

    def check_image(self, image_url: str) -> SafetyCheckResult:
        """
        检查图片安全性（MVP1 简化版，仅检查 URL 中的关键词）
        完整版本应集成图片审核 API
        """
        if not image_url:
            return SafetyCheckResult(is_safe=True)

        # 检查 URL 中是否包含敏感关键词
        return self.check_text(image_url)

    def check_video(self, video_url: str) -> SafetyCheckResult:
        """
        检查视频安全性（MVP1 简化版，仅检查 URL 中的关键词）
        完整版本应集成视频审核 API
        """
        if not video_url:
            return SafetyCheckResult(is_safe=True)

        return self.check_text(video_url)

    def check_generation_params(self, params: dict[str, Any]) -> SafetyCheckResult:
        """检查生成参数中的文本内容"""
        text_fields = ["prompt", "description", "name", "title"]

        for field in text_fields:
            value = params.get(field, "")
            if isinstance(value, str) and value:
                result = self.check_text(value)
                if not result.is_safe:
                    return result

        # 检查标签列表
        tags = params.get("tags", [])
        if isinstance(tags, list):
            for tag in tags:
                result = self.check_text(str(tag))
                if not result.is_safe:
                    return result

        return SafetyCheckResult(is_safe=True)


def get_content_safety() -> ContentSafetyAdapter:
    """获取内容安全适配器实例"""
    return ContentSafetyAdapter()
