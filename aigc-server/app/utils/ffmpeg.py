import json
import subprocess
import os
import tempfile
from typing import Any

from app.config import settings


def _run_ffmpeg(args: list[str], timeout: int = 300) -> subprocess.CompletedProcess:
    """执行 FFmpeg 命令"""
    cmd = [settings.FFMPEG_PATH] + args
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        if result.returncode != 0:
            raise RuntimeError(
                f"FFmpeg command failed: {' '.join(cmd)}\n"
                f"stderr: {result.stderr}"
            )
        return result
    except FileNotFoundError:
        raise RuntimeError(
            f"FFmpeg not found at '{settings.FFMPEG_PATH}'. "
            "Please install FFmpeg or set the correct path."
        )
    except subprocess.TimeoutExpired:
        raise RuntimeError(f"FFmpeg command timed out after {timeout} seconds")


def _run_ffprobe(args: list[str], timeout: int = 30) -> subprocess.CompletedProcess:
    """执行 FFprobe 命令"""
    cmd = [settings.FFPROBE_PATH] + args
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        return result
    except FileNotFoundError:
        raise RuntimeError(
            f"FFprobe not found at '{settings.FFPROBE_PATH}'. "
            "Please install FFmpeg or set the correct path."
        )


def get_video_info(video_path: str) -> dict[str, Any]:
    """获取视频信息（时长、分辨率、帧率等）"""
    result = _run_ffprobe([
        "-v", "quiet",
        "-print_format", "json",
        "-show_format",
        "-show_streams",
        video_path,
    ])

    if result.returncode != 0:
        raise RuntimeError(f"Failed to get video info: {result.stderr}")

    info = json.loads(result.stdout)
    video_stream = None
    audio_stream = None

    for stream in info.get("streams", []):
        if stream.get("codec_type") == "video" and video_stream is None:
            video_stream = stream
        elif stream.get("codec_type") == "audio" and audio_stream is None:
            audio_stream = stream

    format_info = info.get("format", {})

    result_info = {
        "duration": float(format_info.get("duration", 0)),
        "size": int(format_info.get("size", 0)),
        "bit_rate": int(format_info.get("bit_rate", 0)),
        "format_name": format_info.get("format_name", ""),
    }

    if video_stream:
        result_info["width"] = int(video_stream.get("width", 0))
        result_info["height"] = int(video_stream.get("height", 0))
        result_info["fps"] = eval(video_stream.get("r_frame_rate", "0/1"))  # noqa: S307
        result_info["video_codec"] = video_stream.get("codec_name", "")
        result_info["video_bit_rate"] = int(video_stream.get("bit_rate", 0))

    if audio_stream:
        result_info["audio_codec"] = audio_stream.get("codec_name", "")
        result_info["audio_bit_rate"] = int(audio_stream.get("bit_rate", 0))
        result_info["sample_rate"] = int(audio_stream.get("sample_rate", 0))

    return result_info


def de_ai_video(input_path: str, output_path: str, params: dict | None = None) -> str:
    """
    去AI味管线：
    - 轻微的色彩抖动（模拟自然拍摄的色彩偏差）
    - 添加微弱的胶片颗粒噪声
    - 轻微的亮度/对比度波动
    """
    params = params or {}
    grain_strength = params.get("grain_strength", 0.02)
    color_shift = params.get("color_shift", 0.01)
    brightness_var = params.get("brightness_var", 0.005)

    args = [
        "-i", input_path,
        # 添加胶片颗粒噪声
        "-vf", (
            f"noise=alls={grain_strength}:allf=t+u,"
            f"eq=brightness={brightness_var}:contrast=1.01:saturation={1 + color_shift},"
            f"colormatrix=bt601:bt709"
        ),
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "18",
        "-c:a", "aac",
        "-b:a", "128k",
        "-y",
        output_path,
    ]
    _run_ffmpeg(args)
    return output_path


def matting_video(input_path: str, output_path: str) -> str:
    """
    视频抠像（简化版）：
    使用色度键（绿幕/蓝幕）或基于颜色的简单抠图。
    完整版本应集成 RVM (Robust Video Matting) 模型。
    """
    # 简化版：使用 chromakey 滤镜（假设背景为绿色）
    args = [
        "-i", input_path,
        "-vf", "chromakey=color=0x00FF00:similarity=0.1:blend=0.1",
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "18",
        "-c:a", "aac",
        "-b:a", "128k",
        "-y",
        output_path,
    ]
    _run_ffmpeg(args)
    return output_path


