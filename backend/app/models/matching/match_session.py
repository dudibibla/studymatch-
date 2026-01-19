from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, func, UniqueConstraint, CheckConstraint, Boolean, text
from sqlalchemy.orm import relationship
from app.db import Base


class MatchSession(Base):
    __tablename__ = "match_sessions"

    id = Column(Integer, primary_key=True, index=True)

    match_request_id = Column(
        Integer,
        ForeignKey("match_requests.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )

    status = Column(String(16), nullable=False, default="open")  # open/confirmed/closed

    proposed_time = Column(DateTime(timezone=True), nullable=True)
    proposed_place = Column(String(256), nullable=True)

    requester_confirmed = Column(Boolean, nullable=False, server_default=text("false"))
    target_confirmed = Column(Boolean, nullable=False, server_default=text("false"))
    confirmed_at = Column(DateTime(timezone=True), nullable=True)

    closed_at = Column(DateTime(timezone=True), nullable=True)
    close_reason = Column(String(64), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    match_request = relationship("MatchRequest", back_populates="session")

    __table_args__ = (
        UniqueConstraint("match_request_id", name="uq_match_session_request"),
        CheckConstraint("status IN ('open','confirmed','closed')", name="chk_match_session_status"),
    )
