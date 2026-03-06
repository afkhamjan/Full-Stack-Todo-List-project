// State management
let currentUser = null;
let tasks = [];
let currentFilter = 'all';
let currentTheme = 'light';

// API Base URL
const API_URL = window.location.origin;

// DOM Elements
const authModal = document.getElementById('authModal');
const mainApp = document.getElementById('mainApp');
const toast = document.getElementById('toast');
const taskInput = document.getElementById('taskInput');
const taskDescription = document.getElementById('taskDescription');
const taskCategory = document.getElementById('taskCategory');
const taskPriority = document.getElementById('taskPriority');
const taskDueDate = document.getElementById('taskDueDate');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const searchTask = document.getElementById('searchTask');
const usernameDisplay = document.getElementById('usernameDisplay');

// Check if user is already logged in (session exists)
async function checkAuth() {
    try {
        const response = await fetch(`${API_URL}/api/tasks`);
        if (response.ok) {
            // User is authenticated
            currentUser = { username: 'User' }; // You might want to fetch user details
            usernameDisplay.textContent = currentUser.username;
            authModal.style.display = 'none';
            mainApp.style.display = 'block';
            loadTasks();
        }
    } catch (error) {
        console.log('Not authenticated');
    }
}

// Auth functions
function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.style.display = 'block';
    
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

async function register() {
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    
    if (!username || !email || !password || !confirmPassword) {
        showToast('Please fill all fields', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Registration successful!');
            currentUser = data.user;
            usernameDisplay.textContent = currentUser.username;
            authModal.style.display = 'none';
            mainApp.style.display = 'block';
            loadTasks();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Registration failed', 'error');
    }
}

async function login() {
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!username || !password) {
        showToast('Please fill all fields', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Login successful!');
            currentUser = data.user;
            usernameDisplay.textContent = currentUser.username;
            authModal.style.display = 'none';
            mainApp.style.display = 'block';
            loadTasks();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Login failed', 'error');
    }
}

async function logout() {
    try {
        await fetch(`${API_URL}/api/logout`, { method: 'POST' });
        currentUser = null;
        tasks = [];
        mainApp.style.display = 'none';
        authModal.style.display = 'flex';
        showToast('Logged out successfully');
    } catch (error) {
        showToast('Logout failed', 'error');
    }
}

// Task functions
async function loadTasks() {
    showLoading(true);
    try {
        const response = await fetch(`${API_URL}/api/tasks`);
        const data = await response.json();
        tasks = data.tasks || [];
        filterTasks(currentFilter);
        updateStats();
    } catch (error) {
        showToast('Failed to load tasks', 'error');
    }
    showLoading(false);
}

async function createTask() {
    if (!taskInput.value.trim()) {
        showToast('Please enter a task title', 'error');
        return;
    }
    
    const newTask = {
        title: taskInput.value,
        description: taskDescription.value,
        category: taskCategory.value,
        priority: taskPriority.value,
        due_date: taskDueDate.value || null
    };
    
    try {
        const response = await fetch(`${API_URL}/api/tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newTask)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Task created successfully!');
            taskInput.value = '';
            taskDescription.value = '';
            taskDueDate.value = '';
            loadTasks();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Failed to create task', 'error');
    }
}

async function toggleComplete(taskId, completed) {
    try {
        const response = await fetch(`${API_URL}/api/tasks/${taskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: completed ? 1 : 0 })
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadTasks();
        }
    } catch (error) {
        showToast('Failed to update task', 'error');
    }
}

async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        const response = await fetch(`${API_URL}/api/tasks/${taskId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Task deleted successfully!');
            loadTasks();
        }
    } catch (error) {
        showToast('Failed to delete task', 'error');
    }
}

async function addSubtask(taskId) {
    const subtaskInput = document.getElementById(`subtask-${taskId}`);
    const title = subtaskInput.value.trim();
    
    if (!title) return;
    
    try {
        const response = await fetch(`${API_URL}/api/subtasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ task_id: taskId, title })
        });
        
        const data = await response.json();
        
        if (data.success) {
            subtaskInput.value = '';
            loadTasks();
        }
    } catch (error) {
        showToast('Failed to add subtask', 'error');
    }
}

