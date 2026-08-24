# EasyShop 🛒

EasyShop is a robust, full-stack Node.js e-commerce application designed to handle both customer interactions and inventory management in real-time. 

## 🚀 Key Features
- **Real-Time Inventory (Full-Duplex):** Powered by Socket.io, the inventory dashboard updates instantly without page refreshes whenever a product is sold.
- **Secure Authentication:** Implements JWT and Passport.js for robust user and admin authentication, with Bcrypt for secure password hashing.
- **AI Integrations:** Integrated with Google Gemini API for intelligent product analysis and metadata extraction.
- **Dual Database Architecture:** Primary data stored in MongoDB Atlas via Mongoose, with experimental integrations for Supabase (PostgreSQL).
- **Server-Side Rendering:** Dynamic and secure page rendering using EJS templating engine.

## 🛠️ Tech Stack
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas, Mongoose
- **Real-Time:** Socket.io (WebSockets)
- **Authentication:** Passport.js, JWT, Bcrypt
- **View Engine:** EJS
- **Session Management:** express-session, connect-mongo

## 🔒 Security Notice
This repository requires a `.env` file to run locally. Required variables include `PORT`, `MONGO_URI`, `GEMINI_API_KEY`, and `JWT_SECRET`. *These are strictly ignored from version control to maintain security.*
