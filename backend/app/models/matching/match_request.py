from sqlalchemy import Column, Integer, ForeignKey, String, DateTime, func, UniqueConstraint
from sqlalchemy.orm import relationship
from app.db import Base

class MatchRequest(Base):
    __tablename__ = "match_requests"

    id = Column(Integer, primary_key=True, index=True)

    requester_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    status = Column(String(16), nullable=False, default="pending")  # pending/accepted/rejected
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    requester = relationship("User", foreign_keys=[requester_user_id], back_populates="sent_match_requests")
    target = relationship("User", foreign_keys=[target_user_id], back_populates="received_match_requests")

    __table_args__ = (
        UniqueConstraint("requester_user_id", "target_user_id", name="uq_request_pair"),
    )
