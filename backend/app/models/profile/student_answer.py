from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, func, UniqueConstraint
from app.db import Base


class StudentAnswer(Base):
    __tablename__ = "student_answers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    question_code = Column(String(16), nullable=False)  # COG_1, COMM_2, ...
    value = Column(Integer, nullable=False)             # 1..4

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("user_id", "question_code", name="uq_user_question"),
    )
