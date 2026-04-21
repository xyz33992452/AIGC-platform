import logging
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.user import User
from app.models.subscription import CreditLog
from app.utils.security import get_password_hash, verify_password, create_access_token
from app.config import settings

logger = logging.getLogger(__name__)


class AuthService:
    """认证服务"""

    def register(
        self,
        db: Session,
        email: str,
        password: str,
        nickname: str = "",
    ) -> User:
        """注册新用户"""
        # 检查邮箱是否已注册
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user:
            raise ValueError("该邮箱已被注册")

        try:
            password_hash = get_password_hash(password)
        except Exception as e:
            raise ValueError(f"密码处理失败: {str(e)}")

        # 创建用户
        user = User(
            email=email,
            password_hash=password_hash,
            nickname=nickname or email.split("@")[0],
            credits_balance=settings.NEW_USER_CREDITS,
            status="active",
        )
        db.add(user)
        db.flush()

        # 记录赠送积分日志
        credit_log = CreditLog(
            user_id=user.id,
            amount=settings.NEW_USER_CREDITS,
            balance_after=user.credits_balance,
            type="recharge",
            ref_type="register_bonus",
            ref_id=user.id,
            description=f"新用户注册赠送 {settings.NEW_USER_CREDITS} 积分",
        )
        db.add(credit_log)
        db.commit()
        db.refresh(user)

        logger.info(f"User registered: {user.id}, email={email}")
        return user

    def login(self, db: Session, email: str, password: str) -> dict:
        """用户登录，返回 token 信息"""
        user = db.query(User).filter(User.email == email).first()
        if not user:
            raise ValueError("邮箱或密码错误")

        if not user.password_hash:
            raise ValueError("该账号未设置密码")

        if not verify_password(password, user.password_hash):
            raise ValueError("邮箱或密码错误")

        if user.status != "active":
            raise ValueError(f"账号状态异常: {user.status}")

        # 生成 JWT
        token_data = {
            "sub": user.id,
            "email": user.email,
            "role": user.role,
        }
        access_token = create_access_token(token_data)

        logger.info(f"User logged in: {user.id}")
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": user,
        }

    def refresh_token(self, db: Session, user_id: str) -> dict:
        """刷新 token"""
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise ValueError("用户不存在")

        if user.status != "active":
            raise ValueError(f"账号状态异常: {user.status}")

        token_data = {
            "sub": user.id,
            "email": user.email,
            "role": user.role,
        }
        access_token = create_access_token(token_data)

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        }


def get_auth_service() -> AuthService:
    return AuthService()