def merge_video_image(
    video_path: str,
    image_path: str,
    output_path: str,
    params: dict | None = None,
) -> str:
    """
    视频图片合并：
    将图片叠加到视频上（如水印、贴纸等）
    """
    params = params or {}
    position = params.get("position", "overlay=10:10")  # 左上角
    scale = params.get("scale", "")  # 如 "scale=320:-1"

    filter_chain = ""
    if scale:
        filter_chain = f"[1:v]{scale}[img];[0:v][img]{position}"
    else:
        filter_chain = f"[0:v][1:v]{position}"

    args = [
        "-i", video_path,
        "-i", image_path,
        "-filter_complex", filter_chain,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "18",
        "-c:a", "aac",
        "-b:a", "128k",
        "-shortest",
        "-y",
        output_path,
    ]
    _run_ffmpeg(args)
    return output_path


def blur_video(input_path: str, output_path: str, params: dict | None = None) -> str:
    """
    视频模糊处理
    """
    params = params or {}
    blur_type = params.get("blur_type", "box")  # box / gaussian / smart
    strength = params.get("strength", 5)

    if blur_type == "gaussian":
        vf = f"gblur=sigma={strength}"
    elif blur_type == "smart":
        # 智能模糊：仅模糊检测到的人脸区域（简化版用全局模糊）
        vf = f"boxblur={strength}:{strength}"
    else:
        vf = f"boxblur={strength}:{strength}"

    args = [
        "-i", input_path,
        "-vf", vf,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "18",
        "-c:a", "aac",
        "-b:a", "128k",
        "-y",
        output_path,
    ]
    _run_ffmpeg(args)
    return output_path


def add_noise(input_path: str, output_path: str, params: dict | None = None) -> str:
    """
    添加白噪音到视频
    """
    params = params or {}
    noise_amount = params.get("noise_amount", 0.03)
    noise_type = params.get("noise_type", "white")  # white / uniform

    if noise_type == "uniform":
        vf = f"noise=alls={noise_amount}:allf=u"
    else:
        vf = f"noise=alls={noise_amount}:allf=t+u"

    args = [
        "-i", input_path,
        "-vf", vf,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "18",
        "-c:a", "aac",
        "-b:a", "128k",
        "-y",
        output_path,
    ]
    _run_ffmpeg(args)
    return output_path


def convert_video(input_path: str, output_path: str, params: dict | None = None) -> str:
    """
    视频格式转换
    """
    params = params or {}
    codec = params.get("codec", "libx264")
    audio_codec = params.get("audio_codec", "aac")
    crf = params.get("crf", 18)
    resolution = params.get("resolution", "")  # 如 "1280x720"

    args = [
        "-i", input_path,
    ]

    if resolution:
        args.extend(["-s", resolution])

    args.extend([
        "-c:v", codec,
        "-preset", "medium",
        "-crf", str(crf),
        "-c:a", audio_codec,
        "-b:a", "128k",
        "-y",
        output_path,
    ])

    _run_ffmpeg(args)
    return output_path


def concat_videos(video_paths: list[str], output_path: str) -> str:
    """
    视频拼接：将多个视频文件按顺序拼接为一个视频
    """
    if not video_paths:
        raise ValueError("No video paths provided for concatenation")

    if len(video_paths) == 1:
        # 只有一个视频，直接复制
        args = [
            "-i", video_paths[0],
            "-c", "copy",
            "-y",
            output_path,
        ]
        _run_ffmpeg(args)
        return output_path

    # 创建 concat 文件列表
    concat_content = ""
    for vp in video_paths:
        safe_path = vp.replace("'", "'\\''")
        concat_content += f"file '{safe_path}'\n"

    # 使用临时文件存放 concat 列表
    with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
        f.write(concat_content)
        concat_file = f.name

    try:
        args = [
            "-f", "concat",
            "-safe", "0",
            "-i", concat_file,
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "18",
            "-c:a", "aac",
            "-b:a", "128k",
            "-y",
            output_path,
        ]
        _run_ffmpeg(args)
    finally:
        os.unlink(concat_file)

    return output_path
