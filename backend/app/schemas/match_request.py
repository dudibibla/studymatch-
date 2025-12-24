from pydantic import BaseModel

class MatchRequestCreate(BaseModel):
    requester_user_id: int
    target_user_id: int

class MatchRequestOut(BaseModel):
    id: int
    requester_user_id: int
    target_user_id: int
    status: str

    class Config:
        from_attributes = True
