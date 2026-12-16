import { curr, projects, newWorkspace, Project, Workspace, Snapshot } from './project';
import { FloatingElement } from './elements/element';
import { FloatingNodeInput, FloatingNodeOutput } from './elements/params';
import { TreeNodeElement } from './elements/tree';
import { EditableTable, Port } from './elements/table';

const sidebar = document.querySelector("#sidebar") as HTMLElement;
const area = document.querySelector(".workspace") as HTMLElement;
const toggle = document.querySelector("#toggle") as HTMLButtonElement;
const addReturn = document.querySelector("#addReturn") as HTMLButtonElement;
const key = "g1.projects.v1";
var ready = false;

type Saved = Snapshot & {name: string, inputs: Port[], outputs: Port[]};
type State = {active: number, open: boolean, projects: {name: string, open: boolean, active: number, spaces: Saved[]}[]};

function ports(workspace: Workspace) {
    const inputs: FloatingNodeInput[] = [];
    const outputs: FloatingNodeOutput[] = [];
    for (const node of workspace.objects) {
        inputs.push(...node.shadowRoot!.querySelectorAll<FloatingNodeInput>("node-input"));
        outputs.push(...node.shadowRoot!.querySelectorAll<FloatingNodeOutput>("node-output"));
    }
    return {inputs, outputs};
}

function fields(data: Map<string,string> | null) {
    return Array.from(data ?? [], ([name, type]) => ({name, type}));
}

export function save() {
    if (!ready)
        return;

    const workspace = curr.workspace;
    workspace.objects = Array.from(area.querySelectorAll<FloatingElement>("floating-node"));
    const {inputs, outputs} = ports(workspace);
    const links: number[][] = [];
    workspace.links.forEach((output, input) => {
        if (input.isConnected && output.isConnected)
            links.push([inputs.indexOf(input), outputs.indexOf(output)]);
    });

    const objects = workspace.objects.map(node => {
        const values = Array.from(node.shadowRoot!.querySelectorAll("input"), input =>
            input.type === "checkbox" ? input.checked : input.value);
        return {template: node.getAttribute("template")!, x: node.offsetLeft, y: node.offsetTop, values};
    });
    workspace.saved = {objects, links, x: area.scrollLeft, y: area.scrollTop};

    const state: State = {active: Array.from(projects.values()).indexOf(curr.project),
        open: sidebar.classList.contains("open"), projects: []};
    projects.forEach((project, name) => {
        const spaces = [project.main, ...project.functions].map(w => ({
            objects: [], links: [], x: 0, y: 0, ...w.saved,
            name: w.name ?? "Główny", inputs: fields(w.inputs), outputs: fields(w.outputs)
        }));
        state.projects.push({name, spaces, open: project.open ?? true, active: project.functions.indexOf(workspace) + 1});
    });
    try {
        localStorage.setItem(key, JSON.stringify(state));
    } catch {
        toggle.title = "Błąd zapisu localStorage";
        toggle.style.background = "crimson";
    }
}

export function functions() {
    return curr.project.functions.map((fn, i) => ({id: "function-" + (i + 1), name: fn.name!}));
}

function template(id: string, title: string, inputs: Map<string,string> | null, outputs: Map<string,string> | null) {
    const tpl = document.createElement("template");
    tpl.id = id;
    tpl.dataset.title = title;
    tpl.dataset.transformative = "";
    tpl.dataset.custom = "";
    for (const list of [inputs, outputs]) {
        list?.forEach((type, name) => {
            const port = document.createElement(list === inputs ? "node-input" : "node-output");
            port.setAttribute("name", name);
            port.setAttribute("type", type);
            tpl.content.appendChild(port);
        });
    }
    document.body.appendChild(tpl);
}

function add(id: string, x: number, y: number) {
    const node = new FloatingElement();
    node.title = document.getElementById(id)!.dataset.title!;
    node.setAttribute("template", id);
    node.style.left = x + "px";
    node.style.top = y + "px";
    area.appendChild(node);
    curr.workspace.objects.push(node);
    return node;
}

function show(project: Project, workspace: Workspace) {
    save();
    ready = false;
    curr.workspace.objects.forEach(node => node.remove());
    curr.workspace.objects = [];
    curr.workspace.links.clear();
    curr.project = project;
    curr.workspace = workspace;

    document.querySelectorAll("template[data-custom]").forEach(t => t.remove());
    project.functions.forEach((fn, i) => template("function-" + (i + 1), fn.name!, fn.inputs, fn.outputs));
    addReturn.disabled = !workspace.isFunction;
    if (workspace.isFunction) {
        template("entry", "Wejścia", null, workspace.inputs);
        template("return", "Wyjścia", workspace.outputs, null);
        if (!workspace.saved) {
            add("entry", 36, 60);
            add("return", Math.max(360, area.clientWidth - 350), 60);
        }
    }

    const saved = workspace.saved;
    if (saved) {
        for (const obj of saved.objects) {
            const node = add(obj.template, obj.x, obj.y);
            node.shadowRoot!.querySelectorAll("input").forEach((input, i) => {
                const value = obj.values[i];
                if (typeof value === "boolean")
                    input.checked = value;
                else if (value !== undefined)
                    input.value = value;
                input.dispatchEvent(new Event("input"));
            });
        }
        const {inputs, outputs} = ports(workspace);
        for (const [i, o] of saved.links) {
            workspace.links.set(inputs[i], outputs[o]);
            inputs[i].field.disabled = true;
        }
    }
    area.scrollTo(saved?.x ?? 0, saved?.y ?? 0);
    tree();
    ready = true;
    save();
}

