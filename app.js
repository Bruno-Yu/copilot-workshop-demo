// ===== 常數與 DOM 參照 =====
const STORAGE_KEY = 'todos';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const remainingCount = document.getElementById('remaining-count');

// ===== 資料存取 =====

// 從 localStorage 讀取待辦;資料壞掉時回傳空陣列,避免整個 App 掛掉
function loadTodos() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

let todos = loadTodos();

// ===== 畫面渲染:每次資料變動後整份重畫,狀態只有一個來源 =====

function createTodoItem(todo) {
  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.completed ? ' completed' : '');
  li.dataset.id = todo.id;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = todo.completed;
  checkbox.setAttribute('aria-label', '標記完成:' + todo.text);

  // 用 textContent 放使用者輸入,避免 HTML 注入
  const text = document.createElement('span');
  text.className = 'todo-text';
  text.textContent = todo.text;

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn-delete';
  deleteBtn.textContent = '刪除';
  deleteBtn.setAttribute('aria-label', '刪除:' + todo.text);

  li.append(checkbox, text, deleteBtn);
  return li;
}

function render() {
  list.replaceChildren(...todos.map(createTodoItem));
  emptyState.hidden = todos.length > 0;

  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成:${remaining} 項`;
}

// ===== 事件處理 =====

// 新增:trim 後是空字串就不新增
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.value = '';
    return;
  }

  todos.push({ id: Date.now().toString(), text, completed: false });
  saveTodos();
  render();
  input.value = '';
  input.focus();
});

// 勾選與刪除:用事件委派,掛一個監聽器在 ul 上就好,不用每個項目各掛一個
list.addEventListener('change', (event) => {
  if (event.target.type !== 'checkbox') return;
  const id = event.target.closest('.todo-item').dataset.id;
  const todo = todos.find((item) => item.id === id);
  if (!todo) return;
  todo.completed = event.target.checked;
  saveTodos();
  render();
});

list.addEventListener('click', (event) => {
  if (!event.target.classList.contains('btn-delete')) return;
  const id = event.target.closest('.todo-item').dataset.id;
  todos = todos.filter((item) => item.id !== id);
  saveTodos();
  render();
});

render();