async function toggleSubtask(subtaskId, completed) {
    try {
        const response = await fetch(`${API_URL}/api/subtasks/${subtaskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: completed ? 1 : 0 })
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadTasks();
        }
    } catch (error) {
        showToast('Failed to update subtask', 'error');
    }
}

// Render functions
function renderTasks(taskArray) {
    if (!taskArray || taskArray.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-tasks"></i>
                <p>No tasks found</p>
            </div>
        `;
        return;
    }
    
    taskList.innerHTML = taskArray.map(task => `
        <div class="task-item glass-effect ${task.completed ? 'completed' : ''} ${task.priority}-priority" 
             data-task-id="${task.id}">
            <div class="task-header">
                <div class="task-title-group">
                    <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                         onclick="toggleComplete(${task.id}, ${!task.completed})"></div>
                    <span class="task-title ${task.completed ? 'completed' : ''}">${escapeHtml(task.title)}</span>
                    <span class="task-category">${task.category}</span>
                </div>
                <div class="task-actions">
                    <button class="task-action-btn" onclick="editTask(${task.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="task-action-btn" onclick="deleteTask(${task.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            
            ${task.description ? `
                <div class="task-details">
                    <p class="task-description">${escapeHtml(task.description)}</p>
                </div>
            ` : ''}
            
            <div class="task-details">
                <div class="task-meta">
                    <span class="task-priority">
                        <i class="fas fa-flag"></i>
                        ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority
                    </span>
                    ${task.due_date ? `
                        <span class="task-due-date ${new Date(task.due_date) < new Date() && !task.completed ? 'overdue' : ''}">
                            <i class="fas fa-calendar-alt"></i>
                            ${formatDate(task.due_date)}
                        </span>
                    ` : ''}
                </div>
                
                ${task.subtasks && task.subtasks.length > 0 ? `
                    <div class="subtasks-container">
                        ${task.subtasks.map(subtask => `
                            <div class="subtask-item">
                                <div class="subtask-checkbox ${subtask.completed ? 'checked' : ''}"
                                     onclick="toggleSubtask(${subtask.id}, ${!subtask.completed})"></div>
                                <span class="subtask-title ${subtask.completed ? 'completed' : ''}">
                                    ${escapeHtml(subtask.title)}
                                </span>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
                
                <div class="add-subtask">
                    <input type="text" id="subtask-${task.id}" placeholder="Add subtask...">
                    <button class="add-subtask-btn" onclick="addSubtask(${task.id})">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function filterTasks(filter) {
    currentFilter = filter;
    
    // Update active filter button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        }
    });
    
    let filteredTasks = tasks;
    
    switch(filter) {
        case 'active':
            filteredTasks = tasks.filter(t => !t.completed);
            break;
        case 'completed':
            filteredTasks = tasks.filter(t => t.completed);
            break;
        case 'high':
            filteredTasks = tasks.filter(t => t.priority === 'high' && !t.completed);
            break;
        case 'overdue':
            filteredTasks = tasks.filter(t => {
                return t.due_date && new Date(t.due_date) < new Date() && !t.completed;
            });
            break;
    }
    
    renderTasks(filteredTasks);
}

// Search functionality
searchTask.addEventListener('keyup', function() {
    const keyword = this.value.toLowerCase();
    
    const filtered = tasks.filter(task => 
        task.title.toLowerCase().includes(keyword) ||
        (task.description && task.description.toLowerCase().includes(keyword))
    );
    
    renderTasks(filtered);
});

// Stats update
async function updateStats() {
    try {
        const response = await fetch(`${API_URL}/api/stats`);
        const data = await response.json();
        
        if (data.stats) {
            document.getElementById('totalTasks').innerText = data.stats.total || 0;
            document.getElementById('completedTasks').innerText = data.stats.completed || 0;
            document.getElementById('overdueTasks').innerText = data.stats.overdue || 0;
            
            const progress = data.stats.total ? 
                Math.round((data.stats.completed / data.stats.total) * 100) : 0;
            document.getElementById('progressPercent').innerText = progress + '%';
        }
    } catch (error) {
        console.error('Failed to load stats', error);
    }
}

// Theme toggle
function toggleTheme() {
    const body = document.body;
    const themeIcon = document.querySelector('#toggleTheme i');
    
    if (currentTheme === 'light') {
        body.style.background = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)';
        themeIcon.className = 'fas fa-sun';
        currentTheme = 'dark';
    } else {
        body.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        themeIcon.className = 'fas fa-moon';
        currentTheme = 'light';
    }
}

// Utility functions
function showLoading(show) {
    document.getElementById('loadingSpinner').style.display = show ? 'flex' : 'none';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Auth tabs switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        
        const tab = this.dataset.tab;
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.remove('active');
        });
        document.getElementById(tab + 'Form').classList.add('active');
    });
});

// Event listeners
addBtn.addEventListener('click', createTask);

taskInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        createTask();
    }
});

// Initialize
checkAuth();

// Auto-refresh stats every 30 seconds
setInterval(updateStats, 30000);