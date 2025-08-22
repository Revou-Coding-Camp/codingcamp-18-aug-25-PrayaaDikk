class TodoApp {
    constructor() {
        try {
            this.todos = JSON.parse(localStorage.getItem("todos")) || [];
        } catch (error) {
            console.warn("Failed to load todos from localStorage:", error);
            this.todos = [];
        }

        this.currentFilter = "all";
        this.isRendering = false; // Added rendering lock to prevent concurrent renders

        this.elements = {
            todoInput: document.getElementById("todoInput"),
            dateInput: document.getElementById("dateInput"),
            addBtn: document.getElementById("addBtn"),
            deleteAllBtn: document.getElementById("deleteAllBtn"),
            todoList: document.getElementById("todoList"),
            todoTable: document.getElementById("todoTable"),
            emptyState: document.getElementById("emptyState"),
            filterBtns: document.querySelectorAll(".filter-btn"),
            todoForm: document.getElementById("todoForm"),
        };

        this.init();
    }

    init() {
        this.elements.todoForm.addEventListener("submit", (e) => {
            e.preventDefault();
            this.addTodo();
        });

        this.elements.deleteAllBtn.addEventListener("click", () =>
            this.deleteAllTodos()
        );

        this.elements.filterBtns.forEach((btn) => {
            btn.addEventListener("click", (e) =>
                this.setFilter(e.target.dataset.filter)
            );
        });

        this.elements.todoList.addEventListener("click", (e) => {
            const todoId = Number.parseInt(
                e.target.closest("[data-todo-id]")?.dataset.todoId
            );
            if (!todoId) return;

            if (e.target.classList.contains("complete-btn")) {
                this.toggleTodo(todoId);
            } else if (e.target.classList.contains("delete-btn")) {
                this.deleteTodo(todoId);
            }
        });

        requestAnimationFrame(() => this.render());
    }

    setFilter(filter) {
        this.currentFilter = filter;

        this.elements.filterBtns.forEach((btn) => {
            const isActive = btn.dataset.filter === filter;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-pressed", isActive.toString());
        });

        this.render();
    }

    getFilteredTodos() {
        switch (this.currentFilter) {
            case "completed":
                return this.todos.filter((todo) => todo.completed);
            case "pending":
                return this.todos.filter((todo) => !todo.completed);
            default:
                return this.todos;
        }
    }

    addTodo() {
        const text = this.elements.todoInput.value.trim();
        if (!text || text.length > 200) return; // Added length validation

        const enteredDate = this.elements.dateInput.value;
        const dueDate = enteredDate
            ? new Date(enteredDate).toLocaleDateString()
            : new Date().toLocaleDateString();

        const todo = {
            id: Date.now(),
            text: this.sanitizeInput(text), // Added input sanitization
            completed: false,
            createdAt: dueDate,
        };

        this.todos.unshift(todo);
        this.elements.todoInput.value = "";
        this.elements.dateInput.value = "";
        this.saveTodos();
        this.render();

        this.elements.todoInput.focus();
    }

    sanitizeInput(input) {
        const div = document.createElement("div");
        div.textContent = input;
        return div.innerHTML;
    }

    toggleTodo(id) {
        this.todos = this.todos.map((todo) =>
            todo.id === id ? { ...todo, completed: !todo.completed } : todo
        );
        this.saveTodos();
        this.render();
    }

    deleteTodo(id) {
        this.todos = this.todos.filter((todo) => todo.id !== id);
        this.saveTodos();
        this.render();
    }

    deleteAllTodos() {
        if (this.todos.length === 0) return;
        if (confirm("Are you sure you want to delete all todos?")) {
            this.todos = [];
            this.saveTodos();
            this.render();
        }
    }

    saveTodos() {
        try {
            localStorage.setItem("todos", JSON.stringify(this.todos));
        } catch (error) {
            console.warn("Failed to save todos to localStorage:", error);
        }
    }

    render() {
        if (this.isRendering) return; // Prevent concurrent renders
        this.isRendering = true;

        requestAnimationFrame(() => {
            const filteredTodos = this.getFilteredTodos();

            if (filteredTodos.length === 0) {
                const emptyMessage =
                    this.currentFilter === "all"
                        ? "No task found"
                        : this.currentFilter === "completed"
                        ? "No completed tasks"
                        : "No pending tasks";

                this.elements.todoTable.style.display = "none";
                this.elements.emptyState.style.display = "block";
                this.elements.emptyState.textContent = emptyMessage;
                this.isRendering = false;
                return;
            }

            this.elements.todoTable.style.display = "table";
            this.elements.emptyState.style.display = "none";

            const fragment = document.createDocumentFragment();

            filteredTodos.forEach((todo) => {
                const row = document.createElement("tr");
                row.dataset.todoId = todo.id;
                row.innerHTML = `
          <td>
              <div class="todo-task ${todo.completed ? "completed" : ""}">${
                    todo.text
                }</div>
          </td>
          <td>
              <div class="todo-date">${todo.createdAt}</div>
          </td>
          <td>
              <span class="todo-status status-${
                  todo.completed ? "completed" : "pending"
              }">
                  ${todo.completed ? "Completed" : "Pending"}
              </span>
          </td>
          <td>
              <div class="todo-actions">
                  <button class="action-btn complete-btn" aria-label="${
                      todo.completed ? "Mark as pending" : "Mark as completed"
                  }">
                      ${todo.completed ? "↶" : "✓"}
                  </button>
                  <button class="action-btn delete-btn" aria-label="Delete task">
                      ✕
                  </button>
              </div>
          </td>
        `;
                fragment.appendChild(row);
            });

            this.elements.todoList.innerHTML = "";
            this.elements.todoList.appendChild(fragment);
            this.isRendering = false;
        });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    try {
        window.todoApp = new TodoApp();
    } catch (error) {
        console.error("Failed to initialize TodoApp:", error);
    }
});
