import logging
from typing import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.subscription import CreditLog
from app.utils.pagination import PaginationParams, paginate

logger = logging.getLogger(__name__)


class UserService:
    """用户服务"""

    def get_user_by_id(self, db: Session, user_id: str) -> User | None:
        """根据 ID 获取用户"""
        return db.query(User).filter(User.id == user_id).first()

    def get_user_by_email(self, db: Session, email: str) -> User | None:
        """根据邮箱获取用户"""
        return db.query(User).filter(User.email == email).first()

    def update_user(self, db: Session, user: User, update_data: dict) -> User:
        """更新用户信息"""
        for key, value in update_data.items():
            if value is not None and hasattr(user, key):
                setattr(user, key, value)

        db.commit()
        db.refresh(user)
        return user

    def get_credits_balance(self, db: Session, user_id: str) -> int:
        """获取用户积分余额"""
        user = self.get_user_by_id(db, user_id)
        if not user:
            raise ValueError("用户不存在")
        return user.credits_balance

    def consume_credits(
        self,
        db: Session,
        user_id: str,
        amount: int,
        ref_type: str,
        ref_id: str,
        description: str = "",
    ) -> CreditLog:
        """消费积分"""
        if amount <= 0:
            raise ValueError("消费积分必须大于 0")

        user = self.get_user_by_id(db, user_id)
        if not user:
            raise ValueError("用户不存在")

        if user.credits_balance < amount:
            raise ValueError(f"积分不足，当前余额: {user.credits_balance}，需要: {amount}")

        user.credits_balance -= amount
        credit_log = CreditLog(
            user_id=user_id,
            amount=-amount,
            balance_after=user.credits_balance,
            type="consume",
            ref_type=ref_type,
            ref_id=ref_id,
            description=description or f"消费 {amount} 积分",
        )
        db.add(credit_log)
        db.commit()
        db.refresh(credit_log)

        logger.info(f"User {user_id} consumed {amount} credits, balance: {user.credits_balance}")
        return credit_log

    def recharge_credits(
        self,
        db: Session,
        user_id: str,
        amount: int,
        ref_type: str = "manual_recharge",
        ref_id: str = "",
        description: str = "",
    ) -> CreditLog:
        """充值积分"""
        if amount <= 0:
            raise ValueError("充值积分必须大于 0")

        user = self.get_user_by_id(db, user_id)
        if not user:
            raise ValueError("用户不存在")

        user.credits_balance += amount
        credit_log = CreditLog(
            user_id=user_id,
            amount=amount,
            balance_after=user.credits_balance,
            type="recharge",
            ref_type=ref_type,
            ref_id=ref_id,
            description=description or f"充值 {amount} 积分",
        )
        db.add(credit_log)
        db.commit()
        db.refresh(credit_log)

        logger.info(f"User {user_id} recharged {amount} credits, balance: {user.credits_balance}")
        return credit_log

    def refund_credits(
        self,
        db: Session,
        user_id: str,
        amount: int,
        ref_type: str,
        ref_id: str,
        description: str = "",
    ) -> CreditLog:
        """退还积分"""
        if amount <= 0:
            raise ValueError("退还积分必须大于 0")

        user = self.get_user_by_id(db, user_id)
        if not user:
            raise ValueError("用户不存在")

        user.credits_balance += amount
        credit_log = CreditLog(
            user_id=user_id,
            amount=amount,
            balance_after=user.credits_balance,
            type="refund",
            ref_type=ref_type,
            ref_id=ref_id,
            description=description or f"退还 {amount} 积分",
        )
        db.add(credit_log)
        db.commit()
        db.refresh(credit_log)

        logger.info(f"User {user_id} refunded {amount} credits, balance: {user.credits_balance}")
        return credit_log

    def get_credit_logs(
        self,
        db: Session,
        user_id: str,
        params: PaginationParams,
    ) -> tuple[Sequence[CreditLog], int]:
        """获取积分消费记录"""
        query = (
            select(CreditLog)
            .filter(CreditLog.user_id == user_id)
            .order_by(CreditLog.created_at.desc())
        )
        return paginate(query, params, db)


def get_user_service() -> UserService:
    return UserService()
