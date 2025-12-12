const API_BASE_URL = CONFIG.API_BASE_URL;

// Load tasks on page load
document.addEventListener('DOMContentLoaded', () => {
    // Set today's date as default for limit date input
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('limitDateInput').value = today;

    loadTasks();
});

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.innerHTML = `
        <span class="error-text">${escapeHtml(message)}</span>
        <button class="error-close" onclick="hideError()">&times;</button>
    `;
    errorDiv.style.display = 'flex';
}

// Hide error message
function hideError() {
    document.getElementById('errorMessage').style.display = 'none';
}

// Task form submission
document.getElementById('taskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const task = document.getElementById('taskInput').value;
    const limitDate = document.getElementById('limitDateInput').value;

    try {
        const response = await fetch(`${API_BASE_URL}/tasks`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                task: task,
                limit_date: limitDate
            })
        });

        if (response.ok) {
            document.getElementById('taskForm').reset();
            // Reset date to today after form reset
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('limitDateInput').value = today;
            loadTasks();
        } else {
            const errorText = await response.text();
            showError(`タスクの登録に失敗しました: ${errorText || response.statusText}`);
        }
    } catch (error) {
        console.error('Error:', error);
        showError(`サーバーへの接続に失敗しました: ${error.message}`);
    }
});

// Update form submission
document.getElementById('updateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const id = document.getElementById('updateId').value;
    const task = document.getElementById('updateTask').value;
    const limitDate = document.getElementById('updateLimitDate').value;

    try {
        // Get current status
        const response = await fetch(`${API_BASE_URL}/tasks/${id}`);
        if (!response.ok) {
            throw new Error('タスクの取得に失敗しました');
        }
        const currentTask = await response.json();

        const updateResponse = await fetch(`${API_BASE_URL}/tasks/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                task: task,
                limit_date: limitDate,
                status: currentTask.status
            })
        });

        if (updateResponse.ok) {
            closeUpdateModal();
            loadTasks();
        } else {
            const errorText = await updateResponse.text();
            showError(`タスクの更新に失敗しました: ${errorText || updateResponse.statusText}`);
        }
    } catch (error) {
        console.error('Error:', error);
        showError(`サーバーへの接続に失敗しました: ${error.message}`);
    }
});

// Load all tasks
async function loadTasks() {
    try {
        const response = await fetch(`${API_BASE_URL}/tasks`);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const tasks = await response.json();

        const taskList = document.getElementById('taskList');
        taskList.innerHTML = '';

        if (tasks.length === 0) {
            taskList.innerHTML = '<div class="empty-message">タスクがありません</div>';
            return;
        }

        tasks.forEach(task => {
            const taskItem = document.createElement('div');
            taskItem.className = `task-item ${task.status === 'completed' ? 'completed' : ''}`;

            taskItem.innerHTML = `
                <div class="task-left">
                    <input type="checkbox" class="task-checkbox"
                           ${task.status === 'completed' ? 'checked' : ''}
                           onchange="toggleStatus(${task.id}, this.checked)">
                    <div class="task-content">
                        <div class="task-title">${escapeHtml(task.task)}</div>
                        <div class="task-meta">期限: ${task.limit_date || '未設定'}</div>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-update btn-sm" onclick="showUpdateForm(${task.id})">更新</button>
                    <button class="btn btn-delete btn-sm" onclick="deleteTask(${task.id})">削除</button>
                </div>
            `;

            taskList.appendChild(taskItem);
        });
    } catch (error) {
        console.error('Error:', error);
        showError(`タスクの読み込みに失敗しました: ${error.message}`);
        document.getElementById('taskList').innerHTML =
            '<div class="empty-message">タスクの読み込みに失敗しました</div>';
    }
}

// Toggle task status (checkbox)
async function toggleStatus(id, isCompleted) {
    hideError();

    try {
        const response = await fetch(`${API_BASE_URL}/tasks/${id}`);
        if (!response.ok) {
            throw new Error('タスクの取得に失敗しました');
        }
        const task = await response.json();

        const updateResponse = await fetch(`${API_BASE_URL}/tasks/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                task: task.task,
                limit_date: task.limit_date,
                status: isCompleted ? 'completed' : 'pending'
            })
        });

        if (!updateResponse.ok) {
            throw new Error('ステータスの更新に失敗しました');
        }

        loadTasks();
    } catch (error) {
        console.error('Error:', error);
        showError(`ステータスの更新に失敗しました: ${error.message}`);
        loadTasks();
    }
}

// Show update form
async function showUpdateForm(id) {
    hideError();

    try {
        const response = await fetch(`${API_BASE_URL}/tasks/${id}`);
        if (!response.ok) {
            throw new Error('タスクの取得に失敗しました');
        }
        const task = await response.json();

        document.getElementById('updateId').value = task.id;
        document.getElementById('updateTask').value = task.task;
        document.getElementById('updateLimitDate').value = task.limit_date || '';

        document.getElementById('updateModal').style.display = 'block';
    } catch (error) {
        console.error('Error:', error);
        showError(`タスクの読み込みに失敗しました: ${error.message}`);
    }
}

// Delete task
async function deleteTask(id) {
    if (!confirm('このタスクを削除しますか？')) {
        return;
    }

    hideError();

    try {
        const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadTasks();
        } else {
            const errorText = await response.text();
            showError(`タスクの削除に失敗しました: ${errorText || response.statusText}`);
        }
    } catch (error) {
        console.error('Error:', error);
        showError(`サーバーへの接続に失敗しました: ${error.message}`);
    }
}

// Close update modal
function closeUpdateModal() {
    document.getElementById('updateModal').style.display = 'none';
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
