# 🌱 SevaSetu

### AI-Powered NGO Volunteer Management & Coordination Platform

SevaSetu is a full-stack platform designed to help NGOs manage volunteers, events, campaigns, attendance, communication, and community impact through a centralized digital ecosystem.

---

## 🚀 About the Project

NGOs often face challenges such as manual volunteer management, fragmented communication, difficulty finding suitable volunteers for events, manual attendance tracking, and limited visibility into participation and impact.

SevaSetu addresses these challenges by providing a centralized platform where **Admins, NGOs, Coordinators, and Volunteers** can perform their respective activities based on role-based access.

The platform combines full-stack web development with AI-powered functionality, secure authentication, event management, volunteer matching, geo-fencing, attendance tracking, notifications, and analytics.

The overall workflow is:

    NGO Creates Event
            ↓
    Coordinator Assignment
            ↓
    Volunteer Discovery & Matching
            ↓
    Volunteer Registration
            ↓
    Event Participation
            ↓
    QR / Geo-Fenced Attendance
            ↓
    Participation Tracking
            ↓
    Analytics & Impact Insights

---

## ✨ Key Features

### 👥 Volunteer & NGO Management

- Centralized volunteer and NGO profiles
- Volunteer skills and experience management
- Event participation tracking
- NGO activity management

### 🎯 AI-Based Volunteer Event Matching

- Matches volunteers with relevant events
- Uses volunteer skills and experience
- Considers event requirements
- Helps improve volunteer-event compatibility

### 📅 Event & Campaign Management

- NGOs can create and manage events
- Event details, requirements, location, date, and time
- Coordinator assignment
- Volunteer registration and participation management

### 📍 Geo-Fencing Attendance Verification

- Verifies volunteer location during attendance
- Compares volunteer location with event location
- Allows attendance when the volunteer is within the permitted event area

### ✅ QR / Manual Attendance

- QR-based attendance mechanism
- Manual attendance support for authorized coordinators
- Centralized attendance records

### 🔔 Notifications & Announcements

- Event-related announcements
- Volunteer updates
- Coordination-related notifications
- Centralized communication

### 📊 Analytics & Impact Dashboard

- Volunteer participation insights
- Event activity tracking
- Attendance information
- Engagement and impact-related analytics

### 🔐 Secure Authentication & Authorization

- JWT-based authentication
- Protected API endpoints
- Role-Based Access Control (RBAC)
- Different permissions for Admin, NGO, Coordinator, and Volunteer

### 📱 Responsive User Interface

- Responsive design using React and Tailwind CSS
- Reusable UI components
- Designed for desktop, tablet, and mobile screens

---

## 🛠️ Tech Stack

### Frontend

- **React.js** – Component-based user interface
- **Tailwind CSS** – Responsive styling
- **Framer Motion** – UI animations and transitions
- **Axios** – API communication
- **React Router DOM** – Client-side routing

### Backend

- **Node.js** – Backend runtime
- **Express.js** – REST API development
- **JWT** – Authentication
- **REST APIs** – Frontend-backend communication

### Database & Storage

- **MongoDB** – Application data
- **Mongoose** – MongoDB ODM
- **MongoDB Atlas** – Cloud database
- **Supabase** – Database and file/storage requirements

### AI & Smart Features

- **Groq API**
- **Google Gemini API**
- Volunteer Recommendation Engine
- Skill-Based Event Matching
- Chatbot Assistance

### Tools & Platforms

- Git & GitHub
- Postman
- Vercel
- Render
- MongoDB Atlas
- Supabase

---

## 🏗️ System Architecture

    ┌─────────────────────────────┐
    │       React Frontend        │
    │          Vercel             │
    └──────────────┬──────────────┘
                   │
                   │ REST API / Axios
                   ▼
    ┌─────────────────────────────┐
    │      Node.js + Express      │
    │           Render            │
    └──────────────┬──────────────┘
                   │
             ┌─────┴─────┐
             ▼           ▼
    ┌──────────────┐  ┌──────────────┐
    │   MongoDB    │  │   Supabase   │
    │    Atlas     │  │ DB / Storage │
    └──────────────┘  └──────────────┘
                   │
                   ▼
            ┌──────────────┐
            │ AI Services  │
            │ Groq/Gemini  │
            └──────────────┘

