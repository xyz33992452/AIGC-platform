import io
import uuid
from datetime import timedelta

from minio import Minio
from minio.error import S3Error

from app.config import settings


class MinIOStorage:
    """MinIO 对象存储封装"""

    def __init__(
        self,
        endpoint: str | None = None,
        access_key: str | None = None,
        secret_key: str | None = None,
        bucket: str | None = None,
        secure: bool | None = None,
    ):
        self.endpoint = endpoint or settings.MINIO_ENDPOINT
        self.access_key = access_key or settings.MINIO_ACCESS_KEY
        self.secret_key = secret_key or settings.MINIO_SECRET_KEY
        self.bucket = bucket or settings.MINIO_BUCKET
        self.secure = secure if secure is not None else settings.MINIO_SECURE

        self.client = Minio(
            self.endpoint,
            access_key=self.access_key,
            secret_key=self.secret_key,
            secure=self.secure,
        )

    def ensure_bucket(self) -> None:
        """确保 bucket 存在"""
        try:
            if not self.client.bucket_exists(self.bucket):
                self.client.make_bucket(self.bucket)
        except S3Error as e:
            raise RuntimeError(f"Failed to ensure bucket '{self.bucket}': {e}") from e

    def upload_file(
        self,
        file_bytes: bytes,
        object_name: str | None = None,
        content_type: str = "application/octet-stream",
    ) -> str:
        """上传文件到 MinIO，返回文件 URL"""
        self.ensure_bucket()

        if not object_name:
            ext = self._guess_extension(content_type)
            object_name = f"{uuid.uuid4().hex}{ext}"

        data = io.BytesIO(file_bytes)
        data_length = len(file_bytes)

        try:
            self.client.put_object(
                self.bucket,
                object_name,
                data,
                data_length,
                content_type=content_type,
            )
        except S3Error as e:
            raise RuntimeError(f"Failed to upload file '{object_name}': {e}") from e

        return self._get_file_url(object_name)

    def download_file(self, object_name: str) -> bytes:
        """从 MinIO 下载文件"""
        try:
            response = self.client.get_object(self.bucket, object_name)
            data = response.read()
            response.close()
            response.release_conn()
            return data
        except S3Error as e:
            raise RuntimeError(f"Failed to download file '{object_name}': {e}") from e

    def delete_file(self, object_name: str) -> None:
        """从 MinIO 删除文件"""
        try:
            self.client.remove_object(self.bucket, object_name)
        except S3Error as e:
            raise RuntimeError(f"Failed to delete file '{object_name}': {e}") from e

    def get_presigned_url(self, object_name: str, expires: timedelta = timedelta(hours=1)) -> str:
        """获取文件的预签名 URL"""
        try:
            url = self.client.presigned_get_object(
                self.bucket, object_name, expires=expires
            )
            return url
        except S3Error as e:
            raise RuntimeError(
                f"Failed to get presigned URL for '{object_name}': {e}"
            ) from e

    def _get_file_url(self, object_name: str) -> str:
        """构建文件的访问 URL"""
        protocol = "https" if self.secure else "http"
        return f"{protocol}://{self.endpoint}/{self.bucket}/{object_name}"

    @staticmethod
    def _guess_extension(content_type: str) -> str:
        """根据 content_type 推断文件扩展名"""
        ext_map = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/gif": ".gif",
            "image/webp": ".webp",
            "video/mp4": ".mp4",
            "video/webm": ".webm",
            "audio/mpeg": ".mp3",
            "application/json": ".json",
            "text/plain": ".txt",
        }
        return ext_map.get(content_type, ".bin")


def get_storage() -> MinIOStorage:
    """获取 MinIOStorage 实例"""
    return MinIOStorage()
