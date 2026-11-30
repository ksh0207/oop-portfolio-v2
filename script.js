class Project {
    #title;
    #description;
    #tags;
    #status;
    #favorite;

    constructor(title, description, tags, status = "Planned") {
        if (title.trim() === "") {
            throw new Error("Project title cannot be empty.");
        }

        this.#title = title.trim();
        this.#description = description;
        this.#tags = [...tags];
        this.#favorite = false;

        this.setStatus(status);
    }

    get title() {
        return this.#title;
    }

    get description() {
        return this.#description;
    }

    get tags() {
        return [...this.#tags];
    }

    get status() {
        return this.#status;
    }

    get favorite() {
        return this.#favorite;
    }

    setStatus(status) {
        const statuses = ["Planned", "In Progress", "Completed"];

        if (!statuses.includes(status)) {
            throw new Error("Invalid project status.");
        }

        this.#status = status;
    }

    changeStatus() {
        const statuses = ["Planned", "In Progress", "Completed"];
        const index = statuses.indexOf(this.#status);

        this.setStatus(statuses[(index + 1) % statuses.length]);
    }

    toggleFavorite() {
        this.#favorite = !this.#favorite;
    }

    matchesKeyword(keyword) {
        const text = this.#title + " " + this.#description;
        return text.toLowerCase().includes(keyword.toLowerCase());
    }

    hasTag(tag) {
        return tag === "All" || this.#tags.includes(tag);
    }
}


class ProjectStorage {
    #key;

    constructor() {
        this.#key = "portfolio-project-states";
    }

    save(projects) {
        const data = projects.map(project => ({
            title: project.title,
            status: project.status,
            favorite: project.favorite
        }));

        try {
            localStorage.setItem(this.#key, JSON.stringify(data));
        } catch (error) {
            console.warn("Failed to save project states.", error);
        }
    }

    load() {
        try {
            const data = JSON.parse(localStorage.getItem(this.#key));

            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.warn("Failed to load project states.", error);
            return [];
        }
    }
}


class ProjectManager {
    #projects;
    #storage;

    constructor() {
        this.#projects = [];
        this.#storage = new ProjectStorage();

        this.keyword = "";
        this.selectedTag = "All";
        this.favoriteOnly = false;
    }

    addProject(project) {
        if (!(project instanceof Project)) {
            throw new Error("Only Project objects can be added.");
        }

        this.#projects.push(project);
    }

    filterProjects() {
        return this.#projects.filter(project =>
            project.matchesKeyword(this.keyword.trim()) &&
            project.hasTag(this.selectedTag) &&
            (!this.favoriteOnly || project.favorite)
        );
    }

    changeProjectStatus(project) {
        project.changeStatus();
        this.saveProjects();
    }

    toggleProjectFavorite(project) {
        project.toggleFavorite();
        this.saveProjects();
    }

    saveProjects() {
        this.#storage.save(this.#projects);
    }

    restoreProjects() {
        const savedData = this.#storage.load();

        this.#projects.forEach(project => {
            const saved = savedData.find(data =>
                data && data.title === project.title
            );

            if (saved) {
                if (["Planned", "In Progress", "Completed"]
                    .includes(saved.status)) {
                    project.setStatus(saved.status);
                }

                if (saved.favorite === true && !project.favorite) {
                    project.toggleFavorite();
                }
            }
        });
    }

    reset() {
        this.keyword = "";
        this.selectedTag = "All";
        this.favoriteOnly = false;
    }
}


class ProjectView {
    constructor(manager) {
        this.manager = manager;
        this.container = document.getElementById("project-list");
        this.searchInput = document.getElementById("project-search");
        this.tagFilter = document.getElementById("tag-filter");
        this.resetButton = document.getElementById("reset-button");
        this.resultCount = document.getElementById("result-count");
        this.favoriteFilter = document.getElementById("favorite-filter");
    }

    render() {
        const projects = this.manager.filterProjects();

        this.container.innerHTML = "";
        this.resultCount.textContent =
            projects.length + " project(s) found";

        if (projects.length === 0) {
            this.container.textContent = "No projects found.";
            return;
        }

        projects.forEach(project => {
            const card = document.createElement("div");
            card.className = "project";

            const title = document.createElement("h3");
            title.textContent = project.title;

            const description = document.createElement("p");
            description.textContent = project.description;

            const tags = document.createElement("p");
            tags.className = "project-tags";
            tags.textContent = project.tags.join(" | ");

            const actions = document.createElement("div");
            actions.className = "project-actions";

            const status = document.createElement("span");
            status.className = "project-status";
            status.textContent = project.status;

            if (project.status === "Planned") {
                status.classList.add("planned");
            } else if (project.status === "In Progress") {
                status.classList.add("in-progress");
            } else {
                status.classList.add("completed");
            }

            const statusButton = document.createElement("button");
            statusButton.type = "button";
            statusButton.className = "status-button";
            statusButton.textContent = "Change Status";

            statusButton.addEventListener("click", () => {
                this.manager.changeProjectStatus(project);
                this.render();
            });

            const favoriteButton = document.createElement("button");
            favoriteButton.type = "button";
            favoriteButton.className = "favorite-button";

            favoriteButton.textContent =
                project.favorite ? "★ Favorite" : "☆ Favorite";

            favoriteButton.setAttribute(
                "aria-pressed", String(project.favorite)
            );

            if (project.favorite) {
                favoriteButton.classList.add("active");
            }

            favoriteButton.addEventListener("click", () => {
                this.manager.toggleProjectFavorite(project);
                this.render();
            });

            actions.appendChild(status);
            actions.appendChild(statusButton);
            actions.appendChild(favoriteButton);

            card.appendChild(title);
            card.appendChild(description);
            card.appendChild(tags);
            card.appendChild(actions);

            this.container.appendChild(card);
        });
    }

    bindEvents() {
        this.searchInput.addEventListener("input", () => {
            this.manager.keyword = this.searchInput.value;
            this.render();
        });

        this.tagFilter.addEventListener("change", () => {
            this.manager.selectedTag = this.tagFilter.value;
            this.render();
        });

        this.favoriteFilter.addEventListener("change", () => {
            this.manager.favoriteOnly = this.favoriteFilter.checked;
            this.render();
        });

        this.resetButton.addEventListener("click", () => {
            this.manager.reset();

            this.searchInput.value = "";
            this.tagFilter.value = "All";
            this.favoriteFilter.checked = false;

            this.render();
        });
    }
}


const manager = new ProjectManager();

manager.addProject(new Project(
    "01. Algorithm Programming",
    "자료구조와 알고리즘을 학습하며 다양한 문제 해결 방법을 구현하고 알고리즘의 시간복잡도를 분석했습니다.",
    ["Python", "Algorithm"],
    "In Progress"
));

manager.addProject(new Project(
    "02. Web Programming",
    "HTML, CSS, JavaScript를 활용하여 웹페이지를 제작하고 웹 개발의 기본 구조를 학습했습니다.",
    ["HTML", "CSS", "JavaScript"],
    "In Progress"
));

manager.addProject(new Project(
    "03. Object-Oriented Programming",
    "객체지향 설계 원칙을 학습하고 클래스와 객체를 활용한 프로그램 구현 능력을 키우고 있습니다.",
    ["OOP"],
    "In Progress"
));

manager.restoreProjects();

const view = new ProjectView(manager);

view.bindEvents();
view.render();