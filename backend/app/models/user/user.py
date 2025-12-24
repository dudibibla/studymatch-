from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from app.db import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)

    profile = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")

    # Match requests
    sent_match_requests = relationship(
        "MatchRequest",
        foreign_keys="MatchRequest.requester_user_id",
        back_populates="requester",
        cascade="all, delete-orphan",
    )
    received_match_requests = relationship(
        "MatchRequest",
        foreign_keys="MatchRequest.target_user_id",
        back_populates="target",
        cascade="all, delete-orphan",
    )
