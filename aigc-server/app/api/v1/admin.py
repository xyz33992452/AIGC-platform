import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.core.database import get_db
from app.models.user import User
from app.models.subscription import CreditLog
from app.api.v1.auth import get_current_user
from app.services.user_service import get_user_service
from app.utils.pagination import PaginationParams, paginate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["管理员"])


def check_admin(current_user: User):
    """检查是否是管理员"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="需要管理员权限"
        )
    return current_user


@router.get("/users", response_model=dict)
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取所有用户列表（管理员）"""
    check_admin(current_user)

    query = select(User).order_by(User.created_at.desc())

    if search:
        query = query.filter(
            User.email.contains(search) | User.nickname.contains(search)
        )

    params = PaginationParams(page=page, page_size=page_size)
    users, total = paginate(query, params, db)

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": user.id,
                    "email": user.email,
                    "nickname": user.nickname,
                    "role": user.role,
                    "credits_balance": user.credits_balance,
                    "status": user.status,
                    "created_at": user.created_at.isoformat(),
                }
                for user in users
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.post("/users/{user_id}/credits", response_model=dict)
def adjust_user_credits(
    user_id: str,
    amount: int = Query(..., description="积分数量，正数增加，负数减少"),
    description: str = Query("", description="操作说明"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """调整用户积分（管理员）"""
    check_admin(current_user)

    user_service = get_user_service()

    # 检查用户是否存在
    target_user = user_service.get_user_by_id(db, user_id)
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="用户不存在")

    try:
        if amount > 0:
            # 增加积分
            log = user_service.recharge_credits(
                db=db,
                user_id=user_id,
                amount=amount,
                ref_type="admin_adjust",
                ref_id=current_user.id,
                description=description or f"管理员充值 {amount} 积分",
            )
        elif amount < 0:
            # 减少积分
            abs_amount = abs(amount)
            if target_user.credits_balance < abs_amount:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"用户积分不足，当前余额: {target_user.credits_balance}"
                )
            log = user_service.consume_credits(
                db=db,
                user_id=user_id,
                amount=abs_amount,
                ref_type="admin_adjust",
                ref_id=current_user.id,
                description=description or f"管理员扣除 {abs_amount} 积分",
            )
        else:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="积分数量不能为0")

        return {
            "code": 200,
            "message": "积分调整成功",
            "data": {
                "user_id": user_id,
                "nickname": target_user.nickname,
                "credits_balance": target_user.credits_balance,
                "log_id": log.id,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/credits/logs", response_model=dict)
def list_all_credit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user_id: str | None = Query(None),
    log_type: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取所有积分变更记录（管理员）"""
    check_admin(current_user)

    query = select(CreditLog).order_by(CreditLog.created_at.desc())

    if user_id:
        query = query.filter(CreditLog.user_id == user_id)

    if log_type:
        query = query.filter(CreditLog.type == log_type)

    params = PaginationParams(page=page, page_size=page_size)
    logs, total = paginate(query, params, db)

    # 获取用户信息
    result_items = []
    for log in logs:
        user = db.query(User).filter(User.id == log.user_id).first()
        result_items.append({
            "id": log.id,
            "user_id": log.user_id,
            "user_email": user.email if user else "",
            "user_nickname": user.nickname if user else "",
            "amount": log.amount,
            "balance_after": log.balance_after,
            "type": log.type,
            "ref_type": log.ref_type,
            "ref_id": log.ref_id,
            "description": log.description,
            "created_at": log.created_at.isoformat(),
        })

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": result_items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }