from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.routers import session_feedback
from app.init_db import init_db
from app.routers import users, profiles, match_requests, match_sessions


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db(drop_first=False)
    yield

app = FastAPI(title="StudyMatch API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "StudyMatch backend is up"}

app.include_router(users.router, prefix="/users", tags=["users"])
app.include_router(profiles.router, prefix="/profiles", tags=["profiles"])
app.include_router(match_requests.router, prefix="/match-requests", tags=["match_requests"])
app.include_router(match_sessions.router, prefix="/match-sessions", tags=["match_sessions"])
app.include_router(session_feedback.router, prefix="/session-feedback", tags=["session_feedback"])