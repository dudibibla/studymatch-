from app.db import Base, engine
from app.models.user import User  # חשוב שהמודל ייטען


def create_tables():
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    create_tables()
