from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import users, profiles, match_requests

app = FastAPI(title="StudyMatch API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # בשלב פיתוח
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "StudyMatch backend is up", "file": __file__}

app.include_router(users.router, prefix="/users", tags=["users"])
app.include_router(profiles.router, prefix="/profiles", tags=["profiles"])
app.include_router(match_requests.router, prefix="/match-requests", tags=["match_requests"])