---

## 👤 Role-Based Workflow

    Admin
      │
      │ NGO Approval
      ▼
     NGO
      │
      │ Creates Event
      ▼
    Coordinator
      │
      │ Manages Event
      ▼
    Volunteer
      │
      │ Joins Suitable Event
      ▼
    Participation
      │
      │ QR / Geo-Fenced Attendance
      ▼
    Analytics & Impact

### User Roles

| Role | Responsibilities |
|------|------------------|
| **Admin** | Platform management and NGO approval |
| **NGO** | Manage organization, events, campaigns, and coordinators |
| **Coordinator** | Manage assigned events, volunteers, and attendance |
| **Volunteer** | Explore events, join suitable opportunities, and participate |

---

## 🔐 Authentication & Authorization

SevaSetu uses **JWT-based authentication** to secure user sessions and protected API endpoints.

Authentication flow:

    User
      ↓
    Register / Login
      ↓
    Backend Authentication
      ↓
    Credential Validation
      ↓
    JWT Generation
      ↓
    Authenticated Request
      ↓
    JWT Middleware
      ↓
    Role Verification
      ↓
    Protected Resource

Role-Based Access Control ensures that users can access functionality according to their assigned role.

---

## 📍 Geo-Fencing Attendance Flow

    Event Location
          ↓
    Allowed Geo Radius
          ↓
    Volunteer Location
          ↓
    Location Validation
          ↓
      ┌───┴───┐
      ↓       ↓
    Inside  Outside
      ↓       ↓
    Allow   Reject
    Attendance

This helps verify whether a volunteer is physically present within the permitted event area before attendance is recorded.

---

## 🎯 Volunteer Matching Flow

    Volunteer Profile
          │
          ├── Skills
          ├── Experience
          └── Preferences
                  │
                  ▼
          Matching Engine
                  │
                  ▼
          Event Requirements
                  │
                  ├── Required Skills
                  ├── Event Role
                  └── Experience
                  │
                  ▼
          Relevant Events
                  │
                  ▼
        Volunteer Recommendation

---

## 📁 Project Structure

    SevaSetu
    │
    ├── frontend
    │   ├── public
    │   ├── src
    │   │   ├── app
    │   │   ├── components
    │   │   ├── context
    │   │   ├── hooks
    │   │   ├── pages
    │   │   ├── services
    │   │   └── utils
    │   ├── package.json
    │   └── vite.config.js
    │
    ├── backend
    │   ├── src
    │   │   ├── config
    │   │   ├── controllers
    │   │   ├── middlewares
    │   │   ├── models
    │   │   ├── routes
    │   │   └── utils
    │   └── package.json
    │
    ├── .gitignore
    └── README.md

---

## ⚡ Getting Started

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- Git
- MongoDB / MongoDB Atlas account
- Supabase account
- Required AI API credentials

---

## 1️⃣ Clone the Repository

    git clone https://github.com/hrushikesh0205/SevaSetu.git
    cd SevaSetu

---

## 2️⃣ Backend Setup

Navigate to the backend directory:

    cd backend

Install dependencies:

    npm install

Create a `.env` file inside the `backend` directory.

### Backend Environment Variables

    # ==========================================
    # SevaSetu Backend Environment Configuration
    # ==========================================

    # Server Configuration
    PORT=5001

    # MongoDB Configuration
    MONGO_URI=your_mongodb_connection_string

    # Authentication
    JWT_SECRET=your_jwt_secret

    # Supabase Configuration
    SUPABASE_URL=your_supabase_project_url
    SUPABASE_SERVICE_KEY=your_supabase_service_key
    SUPABASE_ANON_KEY=your_supabase_anon_key

    # Supabase Storage
    SUPABASE_TASK_PROOF_BUCKET=your_bucket_name

    # Groq AI
    GROQ_API_KEY=your_groq_api_key

    # Google Gemini AI
    GEMINI_API_KEY=your_gemini_api_key

Start the backend:

    npm run dev

Backend runs locally at:

    http://localhost:5001

