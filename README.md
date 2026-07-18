# 🅿️ Smart Parking Management System (SPMS)

[![Python](https://img.shields.io/badge/Python-3.12-blue.svg?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Django](https://img.shields.io/badge/Django-6.0.6-green.svg?style=for-the-badge&logo=django&logoColor=white)](https://docs.djangoproject.com/)
[![React](https://img.shields.io/badge/React-19.2-cyan.svg?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Supported-blue.svg?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![CI](https://github.com/Seyed0Mohammad0Hosseini/Smart-Parking-Management-System/actions/workflows/ci.yml/badge.svg)](https://github.com/Seyed0Mohammad0Hosseini/Smart-Parking-Management-System/actions/workflows/ci.yml)

---

## 🌟 Introduction

The **Smart Parking Management System (SPMS)** is a comprehensive, production-ready, end-to-end solution designed to solve modern urban parking challenges. 

By combining an enterprise-level **Django REST Framework (DRF)** API backend with a high-performance **React (Vite + TypeScript + TailwindCSS)** frontend dashboard, SPMS connects drivers, gate operators, parking managers, and administrators in a single unified ecosystem. 

Whether you need to search for nearby parking spaces using GPS, reserve spots ahead of time, monitor real-time IoT sensors, track incoming/outgoing vehicle traffic, or manage billing and operator shift assignments, SPMS provides a clean, secure, and fully automated workflow.

---

## 🏗️ System Architecture & Decoupled Design

SPMS is built upon a **decoupled, service-oriented architecture** mimicking microservices principles. Instead of a monolithic layout, the system is separated into independent, isolated service layers:

```
  ┌────────────────────────────────────────────────────────┐
  │                   CLIENT LAYER                         │
  │   React 19 Dashboard (Vite + TypeScript + Tailwind)   │
  └───────────────────────────┬────────────────────────────┘
                              │
                      REST API (JSON over HTTP)
                              │
  ┌───────────────────────────▼────────────────────────────┐
  │                   BACKEND SERVICE ENGINE               │
  │    Django 6.0 + Django REST Framework + SimpleJWT      │
  └───────────────────────────┬────────────────────────────┘
                              │
                      ORM Queries / SQL
                              │
  ┌───────────────────────────▼────────────────────────────┐
  │                   DATABASE STORAGE LAYER               │
  │             MySQL 8.0 (Docker) / SQLite (Local Dev)   │
  └────────────────────────────────────────────────────────┘
```

### 1. Decoupled Services
* **Frontend Service (SPA):** A static Single Page Application compiled and bundled using Vite. It runs independently and interacts with the API endpoints asynchronously. This ensures zero downtime deployment and allows the user interface to scale independently of the business logic.
* **Backend Service (REST API):** A stateless backend server that serves raw JSON data and acts as a gateway for business computations (e.g., pricing calculations, reservation conflicts, geographical sorting). It uses JWT (JSON Web Tokens) for stateless authentication.
* **Database Service:** A containerized relational database storing accounts, parking configurations, telemetry records, and reservation ledgers.

### 2. Communication Protocol
* All interactions between the Frontend client and the Backend engine are handled asynchronously over HTTP/HTTPS using standard **RESTful APIs**.
* **Payloads:** Exchange of data is strictly formatted in **JSON**.
* **Security:** Requests are authenticated using a stateless `Bearer <token>` HTTP Authorization Header, verified by SimpleJWT at the backend gateway.
* **CORS Management:** The backend relies on `django-cors-headers` to strictly authorize the frontend domain origins.

---

## 📊 Database & Relational Data Model

SPMS features a fully structured, indexed, and normalized relational database schema designed for high integrity and rapid query performance.

### 1. Core Entity Relations
The relational schema and visual models are stored in the [docs/DataModel/](file:///e:/Project/Smart-Parking-Management-System/docs/DataModel/) directory (including a raw SQL generation script `CreateDatabase.sql`, Workbench EER Model `EER Model.mwb`, and an image representation `SmartParkingDataModel.png`).

* **User Roles & Profiles:** 
  * `roles`: Defines system roles (`ADMIN`, `MANAGER`, `OPERATOR`, `CUSTOMER`).
  * `users`: Custom user model containing unified credential data.
  * `customer_profile`, `manager_profile`, `operator_profile`: One-to-One extensions linked to the `users` table to maintain strict domain data separation.
* **Vehicles:**
  * `vehicles`: Linked to `users` representing registered customer cars, motorcycles, or trucks with unique plate numbers.
* **Parking Lots & Structure:**
  * `parkings`: Stores parking lots with coordinate attributes (`latitude`, `longitude`) used for spatial distance querying.
  * `managed_parking`: Junction table representing many-to-many manager assignments.
  * `slots`: Represents individual parking spaces, categorized by type (Standard, Handicap, EV Charging, VIP) and status.
* **IoT & Monitoring:**
  * `sensors`: One-to-One link to a `slot` representing virtual telemetry hardware tracking battery levels and online connectivity.
* **Price & Rules:**
  * `pricing_rules`: Stores dynamic billing models per day and hour ranges.
* **Booking & Traffic:**
  * `reservations`: Links `users`, `vehicles`, and `slots` with start/end datetimes. Fully indexed for fast overlap checking.
  * `gates`: Records entries and exits within a parking lot.
  * `traffic_records`: Audit trail logging real-time vehicle entrances/departures along with operator signatures.
* **Payments & Notifications:**
  * `payments`: Stores transaction references, status, and payment channels.
  * `notifications` & `user_notification`: Manages notification alerts for target users.

---

## 🚀 Detailed System Features

### 1. Multi-Tenant Role-Based Access Control (RBAC)
The system separates users into four distinct roles, each mapped to a custom Django User model and specialized profile schemas:
* **Admin (System Administrator):** Oversees the entire ecosystem, analyzes global revenues and occupancy rates, registers new parking managers, creates parking lots, and deletes inactive accounts.
* **Manager (Parking Lot Manager):** Assigned to one or more parking lots. Managers can configure slot configurations, define pricing rules, view localized earnings, register operators, and assign operators to specific shifts.
* **Operator (Gate Operator):** Stationed at entry or exit gates. Operators check incoming vehicles, register traffic entry/exit events in real-time, and manually override slot states when necessary.
* **Customer (Driver):** The driver-facing side of the app. Customers manage their vehicles, search for nearby lots on an interactive map, create slot reservations, pay invoices, and view booking histories.
* **Profile Isolation:** Using a One-to-One database relationship, the system automatically handles `CustomerProfile` (wallet balances, tiers, loyalty points), `OperatorProfile` (shifts, salaries, assigned parking lot), and `ManagerProfile` data to prevent model bloating.

### 2. Interactive Nearby Parking Finder (Haversine Algorithm)
* **Location-Based Proximity Querying:** Using GPS coordinates (Latitude and Longitude) provided by the client, the backend calculates the exact geographical distance between the user and all active parking lots.
* **Haversine Formula:** Built directly into the queryset filtering layer, the algorithm dynamically computes spherical distances on Earth, filtering out lots outside the user-defined search radius (default 3km, up to 50km) and sorting the results from closest to furthest.
* **Map Rendering:** The React client utilizes **Leaflet** maps to visually plot these parking lots, showing their distance, current vacant capacity, and live status.

### 3. Smart & Conflict-Free Slot Reservation
* **Automated Slot Allocation:** When a customer requests a reservation for a specific time range (Start Time to End Time), the backend automatically queries the parking lot's slots (Standard, Handicap, EV Charging, VIP).
* **Double-Booking Prevention:** It filters out slots with active, pending, or confirmed overlapping reservations in that exact time window. The first free slot is locked for the user.
* **Clean Transitions:** Slot states transition securely between `AVAILABLE`, `RESERVED`, `OCCUPIED`, and `MAINTENANCE`. When a booking is cancelled or expires, the slot is instantly set back to `AVAILABLE`.

### 4. IoT Sensor Integration & Monitoring
* **Real-time Hardware Status:** Every slot is linked to a physical virtual **Sensor** (Ultrasonic, Camera, or Infrared) simulating smart parking hardware.
* **Telemetry Tracking:** Monitors sensor battery levels, online/offline connectivity status, last telemetry reading time, and maintenance schedules, enabling automated warnings for malfunctioning hardware.

### 5. Dynamic Pricing & Surge Rates
* **Custom Rules:** Parking lots can specify different hourly base rates depending on the day of the week (Saturday to Friday) and the time of day (e.g., higher rates for business hours).
* **Peak Factors (Surge Pricing):** Includes a multiplier factor applied during high-traffic intervals (rush hours or events) to optimize revenue.

### 6. Traffic Records & Gate Audit Trail
* **Audited Entry/Exit Logs:** Whenever a vehicle arrives at a gate, the operator registers the vehicle's plate. The system verifies if the vehicle has an active reservation, generates a `TrafficRecord`, and sets the status to `INSIDE`.
* **Exit Reconciliation:** On vehicle exit, the exit gate operator logs the departure. The system records exit timestamps, calculates total parking duration, and generates the final bill. Both entry and exit operators are logged for auditing purposes.

### 7. Ledger, Wallets & Loyalty Tiering
* **Internal Wallet:** Customers can top up their wallets. Payments for reservations can be completed using their Wallet, Online Sandboxed Gateway, or Cash.
* **Customer Tiers:** Customers accumulate loyalty points based on completed reservations. Tiers dynamically shift (`BRONZE` -> `SILVER` -> `GOLD` -> `PLATINUM`), granting progressive discounts on future reservations.

---

## 📁 Project Layout

```
├── config/                 # Core Django project configurations (Settings, URLs, WSGI/ASGI)
├── accounts/               # User authentication, roles, profiles, and custom validators
│   ├── validators.py       # Enterprise password strength validation policy
│   ├── permissions.py      # Custom DRF role-based permissions (IsAdmin, IsOperator, etc.)
│   └── models.py           # Multi-tenant custom User and Profile tables
├── parking/                # core business logic (Lots, Slots, Sensors, Pricing, Bookings)
│   ├── views.py            # Haversine queries, entry/exit gates logic, and statistics
│   └── utils.py            # Geo-distance calculation helper functions
├── vehicles/               # Customer vehicle management (CRUD plate numbers, brand, color)
├── payments/               # Billing ledger (Invoice generation, wallet top-ups)
├── notifications/          # Notification dispatcher (system alerts, invoice receipts)
├── ai_services/            # Authenticated Django gateway for AI inference services
├── plate_recognition/      # YOLO/OpenCV + EasyOCR license-plate inference service
├── parking_congestion_estimator/ # Parking congestion model and inference service
├── docs/                   # Contains relational database EER diagrams & SQL generation scripts
├── Frontend/               # React client application (Vite + TypeScript)
│   ├── src/
│   │   ├── api/            # API integration layer using Fetch & Axios (client.ts, auth.ts)
│   │   ├── components/     # UI reusable components & protected route guards
│   │   ├── context/        # React Context wrappers (Theme, Auth, Live Notifications)
│   │   ├── layouts/        # Page layout configurations (Dashboard vs. Auth screens)
│   │   ├── pages/          # Pages categorized by user role (admin, operator, user, auth)
│   │   ├── routes/         # Routing definitions using React Router DOM
│   │   └── types/          # Strict TypeScript interface and type declarations
│   ├── Dockerfile          # Frontend production/development container configuration
│   └── tailwind.config.js  # Utility CSS styles configurations
├── Dockerfile              # Backend web service container configuration
├── docker-compose.yml      # Database, backend, frontend, and AI service orchestration
└── requirements.txt        # Backend dependencies
```

---

## ⚙️ Deployment & Installation Guide

To run SPMS, there are two methods. **Method A (Docker)** is the recommended and primary way of deploying the services. **Method B (Virtual Environment)** is the secondary way for local debuggers.

---

### 🐳 Method A: Production Setup with Docker (Recommended)

Docker Compose orchestrates the decoupled microservice containers together under a virtual network bridge, managing dependencies and volume hot-reloads instantly.

#### Prerequisites
* **Docker** (Desktop or Engine) installed.
* **Docker Compose** installed.

#### Launch Steps
1. Navigate to the project root directory:
   ```bash
   cd smart-parking-management-system
   ```
2. Build and spin up the containers:
   ```bash
   docker compose up --build
   ```
3. Once running, the containers will bind to the following default ports:
   * **React Frontend Dashboard:** [http://localhost:5173](http://localhost:5173)
   * **Django REST API Gateway (Backend):** [http://localhost:10450](http://localhost:10450)
   * **Interactive Swagger UI:** [http://localhost:10450/api/docs/](http://localhost:10450/api/docs/)
   * **Plate Recognition Service (debug port):** [http://localhost:10501/health](http://localhost:10501/health)
   * **Congestion Estimator Service (debug port):** [http://localhost:10502/health](http://localhost:10502/health)

#### First AI Startup

* The congestion service automatically downloads the UCI Parking Birmingham dataset and trains `parking_congestion_estimator/models/parking_congestion.joblib` in the background on its first run. Until training finishes, the customer and operator panels clearly show a live occupancy estimate instead.
* The trained YOLO plate detector is included at `plate_recognition/models/plate_model.pt`. If it is absent, plate recognition remains available through the OpenCV + EasyOCR fallback. EasyOCR may download its language weights on the first scan and stores them under `plate_recognition/models/easyocr`.
* Authenticated application clients use `/api/ai/plate-recognition/`, `/api/ai/congestion/`, and `/api/ai/status/`; they do not call the model containers directly.

---

### 🐍 Method B: Local Manual Setup (Alternative/Local Dev)

Use this method if you want to run services natively without container virtualization.

#### Prerequisites
* **Python 3.12+**
* **Node.js 20+**
* **npm** or **yarn**

#### 1. Setup Backend REST Service
1. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```
2. Install Python dependencies:
   ```bash
   pip install --upgrade pip
   pip install -r requirements.txt
   ```
3. Run database migrations:
   ```bash
   python manage.py migrate
   ```
4. Create a superuser (System Admin):
   ```bash
   python manage.py createsuperuser
   ```
5. Launch the Django development server:
   ```bash
   python manage.py runserver
   ```
   The backend API gateway runs on `http://127.0.0.1:8000`.

#### 2. Setup Frontend client
1. Open a new terminal window and navigate to the frontend directory:
   ```bash
   cd Frontend
   ```
2. Install node packages:
   ```bash
   npm install
   ```
3. Start the Vite server:
   ```bash
   npm run dev
   ```
   The React client dashboard runs on `http://localhost:5173`.

---

## 🧪 Running Automated Tests

To verify backend routing, permissions, logic, and database integrity, run the automated test suite:

```bash
# Run all backend tests
python manage.py test
```

### Continuous Integration

GitHub Actions runs on every pull request and every push to `main`. The pipeline validates Django against MySQL 8, rejects migration drift, lints and builds the React application, tests both AI services, validates Docker Compose, and builds all four container images. Dependabot checks application, action, and container dependencies weekly.

### Coverage Report
To generate a code coverage report for the backend APIs:
```bash
pip install coverage
coverage run --source='.' manage.py test
coverage report -m
```

---

## 📑 Interactive API Specifications

Once the backend server is running, you can access the interactive API docs directly in your browser. This documentation is automatically generated by parsing DRF serializers and views:
* **Interactive Swagger UI:** [http://localhost:10450/api/docs/](http://localhost:10450/api/docs/)
* **ReDoc Specification:** `http://localhost:10450/api/schema/` (allows downloading the OpenAPI json file)

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
