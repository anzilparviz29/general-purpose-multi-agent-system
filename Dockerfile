FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt speed_service.py ./

RUN pip install --no-cache-dir -r requirements.txt

EXPOSE 5019

CMD ["python", "speed_service.py"]
