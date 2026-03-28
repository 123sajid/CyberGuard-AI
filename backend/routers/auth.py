from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from database import get_db
import models
import auth as auth_utils

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    company_name: str
    full_name: str
    email: str
    password: str

class RoleUpdateRequest(BaseModel):
    role: str


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    tenant_id: int

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    # Check email uniqueness
    if db.query(models.User).filter(models.User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create tenant
    tenant = db.query(models.Tenant).filter(models.Tenant.name == payload.company_name).first()
    if not tenant:
        tenant = models.Tenant(name=payload.company_name)
        db.add(tenant)
        db.flush()

    # Create admin user
    user = models.User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=auth_utils.hash_password(payload.password),
        role="admin",
        tenant_id=tenant.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = auth_utils.create_access_token({"sub": user.email, "tenant_id": tenant.id})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/login", response_model=TokenResponse)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form.username).first()
    if not user or not auth_utils.verify_password(form.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    token = auth_utils.create_access_token({"sub": user.email, "tenant_id": user.tenant_id})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me", response_model=UserOut)
def get_me(current_user: models.User = Depends(auth_utils.get_current_user)):
    return current_user

@router.get("/users")
def get_tenant_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Retrieve all users under the exact same tenant."""
    users = db.query(models.User).filter(models.User.tenant_id == current_user.tenant_id).all()
    return [{"id": u.id, "email": u.email, "full_name": u.full_name, "role": u.role, "is_active": u.is_active} for u in users]

@router.patch("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    payload: RoleUpdateRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Promote or demote an analyst's role ensuring sender is admin."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only Global Admins can modify roles.")
        
    target_user = db.query(models.User).filter(
        models.User.id == user_id, 
        models.User.tenant_id == current_user.tenant_id
    ).first()
    
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    target_user.role = payload.role
    db.commit()
    return {"status": "success", "new_role": target_user.role}
