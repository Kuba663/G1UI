export class TreeViewElement extends HTMLElement {
    constructor() {
        super();
        this.role = "tree";
    }
}

export class TreeNodeElement extends HTMLElement {
    static observedAttributes = ["open", "text"];

    constructor() {
        super();
        this.role = "treeitem";
    }

    connectedCallback() {
        if (this.querySelector(":scope > span[part=icon]") !== null)
            return;

        const open = this.hasAttribute("open")
        const text = this.getAttribute("text")
        const ico = this.getAttribute("icon")

        var ul: HTMLUListElement | null = null;

        const children = this.querySelectorAll(":scope > tree-node");

        for (const child of children) {
            if (!ul)
                ul = document.createElement("ul")

            ul.appendChild(child)
        }

        let icon = document.createElement("span")
        icon.part.add("icon")
        icon.classList.add("glyphicon", ico ?? (ul ? (open ? "glyphicon-collapse-down" : "glyphicon-expand") : "glyphicon-unchecked"))
        
        let label = document.createElement("span")
        label.part.add("label")
        label.innerText = text ?? "";

        this.appendChild(icon)
        this.appendChild(label)

        if (ul !== null) {
            this.appendChild(ul)
            icon.addEventListener("click", (ev) => {
                this.toggleAttribute("open")
            })
            label.addEventListener("click", (ev) => this.toggleAttribute("open"))
        }
    }

    attributeChangedCallback(name: string, _oldValue: string | null, newValue: string | null) {
        switch (name) {
            case "open":
                const icon = this.querySelector(":scope > span[part=icon]")
                icon?.classList.toggle("glyphicon-expand", newValue === null)
                icon?.classList.toggle("glyphicon-collapse-down", newValue !== null)
                break;
            case "text":
                const text = this.querySelector(":scope > span[part=label]")
                if (text !== null) 
                    text.innerHTML = newValue ?? ""
                break;
        }
    }
}