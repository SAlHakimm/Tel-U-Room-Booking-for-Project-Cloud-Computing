"""Skema request/response (Pydantic v2)."""
from datetime import date as DateType
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

Role = Literal["student", "lecturer", "admin"]
RoomStatus = Literal["available", "maintenance"]
BookingStatus = Literal["pending", "approved", "rejected", "cancelled"]

HHMM = Field(..., pattern=r"^([01]\d|2[0-3]):[0-5]\d$", examples=["08:00"])


class UserIn(BaseModel):
    name: str = Field(..., min_length=3)
    email: str
    role: Role = "student"
    faculty: str
    password: str = Field(..., min_length=6)


class UserUpdate(BaseModel):
    name: str = Field(..., min_length=3)
    email: str
    role: Role = "student"
    faculty: str
    password: Optional[str] = Field(default=None, min_length=6)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: Role
    faculty: str


class LoginIn(BaseModel):
    email: str
    password: str


class LoginOut(BaseModel):
    token: str
    user: UserOut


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
    date: DateType = Field(..., examples=["2026-12-15"])
    start_time: str = HHMM
    end_time: str = HHMM
    purpose: str = Field(..., min_length=3)


class BookingOut(BookingIn):
    id: int
    status: BookingStatus
    user_name: Optional[str] = None
    user_role: Optional[Role] = None
    user_faculty: Optional[str] = None
    room_code: Optional[str] = None
    rejection_reason: Optional[str] = None


class StatusIn(BaseModel):
    status: Literal["approved", "rejected"]
    rejection_reason: Optional[str] = None
