from app.db import Base, engine
import app.models

def init_db():
    Base.metadata.create_all(bind=engine)
