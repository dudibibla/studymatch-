from sqlalchemy import Column, Integer, String, ForeignKey, CheckConstraint, Float
from sqlalchemy.orm import relationship
from app.db import Base


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    gender = Column(String(32), nullable=True)
    institution = Column(String(128), nullable=False)
    degree_type = Column(String(64), nullable=False)
    department = Column(String(128), nullable=False)
    year_of_study = Column(String(16), nullable=False)

    cognitive_style = Column(Float, nullable=True)
    communication_style = Column(Float, nullable=True)
    social_style = Column(Float, nullable=True)
    motivation_style = Column(Float, nullable=True)

    user = relationship("User", back_populates="profile")

    __table_args__ = (
        CheckConstraint("cognitive_style BETWEEN 1 AND 4 OR cognitive_style IS NULL", name="chk_cognitive_style"),
        CheckConstraint("communication_style BETWEEN 1 AND 4 OR communication_style IS NULL",
                        name="chk_communication_style"),
        CheckConstraint("social_style BETWEEN 1 AND 4 OR social_style IS NULL", name="chk_social_style"),
        CheckConstraint("motivation_style BETWEEN 1 AND 4 OR motivation_style IS NULL", name="chk_motivation_style"),
    )
