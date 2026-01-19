from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, func, UniqueConstraint, CheckConstraint
from app.db import Base

class SessionFeedback(Base):
    __tablename__ = "session_feedback"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(Integer, ForeignKey("match_sessions.id", ondelete="CASCADE"), nullable=False)
    from_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    to_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    rating = Column(Integer, nullable=False)
    tags = Column(String(256), nullable=True)
    comment = Column(String(512), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("session_id", "from_user_id", name="uq_feedback_once"),
        CheckConstraint("rating BETWEEN 1 AND 5", name="chk_feedback_rating"),
    )
