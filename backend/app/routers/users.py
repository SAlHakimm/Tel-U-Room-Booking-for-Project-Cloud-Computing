import secrets
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from ..data.seed import users, next_id
from ..schemas import LoginIn, LoginOut, UserIn, UserOut, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])

sessions: dict[str, int] = {}
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    """Ambil user aktif dari header Authorization: Bearer <token>."""
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials
    ):
        raise HTTPException(status_code=401, detail="Autentikasi diperlukan")

    user_id = sessions.get(credentials.credentials)
    if user_id is None:
        raise HTTPException(status_code=401, detail="Token tidak valid atau sesi telah berakhir")

    for u in users:
        if u["id"] == user_id:
            return u

    sessions.pop(credentials.credentials, None)
    raise HTTPException(status_code=401, detail="Pengguna tidak ditemukan")


def get_optional_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict | None:
    """Ambil user aktif bila header Bearer valid, atau None jika tidak ada/tidak valid."""
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials
    ):
        return None
    user_id = sessions.get(credentials.credentials)
    if user_id is None:
        return None
    return next((u for u in users if u["id"] == user_id), None)


def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    """Pastikan pengguna yang terautentikasi memiliki peran admin."""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Akses khusus admin")
    return current_user


def public(user: dict) -> dict:
    return {k: v for k, v in user.items() if k != "password"}


def find(user_id: int) -> dict:
    for u in users:
        if u["id"] == user_id:
            return u
    raise HTTPException(status_code=404, detail=f"User {user_id} tidak ditemukan")


@router.get("", response_model=list[UserOut])
def read_all(
    role: str | None = None,
    faculty: str | None = None,
    _: dict = Depends(require_admin),
):
    rows = users
    if role:
        rows = [u for u in rows if u["role"] == role]
    if faculty:
        rows = [u for u in rows if u["faculty"].lower() == faculty.lower()]
    return [public(u) for u in rows]


@router.get("/{user_id}", response_model=UserOut)
def read_one(user_id: int, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin" and current_user["id"] != user_id:
        raise HTTPException(status_code=403, detail="Anda hanya dapat melihat akun milik sendiri")
    return public(find(user_id))


@router.post("", response_model=UserOut, status_code=201)
def create(payload: UserIn, current_user: dict | None = Depends(get_optional_current_user)):
    if any(u["email"].lower() == payload.email.lower() for u in users):
        raise HTTPException(status_code=409, detail="Email sudah terdaftar")
    if payload.role == "admin" and (current_user is None or current_user["role"] != "admin"):
        raise HTTPException(status_code=403, detail="Akun admin hanya dapat dibuat oleh admin")
    user = payload.model_dump()
    user["id"] = next_id(users)
    users.append(user)
    return public(user)


@router.put("/{user_id}", response_model=UserOut)
def update(user_id: int, payload: UserUpdate, current_user: dict = Depends(get_current_user)):
    user = find(user_id)
    if current_user["role"] != "admin" and current_user["id"] != user_id:
        raise HTTPException(status_code=403, detail="Anda hanya dapat mengubah akun milik sendiri")
    if current_user["role"] != "admin" and payload.role == "admin":
        raise HTTPException(status_code=403, detail="Non-admin tidak dapat mengubah peran menjadi admin")
    if any(u["id"] != user_id and u["email"].lower() == payload.email.lower() for u in users):
        raise HTTPException(status_code=409, detail="Email sudah terdaftar")
    user.update(payload.model_dump(exclude_none=True))
    return public(user)


@router.delete("/{user_id}", status_code=204)
def delete(user_id: int, current_user: dict = Depends(get_current_user)):
    user = find(user_id)
    if current_user["role"] != "admin" and current_user["id"] != user_id:
        raise HTTPException(status_code=403, detail="Anda hanya dapat menghapus akun milik sendiri")
    if current_user["role"] == "admin" and current_user["id"] == user_id:
        raise HTTPException(
            status_code=409,
            detail="Admin tidak dapat menghapus akun miliknya sendiri yang sedang login",
        )
    users.remove(user)
    stale_tokens = [tok for tok, uid in sessions.items() if uid == user_id]
    for tok in stale_tokens:
        sessions.pop(tok, None)


@router.post("/login", response_model=LoginOut, tags=["auth"])
def login(payload: LoginIn):
    for u in users:
        if u["email"].lower() == payload.email.lower() and u["password"] == payload.password:
            token = secrets.token_urlsafe(32)
            sessions[token] = u["id"]
            return {"token": token, "user": public(u)}
    raise HTTPException(status_code=401, detail="Email atau kata sandi salah")


@router.post("/logout", status_code=204, tags=["auth"])
def logout(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    _: dict = Depends(get_current_user),
):
    if credentials and credentials.credentials:
        sessions.pop(credentials.credentials, None)
