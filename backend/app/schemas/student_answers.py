from typing import Dict
from pydantic import BaseModel, Field


class StudentAnswersSubmit(BaseModel):
    answers: Dict[str, int] = Field(..., description="Map question_code -> value (1..4)")
