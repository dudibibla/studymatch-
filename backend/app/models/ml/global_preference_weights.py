from sqlalchemy import Column, Integer, Float, DateTime, String, func, CheckConstraint
from app.db import Base

class GlobalPreferenceWeights(Base):
    __tablename__ = "global_preference_weights"

    id = Column(Integer, primary_key=True, default=1)

    w_traits = Column(Float, nullable=False, default=1.0)
    w_department = Column(Float, nullable=False, default=1.0)
    w_year = Column(Float, nullable=False, default=1.0)
    w_institution = Column(Float, nullable=False, default=1.0)

    model_version = Column(String(32), nullable=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        CheckConstraint("id = 1", name="chk_global_weights_single_row"),
    )
