from fastapi import APIRouter, HTTPException
from ..data.seed import users, next_id
from ..schemas import UserIn, UserOut, LoginIn

router = APIRouter(prefix="/users", tags=["users"])


def public(user: dict) -> dict:
    return {k: v for k, v in user.items() if k != "password"}


def find(user_id: int) -> dict:
    for u in users:
        if u["id"] == user_id:
            return u
    raise HTTPException(status_code=404, detail=f"User {user_id} tidak ditemukan")


@router.get("", response_model=list[UserOut])
def read_all(role: str | None = None, faculty: str | None = None):
    rows = users
    if role:
        rows = [u for u in rows if u["role"] == role]
    if faculty:
        rows = [u for u in rows if u["faculty"].lower() == faculty.lower()]
    return [public(u) for u in rows]


@router.get("/{user_id}", response_model=UserOut)
def read_one(user_id: int):
    return public(find(user_id))


@router.post("", response_model=UserOut, status_code=201)
def create(payload: UserIn):
    if any(u["email"].lower() == payload.email.lower() for u in users):
        raise HTTPException(status_code=409, detail="Email sudah terdaftar")
    if payload.role == "admin":
        raise HTTPException(status_code=403, detail="Akun admin hanya dapat dibuat oleh admin")
    user = payload.model_dump()
    user["id"] = next_id(users)
    users.append(user)
    return public(user)


@router.put("/{user_id}", response_model=UserOut)
def update(user_id: int, payload: UserIn):
    user = find(user_id)
    user.update(payload.model_dump())
    return public(user)


@router.delete("/{user_id}", status_code=204)
def delete(user_id: int):
    users.remove(find(user_id))


@router.post("/login", response_model=UserOut, tags=["auth"])
def login(payload: LoginIn):
    for u in users:
        if u["email"].lower() == payload.email.lower() and u["password"] == payload.password:
            return public(u)
    raise HTTPException(status_code=401, detail="Email atau kata sandi salah")
