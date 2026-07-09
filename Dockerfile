# Base image with Python 3.12 (slim)
FROM python:3.12-slim

# Set working directory inside container
WORKDIR /app

# Set environment variables to optimize Python behavior inside Docker
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Use Iranian Debian mirrors (Updated to Trixie to match the base image)
RUN echo "deb https://debian-main.devneeds.ir trixie main contrib non-free non-free-firmware" > /etc/apt/sources.list && \
    echo "deb https://debian-security.devneeds.ir trixie-security main contrib non-free non-free-firmware" >> /etc/apt/sources.list && \
    echo "deb https://debian-main.devneeds.ir trixie-updates main contrib non-free non-free-firmware" >> /etc/apt/sources.list

# Remove default debian.sources (to avoid conflicts with new mirrors)
RUN rm -f /etc/apt/sources.list.d/debian.sources

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    pkg-config \
    default-libmysqlclient-dev \
    && rm -rf /var/lib/apt/lists/*

# Configure pip to use internal PyPI mirror
ENV PIP_INDEX_URL=https://pypi.devneeds.ir/simple/
ENV PIP_TRUSTED_HOST=pypi.devneeds.ir

# Copy Python dependencies definition
COPY requirements.txt .

# Install Python dependencies from requirements.txt via mirror
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the project code
COPY . .

# Expose Django default port
EXPOSE 8000

# Run migrations and start development server
CMD ["sh", "-c", "python manage.py runserver 0.0.0.0:10450"]