# Backend - Knowledge Sharing Platform

This is the Express/Node.js backend for the Knowledge Sharing Platform assignment. It serves the React frontend, handles user authentication, connects to the MySQL database, and processes the mock AI routes.

**Author:** Yash Sinhe

## 1. Approach

### Architecture Overview
This is a standard Node.js and Express API. 
* **Authentication:** Implemented JWT (JSON Web Tokens) for stateless authentication to protect the edit/delete routes. Passwords are encrypted using bcryptjs.
* **Database:** Used mysql2 with a connection pool to handle the relational queries for users and articles. 
* **AI Implementation:** Created dedicated routes (`/api/ai/improve` and `/api/ai/summarize`) designed to accept real AI API payloads. Currently, they return mocked responses to simulate network delays and text processing without hitting paid API limits.

### Folder Structure
* `.env`: Environment variables (ignored in git)
* `db.js`: MySQL connection pool setup
* `server.js`: Main Express app, middleware, and all API routes
* `package.json`: Dependencies

## 2. AI Usage

I utilized AI developer tools during the development of this backend.

* **Where AI helped:**
  * **Code Generation:** I used it to quickly generate the initial Express server boilerplate.
  * **SQL Queries:** It helped draft the CREATE TABLE scripts for the relational database setup.
* **What I manually reviewed and corrected:**
  * I had to manually step in and fix the JWT authentication middleware. I rewrote the logic to specifically verify that only the original author could hit the PUT and DELETE article routes, preventing unauthorized access.
  * I manually handled error catching for duplicate emails during the signup process.

## 3. Setup Instructions

### Prerequisites
* Node.js
* MySQL Server running locally

### Environment Variables
Create a `.env` file in the root of the backend folder:
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_database_password
DB_NAME=knowledge_platform
JWT_SECRET=your_jwt_secret_key

### Backend Setup
1. Clone the repo and run `npm install`.
2. Create the database `knowledge_platform` in MySQL and run the table creation scripts (users and articles).
3. Start the server using `npm run dev`. It will run on port 5000.

---
**Demo Link:** https://drive.google.com/file/d/1Zy6fT-ZZT6BdT850T_dVd1Z2gDGActJE/view?usp=sharing