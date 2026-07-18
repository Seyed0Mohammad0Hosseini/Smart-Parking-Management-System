# Base image with Python 3.12 (slim)
FROM python:3.14-slim

# Set working directory inside container
WORKDIR /app

# Set environment variables to optimize Python behavior inside Docker
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    pkg-config \
    default-libmysqlclient-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy Python dependencies definition
COPY requirements.txt .

# Install Python dependencies from the public index so local and CI builds
# have the same portable defaults. A custom PIP_INDEX_URL can still be passed
# to docker build when a mirror is required.
ARG PIP_INDEX_URL=https://pypi.org/simple
ARG PIP_TRUSTED_HOST
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the project code
COPY . .

# Expose Django default port
EXPOSE 8000

# Run migrations and start development server
CMD ["sh", "-c", "python manage.py runserver 0.0.0.0:10450"]
