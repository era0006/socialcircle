# SocialCircle

A social media web app built for my university final project.  
Works in real-time using WebSockets.

## Live Demo

- Frontend: https://socialcircle-frontend.vercel.app
- Backend API: https://socialcircle-backend.onrender.com

## Features

- 🔐 Register / Login / Logout (JWT)
- 📝 Create, Edit, Delete posts
- 💬 Add, Edit, Delete comments
- ❤️ Like / Unlike posts
- 🔍 Search posts by title, content or tags
- 🖼️ Upload images (posts and avatars)
- 👥 Online users counter (real-time)
- ⚡ Instant updates (no page refresh)

## Tech Stack

**Backend**
- Node.js + Express
- MongoDB + Mongoose
- JWT for authentication
- WebSocket (ws library)
- Jest + Supertest for testing

**Frontend**
- Next.js 14 (App Router)
- Plain CSS (no Tailwind)
- Axios for API calls
- Responsive design

## How to Run Locally

### 1. Backend

```bash
cd backend
npm install

# Create .env file
echo PORT=5000 > .env
echo MONGODB_URI=your_mongodb_uri >> .env
echo JWT_SECRET=your_secret_key >> .env

npm run dev


### 2. Frontend
cd frontend
npm install

# Create .env.local file
echo NEXT_PUBLIC_API_URL=http://localhost:5000/api > .env.local
echo NEXT_PUBLIC_WS_URL=ws://localhost:5000 >> .env.local

npm run dev

App opens on http://localhost:3000




### 3. Run Tests
cd backend
npm test

Expected result:
Test Suites: 3 passed, 3 total
Tests: 10 passed, 10 total


Project Structure
text
socialcircle/
├── backend/
│   ├── models/      # User, Post, Comment, Tag
│   ├── routes/      # API endpoints
│   ├── middleware/  # Auth middleware
│   ├── ws/          # WebSocket handler
│   └── test/        # Jest tests
└── frontend/
    ├── src/app/     # Pages (login, register, posts, profile)
    ├── src/components/  # AvatarUpload, SimpleImageUpload
    └── src/lib/     # API and WebSocket services