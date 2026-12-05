// ===== 常數與 DOM 參照 =====
const STORAGE_KEY = 'todos';
const THEME_KEY = 'todo-theme';
const FILTER_KEY = 'todo-filter';
const VALID_FILTERS = ['all', 'active', 'completed'];

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const remainingCount = document.getElementById('remaining-count');
const filterButtons = document.querySelectorAll('.btn-filter');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeLabel = document.getElementById('theme-label');

// 目前的篩選條件:'all' | 'active' | 'completed'
let currentFilter = 'all';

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

// 依目前篩選條件挑出要顯示的項目
function getVisibleTodos() {
  if (currentFilter === 'active') return todos.filter((todo) => !todo.completed);
  if (currentFilter === 'completed') return todos.filter((todo) => todo.completed);
  return todos;
}

// 清單為空時,依情況給不同提示
// 有資料但被篩掉時,要明講「只是被篩選隱藏、不是被刪除」,避免使用者以為資料不見了
function getEmptyMessage() {
  if (todos.length === 0) return '還沒有任何待辦事項,新增一個吧!';
  const label = currentFilter === 'active' ? '未完成' : '已完成';
  return `目前沒有${label}的事項。其他 ${todos.length} 筆只是被篩選條件隱藏了,切換到「全部」就看得到。`;
}

function render() {
  const visibleTodos = getVisibleTodos();
  list.replaceChildren(...visibleTodos.map(createTodoItem));
  emptyState.hidden = visibleTodos.length > 0;
  emptyState.textContent = getEmptyMessage();

  // 計數永遠用全部資料算,不受篩選影響
  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成:${remaining} 項`;
}

// ===== 篩選 =====

// 讀回上次的篩選條件;不是三種合法值之一(或讀不到)就安全回退成「全部」
function loadFilter() {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    return VALID_FILTERS.includes(saved) ? saved : 'all';
  } catch {
    return 'all';
  }
}

function setFilter(filter) {
  currentFilter = filter;
  localStorage.setItem(FILTER_KEY, filter);
  filterButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  });
  render();
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => setFilter(button.dataset.filter));
});

// ===== 深色模式 =====
// 初始主題已由 index.html <head> 的小段程式設定好,這裡只負責同步按鈕與切換

function syncThemeButton() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  themeLabel.textContent = isDark ? '淺色模式' : '深色模式';
  themeToggle.setAttribute('aria-pressed', String(isDark));
}

themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next); // 手動切換過就記住,之後不再跟隨系統
  syncThemeButton();
});

// 使用者從沒手動切換過時,系統深淺色改變也要跟著變
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
  if (localStorage.getItem(THEME_KEY)) return;
  document.documentElement.dataset.theme = event.matches ? 'dark' : 'light';
  syncThemeButton();
});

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

syncThemeButton();
setFilter(loadFilter()); // 套用上次的篩選條件並畫出清單