API base URL:

    http://localhost:5001/api

---

## 3️⃣ Frontend Setup

Open another terminal and navigate to the frontend:

    cd frontend

Install dependencies:

    npm install

Create a `.env` file inside the `frontend` directory.

### Frontend Environment Variables

    # ==========================================
    # SevaSetu Frontend Environment Configuration
    # ==========================================

    # Backend API
    VITE_API_URL=http://localhost:5001/api

Start the frontend:

    npm run dev

Frontend runs locally at:

    http://localhost:5173

---

## 🔄 Local Development Architecture

    React Frontend
    localhost:5173
          │
          │ Axios / REST API
          ▼
    Express Backend
    localhost:5001
          │
          ├──► MongoDB Atlas
          │
          ├──► Supabase
          │
          └──► AI Services

---

## ☁️ Deployment

SevaSetu uses separate frontend and backend deployments.

### Frontend

The React frontend is deployed on **Vercel**.

**Live Application:**

https://sevasetu-platform.vercel.app/

### Backend

The Node.js + Express backend is deployed on **Render**.

**Backend API:**

https://sevasetu-7jut.onrender.com

### Production Architecture

    https://sevasetu-platform.vercel.app/
                    │
                    │ REST API
                    ▼
    https://sevasetu-7jut.onrender.com
                    │
             ┌──────┴──────┐
             ▼             ▼
        MongoDB Atlas   Supabase

---

## 🧪 API Testing

Backend REST APIs can be tested using **Postman**.

The API layer includes functionality related to:

- Authentication
- User management
- Events
- Registrations
- Attendance
- Other platform operations

Example API structure:

    /api
       ├── /auth
       ├── /events
       └── /registrations

---

## 🔒 Security & Environment Variables

Sensitive credentials are stored using environment variables and are not committed to the repository.

The following information must never be exposed publicly:

- MongoDB connection strings
- JWT secrets
- Supabase service keys
- Supabase credentials
- Groq API keys
- Gemini API keys

The `.env` files are excluded from Git using `.gitignore`.

> ⚠️ Never commit real API keys, database credentials, JWT secrets, or other sensitive configuration to GitHub.

For production deployment, environment variables are configured securely through Vercel and Render rather than being stored in the source code.

---

## 🏆 Project Highlights

SevaSetu demonstrates practical experience with:

- Full Stack Web Development
- React.js
- Node.js & Express.js
- REST API Development
- MongoDB & Mongoose
- MongoDB Atlas
- Supabase
- JWT Authentication
- Role-Based Access Control
- AI API Integration
- Volunteer-Event Matching
- Geo-Fencing
- QR Attendance
- Analytics Dashboards
- Cloud Deployment
- Git & GitHub

The project focuses on solving a real-world NGO coordination problem through a centralized and scalable web platform.

---

## 📈 Future Enhancements

- 🤖 Advanced AI-based volunteer recommendation
- 💬 Real-time chat between NGOs, coordinators, and volunteers
- 📱 Dedicated mobile application
- 📊 Predictive volunteer analytics
- ☁️ Cloud-native microservices architecture
- 🌍 Multi-NGO SaaS platform

---

## 📌 Project Information

| Category | Details |
|----------|---------|
| Project Name | SevaSetu |
| Project Type | Full Stack Web Application |
| Domain | NGO / Social Impact |
| Frontend | React.js |
| Backend | Node.js + Express.js |
| Database | MongoDB + Supabase |
| Authentication | JWT |
| AI Services | Groq + Google Gemini |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| API Testing | Postman |
| Version Control | Git & GitHub |

---

## 🌐 Important Links

### 🚀 Live Application

https://sevasetu-platform.vercel.app/

### 💻 GitHub Repository

https://github.com/hrushikesh0205/SevaSetu

### 🔗 Backend API

https://sevasetu-7jut.onrender.com

---

## 👨‍💻 Developer

**Hrushikesh Bhoir**

🎓 Computer Engineering Student  
💻 Full Stack Developer  
🚀 Passionate about building real-world software solutions

---

## ⭐ Support

If you found SevaSetu interesting or useful, consider giving the repository a ⭐ on GitHub.
