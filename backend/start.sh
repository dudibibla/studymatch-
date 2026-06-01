#!/usr/bin/env bash

echo "Running migrations..."
python manage.py migrate --noinput

echo "Training ML model..."
python ml/bootstrap_model.py || echo "WARNING: ML bootstrap failed, continuing without model"

echo "Seeding demo users..."
python manage.py seed_demo_users --clear || echo "WARNING: seed_demo_users failed, continuing"

echo "Starting gunicorn..."
exec gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 2
