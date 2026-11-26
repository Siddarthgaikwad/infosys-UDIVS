# Infosys UDIVS - Cross-System Identity Linkage

A full-stack system for cross-system identity linkage, verification, and consent management.

## 🚀 Features
- **User Authentication**: Secure signup and login with hashed passwords and JWT tokens.
- **Identity Linkage & Verification**: Link and verify user identities across multiple systems with consent flows.
- **Consent Management**: Track, grant, and revoke consent policies.
- **Dashboard & Activity Logs**: Comprehensive view of linked systems, verification statuses, and activity history.
- **Responsive UI**: Clean frontend interfaces for login, signup, dashboard, linking, verification, and consent flows.

## 📂 Project Structure
```text
infosys/
└── cross_system_identity_linkage/
    ├── backend/
    │   ├── config/          # Database configuration
    │   ├── controllers/     # API route controllers
    │   ├── middleware/      # Authentication & authorization middleware
    │   ├── models/          # Mongoose data schemas
    │   ├── routes/          # Express route definitions
    │   └── utils/           # Helper utilities
    ├── frontend/
    │   ├── css/             # Stylesheets
    │   ├── js/              # Client-side scripts
    │   └── *.html           # Application views
    ├── server.js            # Express server entry point
    └── package.json         # Node.js dependencies & scripts
```

## 🛠️ Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+ recommended)
- [MongoDB](https://www.mongodb.com/) (running locally or a MongoDB Atlas connection string)

### Installation

1. Navigate to the project directory:
   ```bash
   cd infosys/cross_system_identity_linkage
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Create a `.env` file based on `.env.example`:
   ```env
   PORT=5000
   MONGO_URL=mongodb://127.0.0.1:27017/crossSystemDB
   JWT_SECRET=your_jwt_secret_key_here
   ```

4. Start the application:
   ```bash
   npm run dev
   # or
   npm start
   ```

5. Access the frontend by opening `infosys/cross_system_identity_linkage/frontend/index.html` in your browser or serving it via a static file server.
