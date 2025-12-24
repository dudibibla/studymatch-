from pydantic import BaseModel, Field

class StudentProfileCreate(BaseModel):
    user_id: int

    institution: str
    degree_type: str
    department: str
    year_of_study: str

    cognitive_style: int = Field(..., ge=1, le=4)
    communication_style: int = Field(..., ge=1, le=4)
    social_style: int = Field(..., ge=1, le=4)
    motivation_style: int = Field(..., ge=1, le=4)

class StudentProfileOut(StudentProfileCreate):
    id: int

    class Config:
        from_attributes = True
