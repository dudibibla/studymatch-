from fastapi import FastAPI

app = FastAPI(title="StudyMatch API")

@app.get("/")
def read_root():
    return {"message": "StudyMatch backend is up"}
