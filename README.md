# Faculty Course Preference Management System

A robust, full-stack application designed to streamline the academic workload allocation process. This system provides an intuitive interface for faculty to submit their teaching preferences and offers comprehensive administrative controls for managing deadlines, users, and allocations.

## Tech Stack
- **Frontend:** React (Vite), Tailwind CSS, shadcn/ui
- **Backend:** Node.js, Express
- **Database:** PostgreSQL (Supabase), Drizzle ORM

## Prerequisites
- Node.js (v18 or higher recommended)
- An active Supabase PostgreSQL database

## Setup Instructions

1. **Environment Variables**
   Create a `.env` file in the root directory. Obtain the required database connection strings and keys from the administrative team.

2. **Installation**
   Install the necessary project dependencies:
   ```bash
   npm install
   ```

3. **Running the Application**
   Start the development server (which concurrently runs both the frontend and backend):
   ```bash
   npm run dev
   ```
   The application will be accessible at `http://localhost:5001`.
