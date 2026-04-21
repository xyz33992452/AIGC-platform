import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.video_process import VideoTaskCreate
from app.services.video_process_service import get_video_process_service
from app.services.user_service import get_user_service
from app.utils.pagination import PaginationParams
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/video-process", tags=["视频处理"])


@router.post("/de-ai", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_de_ai_task(
    data: VideoTaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建去AI味任务"""
    video_service = get_video_process_service()
    user_service = get_user_service()

    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=5,
            ref_type="video_de_ai",
            ref_id="",
            description="视频去AI味处理",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    try:
        task = video_service.create_task(
            db=db,
            user_id=current_user.id,
            task_type="de_ai",
            input_url=data.input_url,
            params=data.params,
        )
        return {
            "code": 200,
            "message": "任务创建成功",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }
    except Exception as e:
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=5,
                ref_type="video_de_ai_refund",
                ref_id="",
                description="去AI味任务创建失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建任务失败: {str(e)}",
        )


@router.post("/matting", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_matting_task(
    data: VideoTaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建抠像任务"""
    video_service = get_video_process_service()
    user_service = get_user_service()

    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=8,
            ref_type="video_matting",
            ref_id="",
            description="视频抠像处理",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    try:
        task = video_service.create_task(
            db=db,
            user_id=current_user.id,
            task_type="matting",
            input_url=data.input_url,
            params=data.params,
        )
        return {
            "code": 200,
            "message": "任务创建成功",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }
    except Exception as e:
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=8,
                ref_type="video_matting_refund",
                ref_id="",
                description="抠像任务创建失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建任务失败: {str(e)}",
        )


@router.post("/merge", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_merge_task(
    data: VideoTaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建合并任务"""
    video_service = get_video_process_service()
    user_service = get_user_service()

    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=5,
            ref_type="video_merge",
            ref_id="",
            description="视频合并处理",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    try:
        task = video_service.create_task(
            db=db,
            user_id=current_user.id,
            task_type="merge",
            input_url=data.input_url,
            params=data.params,
        )
        return {
            "code": 200,
            "message": "任务创建成功",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }
    except Exception as e:
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=5,
                ref_type="video_merge_refund",
                ref_id="",
                description="合并任务创建失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建任务失败: {str(e)}",
        )


@router.post("/blur", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_blur_task(
    data: VideoTaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建模糊任务"""
    video_service = get_video_process_service()
    user_service = get_user_service()

    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=3,
            ref_type="video_blur",
            ref_id="",
            description="视频模糊处理",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    try:
        task = video_service.create_task(
            db=db,
            user_id=current_user.id,
            task_type="blur",
            input_url=data.input_url,
            params=data.params,
        )
        return {
            "code": 200,
            "message": "任务创建成功",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }
    except Exception as e:
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=3,
                ref_type="video_blur_refund",
                ref_id="",
                description="模糊任务创建失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建任务失败: {str(e)}",
        )


@router.post("/noise", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_noise_task(
    data: VideoTaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建白噪音任务"""
    video_service = get_video_process_service()
    user_service = get_user_service()

    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=3,
            ref_type="video_noise",
            ref_id="",
            description="白噪音添加处理",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    try:
        task = video_service.create_task(
            db=db,
            user_id=current_user.id,
            task_type="noise",
            input_url=data.input_url,
            params=data.params,
        )
        return {
            "code": 200,
            "message": "任务创建成功",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }
    except Exception as e:
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=3,
                ref_type="video_noise_refund",
                ref_id="",
                description="白噪音任务创建失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建任务失败: {str(e)}",
        )


@router.post("/convert", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_convert_task(
    data: VideoTaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建格式转换任务"""
    video_service = get_video_process_service()
    user_service = get_user_service()

    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=2,
            ref_type="video_convert",
            ref_id="",
            description="视频格式转换",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    try:
        task = video_service.create_task(
            db=db,
            user_id=current_user.id,
            task_type="convert",
            input_url=data.input_url,
            params=data.params,
        )
        return {
            "code": 200,
            "message": "任务创建成功",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }
    except Exception as e:
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=2,
                ref_type="video_convert_refund",
                ref_id="",
                description="格式转换任务创建失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建任务失败: {str(e)}",
        )


@router.post("/concat", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_concat_task(
    data: VideoTaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建拼接任务"""
    video_service = get_video_process_service()
    user_service = get_user_service()

    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=5,
            ref_type="video_concat",
            ref_id="",
            description="视频拼接处理",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    try:
        task = video_service.create_task(
            db=db,
            user_id=current_user.id,
            task_type="concat",
            input_url=data.input_url,
            params=data.params,
        )
        return {
            "code": 200,
            "message": "任务创建成功",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }
    except Exception as e:
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=5,
                ref_type="video_concat_refund",
                ref_id="",
                description="拼接任务创建失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建任务失败: {str(e)}",
        )


@router.get("/tasks/{task_id}", response_model=dict)
def get_video_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """查询任务状态"""
    video_service = get_video_process_service()
    task = video_service.get_user_task(db=db, task_id=task_id, user_id=current_user.id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务不存在")

    return {
        "code": 200,
        "message": "success",
        "data": {
            "id": task.id,
            "task_type": task.task_type,
            "status": task.status,
            "input_url": task.input_url,
            "output_url": task.output_url,
            "params": task.params,
            "error_message": task.error_message,
            "credits_cost": task.credits_cost,
            "created_at": task.created_at.isoformat(),
            "completed_at": task.completed_at.isoformat() if task.completed_at else None,
        },
    }


@router.get("/tasks", response_model=dict)
def list_video_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    task_type: str | None = Query(None),
    task_status: str | None = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """任务列表"""
    video_service = get_video_process_service()
    params = PaginationParams(page=page, page_size=page_size)

    tasks, total = video_service.list_tasks(
        db=db,
        user_id=current_user.id,
        task_type=task_type,
        status=task_status,
        params=params,
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": t.id,
                    "task_type": t.task_type,
                    "status": t.status,
                    "input_url": t.input_url,
                    "output_url": t.output_url,
                    "error_message": t.error_message,
                    "credits_cost": t.credits_cost,
                    "created_at": t.created_at.isoformat(),
                    "completed_at": t.completed_at.isoformat() if t.completed_at else None,
                }
                for t in tasks
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }
