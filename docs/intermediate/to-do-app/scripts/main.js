document.addEventListener('DOMContentLoaded', () => {
  const todoInput = document.getElementById('todo-input');
  const todoContainer = document.querySelector('.container__section--todos');
  const itemsLeftSpan = document.querySelector('.desktop-btns-footer p:first-child');
  const filterBtns = document.querySelectorAll('.desktop-filter-set [data-filter]');
  const classActiveFilter = 'active-filter';

  // Which todos each filter shows
  const FILTERS = {
    all: () => true,
    active: todo => !todo.completed,
    completed: todo => todo.completed
  };

  let todos = [
    { id: 1, text: 'Talk with my Creator', completed: true },
    { id: 2, text: 'Prepare English class', completed: false }
  ];
  let filter = 'all'; // 'all' | 'active' | 'completed'

  // Renders the todos the current filter shows and highlights its button
  const renderTodos = () => {
    const footer = document.querySelector('.desktop-btns-footer');
    todoContainer.innerHTML = '';

    todos.filter(FILTERS[filter]).forEach(todo => {
      todoContainer.appendChild(createTodoElement(todo));
      todoContainer.appendChild(document.createElement('hr'));
    });

    todoContainer.appendChild(footer);
    filterBtns.forEach(btn => btn.classList.toggle(classActiveFilter, btn.dataset.filter === filter));
    updateItemsLeft();
  };

  const createTodoElement = (todo) => {
    const div = document.createElement('div');
    div.classList.add('todo-item');
    if (todo.completed) div.classList.add('todo-done');

    div.setAttribute('draggable', true);
    div.dataset.id = todo.id;

    div.innerHTML = `
      <div class="list-circle ${todo.completed ? 'checked' : ''}">
        <img src="images/icon-check.svg" class="${todo.completed ? 'd-inline-block' : 'd-none'}">
      </div>
      <p></p>
      <img class="delete-x" alt="x" src="./images/icon-cross.svg"/>
    `;

    div.querySelector('p').textContent = todo.text;

    div.querySelector('.list-circle').onclick = () => toggleTodo(todo.id);
    div.querySelector('.delete-x').onclick = () => deleteTodo(todo.id);

    div.addEventListener('dragstart', handleDragStart);
    div.addEventListener('dragover', handleDragOver);
    div.addEventListener('drop', handleDrop);
    div.addEventListener('dragend', handleDragEnd);

    return div;
  };

  const addTodo = (text) => {
    todos.push({ id: Date.now(), text, completed: false });
    todoInput.value = '';
    renderTodos();
  };

  const toggleTodo = (id) => {
    todos = todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    renderTodos();
  };

  const deleteTodo = (id) => {
    todos = todos.filter(t => t.id !== id);
    renderTodos();
  };

  const updateItemsLeft = () => {
    const activeCount = todos.filter(t => !t.completed).length;
    itemsLeftSpan.innerText = `${activeCount} items left`;
  };

  // --- DRAG & DROP ---
  let dragSrcEl = null;

  function handleDragStart(e) {
    this.style.opacity = '0.4';
    dragSrcEl = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
  }

  function handleDragOver(e) {
    if (e.preventDefault) e.preventDefault();
    return false;
  }

  function handleDrop(e) {
    e.stopPropagation();
    if (dragSrcEl !== this) {
      // Rows carry todo ids, not positions: with a filter on, a row's position
      // in the list on screen is not its position in the full todos array
      const fromIndex = todos.findIndex(t => t.id === Number(dragSrcEl.dataset.id));
      const toIndex = todos.findIndex(t => t.id === Number(this.dataset.id));

      const movedItem = todos.splice(fromIndex, 1)[0];
      todos.splice(toIndex, 0, movedItem);
      
      renderTodos();
    }
    return false;
  }

  function handleDragEnd() {
    this.style.opacity = '1';
  }

  todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && todoInput.value.trim() !== '') {
      addTodo(todoInput.value.trim());
      e.preventDefault();
    }
  });

  renderTodos();

  // --- AUX BTNS ---
  document.getElementById('btn-clear').addEventListener('click', () => {
    todos = todos.filter(todo => !todo.completed);
    renderTodos();
  });

  // Filters only change the state; renderTodos() does the rest
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      renderTodos();
    });
  });
});
