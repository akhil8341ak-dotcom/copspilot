# CivicOps Bengaluru - Smart Civic Issue Reporting and Resolution Platform

CivicOps Bengaluru is a full-stack MERN civic issue reporting, triage, and resolution platform adapted from OpsPilot AI to address Bengaluru's municipal infrastructure challenges. Residents can report civic complaints, ward officers can manage assigned complaints, and municipal administrators can oversee complaints, assign officers, and track resolution lifecycles.

---

## Key Features

- **Bengaluru Civic Issue Categories**: Supports Potholes/Road Damage, Garbage Overflow, Water Leakage, Streetlight Failure, and Drainage Problems.
- **Role-Based Access Control (Backend & Frontend)**:
  - **Citizen**: Submit civic complaints and view/track only their own complaints.
  - **Officer**: View and update resolution status and generate reports for assigned complaints.
  - **Administrator**: Oversee all complaints, assign complaints to civic officers, and manage municipal units.
- **Complaint Lifecycle Tracking**: Preserves existing backend statuses while presenting clear lifecycle stages (`Submitted`, `Assigned`, `In Progress`, `Resolved`).
- **AI Triage & Resolution Briefings**: Uses Google Gemini AI with an automatic local Bengaluru civic fallback engine so the app works reliably even without a live API key.

---

## Tech Stack

### Frontend
- React.js (Vite), Tailwind CSS, Lucide React, React Router v6, Axios

### Backend
- Node.js & Express.js, MongoDB (Mongoose with `mongodb-memory-server` fallback), JWT & BcryptJS, Google Gemini API (`@google/generative-ai`)

---

## Quick Start Guide

### 1. Install Dependencies
```bash
npm run install-all
```

### 2. Environment Configuration
See `backend/.env.example` and `frontend/.env.example`.

### 3. Run Application
```bash
# Start backend and frontend simultaneously
npm run dev
```
- **Frontend URL**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000`

---

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Citizen** | `citizen@civicops.in` | `password123` |
| **Officer** | `officer@civicops.in` | `password123` |
| **Administrator** | `admin@civicops.in` | `password123` |
