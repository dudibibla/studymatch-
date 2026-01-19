from pydantic import BaseModel, Field
from typing import Optional


class StudentProfileCreate(BaseModel):
    user_id: int
    institution: str
    degree_type: str
    department: str
    year_of_study: str
    gender: Optional[str] = None


class StudentProfileOut(StudentProfileCreate):
    id: int
    cognitive_style: Optional[float] = None
    communication_style: Optional[float] = None
    social_style: Optional[float] = None
    motivation_style: Optional[float] = None


    class Config:
        from_attributes = True
