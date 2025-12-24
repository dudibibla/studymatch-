from sqlalchemy import Column, Integer, String, SmallInteger, ForeignKey, CheckConstraint
from sqlalchemy.orm import relationship

from app.db import Base


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    institution = Column(String(128), nullable=False)
    degree_type = Column(String(64), nullable=False)
    department = Column(String(128), nullable=False)
    year_of_study = Column(String(16), nullable=False)

    cognitive_style = Column(SmallInteger, nullable=False)
    communication_style = Column(SmallInteger, nullable=False)
    social_style = Column(SmallInteger, nullable=False)
    motivation_style = Column(SmallInteger, nullable=False)

    user = relationship("User", back_populates="profile")

    __table_args__ = (
        CheckConstraint("cognitive_style BETWEEN 1 AND 4", name="chk_cognitive_style"),
        CheckConstraint("communication_style BETWEEN 1 AND 4", name="chk_communication_style"),
        CheckConstraint("social_style BETWEEN 1 AND 4", name="chk_social_style"),
        CheckConstraint("motivation_style BETWEEN 1 AND 4", name="chk_motivation_style"),
    )
