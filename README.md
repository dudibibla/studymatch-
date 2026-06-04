<div align="center">

# StudyMatch

**AI-powered study partner matching for university students**

[![Django](https://img.shields.io/badge/Django-5.1-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-ML-F7931E?logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)

</div>

---

## Overview

StudyMatch connects university students with compatible study partners using a machine-learning matching algorithm. Students fill out a short personality + learning-style questionnaire; the ML engine ranks candidates by weighted similarity across cognitive, communication, social, and motivational traits, then surfaces the best matches in a clean Tinder-style card UI.

---

## Features

- **Smart matching** — scikit-learn cosine-similarity model with per-user preference weights
- **Questionnaire onboarding** — multi-step form that builds a 4-dimension learning-style profile
- **Match flow** — send/accept/decline requests; sessions track proposed time & place with dual confirmation
- **Real-time chat** — in-app messaging between matched partners
- **Profile pages** — editable profile with institution, department, year, city
- **Feedback loop** — post-session ratings feed back into match quality
- **JWT auth** — stateless authentication with refresh tokens
- **Mobile-ready** — Capacitor config included for Android/iOS packaging

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, React Router |
| Backend | Django 5.1, Django REST Framework, SimpleJWT |
| Database | PostgreSQL 16 |
| ML | scikit-learn, pandas, joblib |
| Infrastructure | Docker, docker-compose, Gunicorn |
| Mobile | Capacitor (Android/iOS) |

---

## Architecture

```
┌─────────────────────────────────────────────┐
│                  Browser / App               │
│          React + TypeScript (Vite)           │
└───────────────────┬─────────────────────────┘
                    │ REST / JWT
┌───────────────────▼─────────────────────────┐
│            Django REST Framework             │
│  ┌──────────┐ ┌──────────┐ ┌─────────────┐  │
│  │  users   │ │ profiles │ │  matching   │  │
│  └──────────┘ └──────────┘ └──────┬──────┘  │
│  ┌──────────┐ ┌──────────┐        │         │
│  │ feedback │ │   chat   │   ML engine       │
│  └──────────┘ └──────────┘  (scikit-learn)  │
└───────────────────┬─────────────────────────┘
                    │
┌───────────────────▼─────────────────────────┐
│              PostgreSQL 16                   │
└─────────────────────────────────────────────┘
```

---

## Getting Started

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Node.js 20+ (for local frontend development)
- Python 3.12+ (for local backend development)

### Run with Docker (recommended)

```bash
git clone https://github.com/dudibibla/StudyMatch-Development.git
cd StudyMatch-Development
docker-compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000/api |
| Database | localhost:5433 |

### Local Development

**Backend**
```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed           # seed demo users
python manage.py runserver
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

---

## Project Structure

```
StudyMatch-Development/
├── backend/
│   ├── config/          # Django settings & ASGI/WSGI
│   ├── users/           # Auth, registration, JWT
│   ├── profiles/        # StudentProfile, questionnaire answers, dismissals
│   ├── matching/        # MatchRequest, MatchSession, ML weights
│   ├── feedback/        # Post-session ratings
│   ├── ml/              # scikit-learn model training & inference
│   ├── seed.py          # Demo data seeder
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/       # Landing, Login, Register, Questionnaire,
│   │   │                #   Matches, Profile, Chat, Status
│   │   ├── components/  # Shared UI components
│   │   └── api/         # Axios client & typed API hooks
│   └── capacitor.config.ts
├── docker-compose.yml
└── start-dev.ps1        # Windows one-command dev launcher
```

---

## API Overview

All endpoints are prefixed with `/api/`.

| Resource | Endpoints |
|----------|-----------|
| Auth | `POST /auth/register/` `POST /auth/login/` `POST /auth/token/refresh/` |
| Profile | `GET/PATCH /profiles/me/` `POST /profiles/answers/` |
| Matching | `GET /matches/suggestions/` `POST /match-requests/` |
| Sessions | `GET/PATCH /match-sessions/:id/` |
| Feedback | `POST /feedback/` |

---

## ML Matching

The matching engine computes a weighted cosine similarity between user trait vectors:

```
score = w_traits·sim(traits) + w_institution·sim(institution)
      + w_department·sim(dept) + w_year·sim(year) + w_city·sim(city)
```

Default weights are stored per-user in `UserPreferenceWeights` and can be updated in real time via the API. The model is trained with scikit-learn and serialized with joblib.

---

## License

MIT © StudyMatch
