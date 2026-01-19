from app.db import Base, engine
import app.models  # חשוב: טוען את כל המודלים

def init_db(drop_first: bool = False):
    if drop_first:
        Base.metadata.drop_all(bind=engine)

    Base.metadata.create_all(bind=engine)
