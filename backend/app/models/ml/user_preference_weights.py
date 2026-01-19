from sqlalchemy import Column, Integer, Float, DateTime, ForeignKey, func, text
from app.db import Base


class UserPreferenceWeights(Base):
    __tablename__ = "user_preference_weights"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)

    # חשוב: default וגם server_default כדי שלא ייכנס None ויעקוף default של DB
    w_traits = Column(Float, nullable=False, default=1.0, server_default=text("1.0"))
    w_department = Column(Float, nullable=False, default=1.0, server_default=text("1.0"))
    w_year = Column(Float, nullable=False, default=1.0, server_default=text("1.0"))
    w_institution = Column(Float, nullable=False, default=1.0, server_default=text("1.0"))

    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
