import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.user import UserUpdate
from app.schemas.subscription import CreditLogResponse
from app.services.user_service import get_user_service
from app.utils.pagination import PaginationParams
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/users", tags=["用户"])


@router.get("/me", response_model=dict)
def get_user_info(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取当前用户信息"""
    return {
        "code": 200,
        "message": "success",
        "data": {
            "id": current_user.id,
            "phone": current_user.phone,
            "email": current_user.email,
            "nickname": current_user.nickname,
            "avatar_url": current_user.avatar_url,
            "bio": current_user.bio,
            "role": current_user.role,
            "membership_tier": current_user.membership_tier,
            "membership_expires_at": (
                current_user.membership_expires_at.isoformat()
                if current_user.membership_expires_at
                else None
            ),
            "credits_balance": current_user.credits_balance,
            "status": current_user.status,
            "created_at": current_user.created_at.isoformat(),
        },
    }


@router.put("/me", response_model=dict)
def update_user_info(
    update_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """更新用户资料"""
    user_service = get_user_service()
    update_dict = update_data.model_dump(exclude_unset=True)
    if not update_dict:
        return {
            "code": 200,
            "message": "没有需要更新的字段",
            "data": None,
        }

    try:
        updated_user = user_service.update_user(
            db=db, user=current_user, update_data=update_dict
        )
        return {
            "code": 200,
            "message": "更新成功",
            "data": {
                "id": updated_user.id,
                "nickname": updated_user.nickname,
                "avatar_url": updated_user.avatar_url,
                "bio": updated_user.bio,
                "phone": updated_user.phone,
            },
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"更新用户信息失败: {str(e)}",
        )


@router.get("/me/credits", response_model=dict)
def get_credits_balance(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """查询积分余额"""
    user_service = get_user_service()
    try:
        balance = user_service.get_credits_balance(db=db, user_id=current_user.id)
        return {
            "code": 200,
            "message": "success",
            "data": {
                "balance": balance,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/me/credits/logs", response_model=dict)
def get_credit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """积分消费记录（分页）"""
    user_service = get_user_service()
    params = PaginationParams(page=page, page_size=page_size)

    logs, total = user_service.get_credit_logs(
        db=db, user_id=current_user.id, params=params
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": log.id,
                    "amount": log.amount,
                    "balance_after": log.balance_after,
                    "type": log.type,
                    "ref_type": log.ref_type,
                    "ref_id": log.ref_id,
                    "description": log.description,
                    "created_at": log.created_at.isoformat(),
                }
                for log in logs
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }
