from sqlalchemy import Column, Integer, ForeignKey, String, DateTime, func, UniqueConstraint, CheckConstraint
from sqlalchemy.orm import relationship
from app.db import Base


class MatchRequest(Base):
    __tablename__ = "match_requests"

    id = Column(Integer, primary_key=True, index=True)

    requester_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    # חדש: מידע תצוגתי שמוצג לצד שמקבל את הבקשה
    course = Column(String(128), nullable=True)
    topic = Column(String(128), nullable=True)

    status = Column(String(16), nullable=False, default="pending")  # pending/accepted/declined/canceled
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    requester = relationship("User", foreign_keys=[requester_user_id], back_populates="sent_match_requests")
    target = relationship("User", foreign_keys=[target_user_id], back_populates="received_match_requests")

    session = relationship(
        "MatchSession",
        back_populates="match_request",
        uselist=False,
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        UniqueConstraint("requester_user_id", "target_user_id", name="uq_request_pair"),
        CheckConstraint("status IN ('pending','accepted','declined','canceled')", name="chk_match_status"),
    )
