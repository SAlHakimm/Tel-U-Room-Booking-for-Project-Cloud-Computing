"""Skema request/response (Pydantic v2)."""
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

Role = Literal["student", "lecturer", "admin"]
RoomStatus = Literal["available", "maintenance"]
BookingStatus = Literal["pending", "approved", "rejected", "cancelled"]

HHMM = Field(..., pattern=r"^([01]\d|2[0-3]):[0-5]\d$", examples=["08:00"])
DATE = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$", examples=["2026-12-15"])


class UserIn(BaseModel):
    name: str = Field(..., min_length=3)
    email: str
    role: Role = "student"
    faculty: str
    password: str = Field(..., min_length=6)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: Role
    faculty: str


class LoginIn(BaseModel):
    email: str
    password: str


class RoomIn(BaseModel):
    code: str
    building: str
    capacity: int = Field(..., gt=0)
    facilities: List[str] = []
    status: RoomStatus = "available"


class RoomOut(RoomIn):
    id: int


class BookingIn(BaseModel):
    user_id: int
    room_id: int
    date: str = DATE
    start_time: str = HHMM
    end_time: str = HHMM
    purpose: str = Field(..., min_length=3)


class BookingOut(BookingIn):
    id: int
    status: BookingStatus
    user_name: Optional[str] = None
    room_code: Optional[str] = None


class StatusIn(BaseModel):
    status: Literal["approved", "rejected"]
