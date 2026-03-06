# 🚀 Smart Task Manager Pro

A full-stack task management application with user authentication, real-time updates, and beautiful glass-morphism UI.

## ✨ Features

- **User Authentication** - Secure register/login system
- **Task Management** - Create, edit, delete tasks with priorities
- **Categories** - Work, Personal, Study, Health, Shopping
- **Subtasks** - Break down complex tasks
- **Dashboard** - Real-time statistics and progress tracking
- **Search & Filters** - Find tasks quickly
- **Dark/Light Theme** - Toggle between modes
- **Responsive Design** - Works on mobile & desktop

## 🛠️ Tech Stack

- Node.js + Express.js
- SQLite3 Database
- HTML5/CSS3 + JavaScript
- bcryptjs (password encryption)
- express-session

## 🚀 Quick Start

1. **Clone and install**
```bash
git clone https://github.com/yourusername/smart-task-manager.git
cd smart-task-manager
npm install
```

2. **Start server**
```bash
npm start
```

3. **Open browser**
```
http://localhost:3000
```

## 📦 Available Commands

| Command | What it does |
|---------|--------------|
| `npm start` | Start server |
| `npm run dev` | Start with auto-reload |
| `npm run reset-db` | Reset database |

## 📁 Project Structure

```
smart-task-manager/
├── public/
│   ├── index.html
│   ├── style.css
│   └── main.js
├── server.js
├── package.json
└── README.md
```

## 🔌 API Endpoints

- POST `/api/register` - Create account
- POST `/api/login` - Login
- GET `/api/tasks` - Get all tasks
- POST `/api/tasks` - Create task
- PUT `/api/tasks/:id` - Update task
- DELETE `/api/tasks/:id` - Delete task
- GET `/api/stats` - Get statistics

## 👨‍💻 Author

Afkham Jan - afkhamjan7@gmail.com

## 📝 License

MIT

---
