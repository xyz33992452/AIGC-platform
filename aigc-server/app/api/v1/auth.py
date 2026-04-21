import logging

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse
from app.schemas.user import UserResponse
from app.services.auth_service import get_auth_service
from app.utils.security import verify_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["认证"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """从 JWT token 中获取当前用户"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="无效的认证凭据",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = verify_token(token)
    if payload is None:
        raise credentials_exception

    user_id: str | None = payload.get("sub")
    if user_id is None:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception

    if user.status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"账号状态异常: {user.status}",
        )

    return user


@router.post("/register", response_model=dict)
def register(request: RegisterRequest, db: Session = Depends(get_db)):
    """用户注册"""
    auth_service = get_auth_service()
    try:
        user = auth_service.register(
            db=db,
            email=request.email,
            password=request.password,
            nickname=request.nickname,
        )
        # 注册成功后自动登录，返回 token
        result = auth_service.login(db=db, email=request.email, password=request.password)
        return {
            "code": 200,
            "message": "注册成功",
            "data": {
                "id": user.id,
                "email": user.email,
                "nickname": user.nickname,
                "access_token": result["access_token"],
                "token_type": result["token_type"],
                "expires_in": result["expires_in"],
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/login", response_model=dict)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """用户登录"""
    auth_service = get_auth_service()
    try:
        result = auth_service.login(db=db, email=request.email, password=request.password)
        user = result["user"]
        return {
            "code": 200,
            "message": "登录成功",
            "data": {
                "access_token": result["access_token"],
                "token_type": result["token_type"],
                "expires_in": result["expires_in"],
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "nickname": user.nickname,
                    "role": user.role,
                    "credits_balance": user.credits_balance,
                },
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.post("/refresh", response_model=dict)
def refresh_token(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """刷新 Token"""
    auth_service = get_auth_service()
    try:
        result = auth_service.refresh_token(db=db, user_id=current_user.id)
        return {
            "code": 200,
            "message": "Token 刷新成功",
            "data": {
                "access_token": result["access_token"],
                "token_type": result["token_type"],
                "expires_in": result["expires_in"],
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.get("/me", response_model=dict)
def get_me(current_user: User = Depends(get_current_user)):
    """获取当前用户信息"""
    return {
        "code": 200,
        "message": "success",
        "data": {
            "id": current_user.id,
            "email": current_user.email,
            "nickname": current_user.nickname,
            "avatar_url": current_user.avatar_url,
            "role": current_user.role,
            "credits_balance": current_user.credits_balance,
            "membership_tier": current_user.membership_tier,
        },
    }
