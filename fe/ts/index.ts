import { FloatingElement } from './elements/element';
import { FloatingNodeConnector, FloatingNodeInput, FloatingNodeOutput } from './elements/params';
import { SearchResult, addToCategories, getCategories, searchInCategory, allFromCategory } from './search';
import './canvas';
import { EditableTable, EditableField } from './elements/table';
import { init, save, functions } from './sidebar';
import { TreeViewElement, TreeNodeElement } from './elements/tree';

customElements.define("floating-node", FloatingElement)
customElements.define("node-input", FloatingNodeInput)
customElements.define("node-output", FloatingNodeOutput)
customElements.define("node-connector", FloatingNodeConnector, {extends: "span"});
customElements.define("tree-view", TreeViewElement);
customElements.define("tree-node", TreeNodeElement);
customElements.define("editable-field", EditableField);
customElements.define("editable-table", EditableTable);

const dialog = document.querySelector("dialog#search") as HTMLDialogElement;

var selectedCategory: string = "all";

async function populateCategoryList(all: SearchResult[]) {
    const items = document.querySelector("ul#itemlist")
    if (items === null)
        return;
    items.innerHTML = "";
    for (const item of all) {
        const template = document.createElement("li");
        template.dataset.template = item.id;
        template.innerText = item.name;
        template.addEventListener("click", (ev) => {
            const workspace = document.querySelector(".workspace");
            if (workspace === null)
                return;
            const node = document.createElement("floating-node");
            node.setAttribute("title", item.name);
            node.setAttribute("template", item.id);
            node.setAttribute("canvas", "c");
            const offset = 30 + workspace.querySelectorAll("floating-node").length % 8 * 30;
            node.style.left = workspace.scrollLeft + offset + "px";
            node.style.top = workspace.scrollTop + offset + "px";
            workspace.appendChild(node);
            save();
            dialog.close();
        })
        items.appendChild(template);
    }
}

fetch("/G1-templates.html").then(response => {
    return response.text().then(text => {
        new DOMParser().parseFromString(text, "text/html").querySelectorAll("template").forEach((template, _key, _parent) => {
            document.body.appendChild(template);
            addToCategories(template);
            for (const port of template.content.querySelectorAll("[type]"))
                EditableTable.types.add(port.getAttribute("type")!);
        });
    })
}).then(() => {
    init();
    document.querySelector("#addNode")?.addEventListener("click", openSearch);
    ["Funkcje", ...getCategories()].forEach((value, _key, _parent) => {
        const li = document.createElement("li");
        
        li.id = value;
        li.innerText = value;
        li.addEventListener("click", (ev) => {
            selectedCategory = value
            const all = value === "Funkcje" ? functions() : allFromCategory(value)
            if (all === null)
                return;
            populateCategoryList(value === "all" ? [...functions(), ...all] : all);
        });
        document.querySelector("ul#catlist")?.appendChild(li);
    });
});

document.querySelector(".dialogClose")?.addEventListener("click", (ev) => {
    dialog.close();
})

function openSearch() {
    selectedCategory = "all";
    form.reset();
    populateCategoryList([...functions(), ...allFromCategory("all") ?? []]);
    dialog.showModal();
}

document.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key == " ") {
        ev.preventDefault();
        if (!document.querySelector("dialog[open]"))
            openSearch();
    }
})

const form = document.querySelector("form#find-template") as HTMLFormElement;

form.addEventListener("submit", (ev) => {
    ev.preventDefault();

    const input = form.querySelector("input[type=search]") as HTMLInputElement;

    const results = searchInCategory(selectedCategory, input.value) ?? [];
    if (selectedCategory === "Funkcje" || selectedCategory === "all")
        results.push(...functions().filter(item => item.name.toLowerCase().includes(input.value.toLowerCase())));
    populateCategoryList(results);
});