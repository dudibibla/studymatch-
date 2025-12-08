from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.db import get_db
from app.models.user import User

app = FastAPI(title="StudyMatch API")


@app.get("/")
def read_root():
    return {"message": "StudyMatch backend is up"}


@app.get("/tables")
def list_tables(db: Session = Depends(get_db)):
    # מחזיר רשימת שמות טבלאות בסכימה public
    result = db.execute(
        text("""
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        ORDER BY table_name
        """)
    )
    return {"tables": [row[0] for row in result]}


@app.get("/users")
def list_users(db: Session = Depends(get_db)):
    users = db.query(User).all()
    return [
        {"id": u.id, "email": u.email, "full_name": u.full_name}
        for u in users
    ]