function tree() {
    const view = sidebar.querySelector("tree-view")!;
    view.replaceChildren();
    projects.forEach((project, name) => {
        const root = new TreeNodeElement();
        root.setAttribute("text", name);
        root.toggleAttribute("open", project.open ?? true);
        root.addEventListener("click", (ev) => {
            const target = ev.target as HTMLElement;
            if (target.closest("tree-node") !== root)
                return;
            if (target.part.contains("icon")) {
                project.open = root.hasAttribute("open");
                save();
            } else {
                project.open = true;
                show(project, project.main);
            }
        });
        for (const workspace of [project.main, ...project.functions]) {
            const node = new TreeNodeElement();
            node.setAttribute("text", workspace.name ?? "Główny");
            node.setAttribute("icon", workspace.isFunction ? "glyphicon-console" : "glyphicon-home");
            node.setAttribute("aria-selected", String(workspace === curr.workspace));
            node.addEventListener("click", () => show(project, workspace));
            root.appendChild(node);
        }
        view.appendChild(root);
    });
}

function panel(open: boolean) {
    sidebar.classList.toggle("open", open);
    area.classList.toggle("shifted", open);
    toggle.setAttribute("aria-expanded", String(open));
}

function params(ports: Port[]) {
    return new Map(ports.map(port => [port.name, port.type]));
}

export function init() {
    const saved = localStorage.getItem(key);
    if (saved) {
        const state: State = JSON.parse(saved);
        projects.clear();
        for (const p of state.projects) {
            const spaces = p.spaces.map((s, i) => {
                const w = i ? newWorkspace(s.name, params(s.inputs), params(s.outputs)) : newWorkspace(s.name);
                w.saved = s;
                return w;
            });
            projects.set(p.name, {main: spaces[0], functions: spaces.slice(1), open: p.open});
        }
        panel(state.open);
        const project = Array.from(projects.values())[state.active];
        show(project, [project.main, ...project.functions][state.projects[state.active].active]);
    } else {
        show(curr.project, curr.workspace);
    }

    toggle.addEventListener("click", () => {
        panel(!sidebar.classList.contains("open"));
        save();
    });
    addReturn.addEventListener("click", () => {
        const count = area.querySelectorAll('[template="return"]').length;
        add("return", area.scrollLeft + Math.max(360, area.clientWidth - 350), area.scrollTop + 60 + (count % 5) * 120);
        save();
    });

    const dialog = document.querySelector("dialog#create") as HTMLDialogElement;
    const form = dialog.querySelector("form")!;
    const input = form.querySelector("input")!;
    const tables = form.querySelector("fieldset")!;
    const [inputs, outputs] = form.querySelectorAll<EditableTable>("editable-table");

    function open(isFunction: boolean) {
        tables.hidden = tables.disabled = !isFunction;
        dialog.querySelector("h4")!.innerText = isFunction ? "Nowa funkcja" : "Nowy projekt";
        input.value = "";
        input.setCustomValidity("");
        inputs.reset();
        outputs.reset();
        dialog.showModal();
    }

    sidebar.querySelector("#newProject")!.addEventListener("click", () => open(false));
    sidebar.querySelector("#newFunction")!.addEventListener("click", () => open(true));
    form.querySelector("footer button")!.addEventListener("click", () => dialog.close());
    input.addEventListener("input", () => input.setCustomValidity(""));
    form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const name = input.value.trim();
        const names = tables.disabled ? Array.from(projects.keys()) : ["Główny", ...functions().map(fn => fn.name)];
        if (!name || names.some(n => n.toLowerCase() === name.toLowerCase())) {
            input.setCustomValidity(name ? "Ta nazwa już istnieje" : "Podaj nazwę");
            input.reportValidity();
            return;
        }

        if (tables.disabled) {
            const project: Project = {main: newWorkspace("Główny"), functions: []};
            projects.set(name, project);
            show(project, project.main);
        } else {
            const fn = newWorkspace(name, params(inputs.ports), params(outputs.ports));
            curr.project.functions.push(fn);
            curr.project.open = true;
            show(curr.project, fn);
        }
        dialog.close();
    });

    for (const event of ["pointerup", "pointercancel", "input", "change", "scrollend"])
        area.addEventListener(event, save);
    window.addEventListener("pagehide", save);
}
