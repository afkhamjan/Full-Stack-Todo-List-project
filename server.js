const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
    secret: 'your-secret-key-here',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Database setup
const db = new sqlite3.Database('./taskmanager.db', (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database');
        createTables();
    }
});

// Create tables
function createTables() {
    db.serialize(() => {
        // Users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Tasks table
        db.run(`CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            category TEXT DEFAULT 'General',
            priority TEXT CHECK(priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
            due_date DATE,
            completed BOOLEAN DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )`);

        // Subtasks table
        db.run(`CREATE TABLE IF NOT EXISTS subtasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            completed BOOLEAN DEFAULT 0,
            FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE
        )`);
    });
}

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
};

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Register
app.post('/api/register', async (req, res) => {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        
        db.run(
            'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            [username, email, hashedPassword],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) {
                        return res.status(400).json({ error: 'Username or email already exists' });
                    }
                    return res.status(500).json({ error: 'Database error' });
                }
                
                req.session.userId = this.lastID;
                req.session.username = username;
                
                res.json({ 
                    success: true, 
                    message: 'Registration successful',
                    user: { id: this.lastID, username, email }
                });
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
    }

    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        req.session.userId = user.id;
        req.session.username = user.username;
        
        res.json({ 
            success: true, 
            message: 'Login successful',
            user: { id: user.id, username: user.username, email: user.email }
        });
    });
});

// Logout
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true, message: 'Logged out' });
});

// Get all tasks for logged in user
app.get('/api/tasks', requireAuth, (req, res) => {
    db.all(
        'SELECT * FROM tasks WHERE user_id = ? ORDER BY due_date ASC, priority DESC',
        [req.session.userId],
        (err, tasks) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            // Get subtasks for each task
            const taskIds = tasks.map(t => t.id);
            if (taskIds.length === 0) {
                return res.json({ tasks: [] });
            }
            
            const placeholders = taskIds.map(() => '?').join(',');
            db.all(
                `SELECT * FROM subtasks WHERE task_id IN (${placeholders})`,
                taskIds,
                (err, subtasks) => {
                    if (err) {
                        return res.json({ tasks });
                    }
                    
                    const tasksWithSubtasks = tasks.map(task => ({
                        ...task,
                        subtasks: subtasks.filter(s => s.task_id === task.id)
                    }));
                    
                    res.json({ tasks: tasksWithSubtasks });
                }
            );
        }
    );
});

// Create new task
app.post('/api/tasks', requireAuth, (req, res) => {
    const { title, description, category, priority, due_date } = req.body;
    
    if (!title) {
        return res.status(400).json({ error: 'Title is required' });
    }

    db.run(
        `INSERT INTO tasks (user_id, title, description, category, priority, due_date) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [req.session.userId, title, description || '', category || 'General', 
         priority || 'medium', due_date || null],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            res.json({ 
                success: true, 
                message: 'Task created',
                task: {
                    id: this.lastID,
                    user_id: req.session.userId,
                    title,
                    description,
                    category,
                    priority,
                    due_date,
                    completed: 0
                }
            });
        }
    );
});

// Update task
app.put('/api/tasks/:id', requireAuth, (req, res) => {
    const { id } = req.params;
    const { title, description, category, priority, due_date, completed } = req.body;
    
    db.run(
        `UPDATE tasks 
         SET title = COALESCE(?, title),
             description = COALESCE(?, description),
             category = COALESCE(?, category),
             priority = COALESCE(?, priority),
             due_date = COALESCE(?, due_date),
             completed = COALESCE(?, completed)
         WHERE id = ? AND user_id = ?`,
        [title, description, category, priority, due_date, completed, id, req.session.userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            if (this.changes === 0) {
                return res.status(404).json({ error: 'Task not found' });
            }
            
            res.json({ success: true, message: 'Task updated' });
        }
    );
});

// Delete task
app.delete('/api/tasks/:id', requireAuth, (req, res) => {
    const { id } = req.params;
    
    db.run(
        'DELETE FROM tasks WHERE id = ? AND user_id = ?',
        [id, req.session.userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            if (this.changes === 0) {
                return res.status(404).json({ error: 'Task not found' });
            }
            
            res.json({ success: true, message: 'Task deleted' });
        }
    );
});

// Add subtask
app.post('/api/subtasks', requireAuth, (req, res) => {
    const { task_id, title } = req.body;
    
    if (!task_id || !title) {
        return res.status(400).json({ error: 'Task ID and title required' });
    }

    db.run(
        'INSERT INTO subtasks (task_id, title) VALUES (?, ?)',
        [task_id, title],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            res.json({ 
                success: true, 
                message: 'Subtask added',
                subtask: {
                    id: this.lastID,
                    task_id,
                    title,
                    completed: 0
                }
            });
        }
    );
});

// Update subtask
app.put('/api/subtasks/:id', requireAuth, (req, res) => {
    const { id } = req.params;
    const { completed } = req.body;
    
    db.run(
        'UPDATE subtasks SET completed = ? WHERE id = ?',
        [completed, id],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            res.json({ success: true, message: 'Subtask updated' });
        }
    );
});

// Get statistics
app.get('/api/stats', requireAuth, (req, res) => {
    db.get(
        `SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed,
            SUM(CASE WHEN due_date < DATE('now') AND completed = 0 THEN 1 ELSE 0 END) as overdue,
            COUNT(DISTINCT category) as categories
         FROM tasks 
         WHERE user_id = ?`,
        [req.session.userId],
        (err, stats) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            res.json({ stats });
        }
    );
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});