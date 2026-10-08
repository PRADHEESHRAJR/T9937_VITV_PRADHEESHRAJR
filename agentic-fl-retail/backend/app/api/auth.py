"""
Authentication module: JWT-based login, user management, role definitions.
No database — users are stored in memory (suitable for market demo).
"""
from datetime import datetime, timedelta
from typing import Optional, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel

# ─── Config ───────────────────────────────────────────────────────────────────

SECRET_KEY = "agentic-fl-retail-secret-2024-do-not-share"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 8

# ─── Roles ────────────────────────────────────────────────────────────────────

ROLE_PERMISSIONS: Dict[str, List[str]] = {
    "admin": [
        "dashboard", "federated", "stores", "agent", "predict", "explorer",
        "fl:run", "fl:results", "predict:post", "dataset:all", "agent:run"
    ],
    "supervisor": [
        "dashboard", "federated", "stores", "predict", "explorer",
        "fl:run", "fl:results", "predict:post", "dataset:all"
    ],
    "analyst": [
        "dashboard", "stores", "predict", "explorer",
        "predict:post", "dataset:all"
    ],
    "viewer": [
        "dashboard", "explorer",
        "dataset:all"
    ],
}

# ─── In-Memory User Store ─────────────────────────────────────────────────────

pwd_context = CryptContext(schemes=["sha256_crypt"], deprecated="auto")

USERS_DB: Dict[str, dict] = {
    "admin": {
        "username": "admin",
        "full_name": "System Administrator",
        "email": "admin@agentic-fl.com",
        "role": "admin",
        "hashed_password": pwd_context.hash("admin123"),
        "avatar": "AD",
        "badge_color": "#f43f5e",
    },
    "supervisor": {
        "username": "supervisor",
        "full_name": "Regional Supervisor",
        "email": "supervisor@agentic-fl.com",
        "role": "supervisor",
        "hashed_password": pwd_context.hash("super123"),
        "avatar": "SV",
        "badge_color": "#f59e0b",
    },
    "analyst": {
        "username": "analyst",
        "full_name": "Data Analyst",
        "email": "analyst@agentic-fl.com",
        "role": "analyst",
        "hashed_password": pwd_context.hash("analyst123"),
        "avatar": "AN",
        "badge_color": "#0ea5e9",
    },
    "viewer": {
        "username": "viewer",
        "full_name": "Read-Only Viewer",
        "email": "viewer@agentic-fl.com",
        "role": "viewer",
        "hashed_password": pwd_context.hash("view123"),
        "avatar": "VW",
        "badge_color": "#64748b",
    },
}

# ─── Pydantic Models ──────────────────────────────────────────────────────────

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

# ─── OAuth2 Scheme ────────────────────────────────────────────────────────────

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# ─── Helpers ──────────────────────────────────────────────────────────────────

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def authenticate_user(username: str, password: str) -> Optional[dict]:
    user = USERS_DB.get(username)
    if not user:
        return None
    if not verify_password(password, user["hashed_password"]):
        return None
    return user

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def safe_user(user: dict) -> dict:
    """Return user dict without hashed_password."""
    return {k: v for k, v in user.items() if k != "hashed_password"}

async def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = USERS_DB.get(username)
    if user is None:
        raise credentials_exception
    return safe_user(user)

def require_permission(permission: str):
    """Dependency factory: raises 403 if user lacks a permission."""
    async def checker(current_user: dict = Depends(get_current_user)):
        role = current_user.get("role", "viewer")
        if permission not in ROLE_PERMISSIONS.get(role, []):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{role}' does not have permission: '{permission}'"
            )
        return current_user
    return checker

# ─── Auth Router ──────────────────────────────────────────────────────────────

auth_router = APIRouter(prefix="/auth", tags=["auth"])

@auth_router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token({"sub": user["username"], "role": user["role"]})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": safe_user(user),
    }

@auth_router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    role = current_user.get("role", "viewer")
    return {
        **current_user,
        "permissions": ROLE_PERMISSIONS.get(role, []),
    }

@auth_router.get("/users")
async def list_users(current_user: dict = Depends(require_permission("fl:run"))):
    """Admin/Supervisor only: list all user accounts."""
    return [safe_user(u) for u in USERS_DB.values()]

@auth_router.get("/roles")
async def list_roles():
    """Public: return available roles and their page permissions."""
    return {
        role: {
            "pages": [p for p in perms if not ":" in p],
            "actions": [p for p in perms if ":" in p],
        }
        for role, perms in ROLE_PERMISSIONS.items()
    }
