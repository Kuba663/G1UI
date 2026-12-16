export type Port = {name: string, type: string}

export class EditableField extends HTMLElement {
    field: HTMLInputElement | HTMLSelectElement;

    constructor() {
        super();
        this.field = document.createElement("input");
    }

    connectedCallback() {
        if (this.firstChild)
            return;

        if (this.hasAttribute("types")) {
            const select = document.createElement("select");
            for (const type of EditableTable.types)
                select.add(new Option(type, type));
            this.field = select;
        }

        this.field.required = true;
        this.field.value = this.getAttribute("value") ?? "";
        this.field.setAttribute("aria-label", this.hasAttribute("types") ? "Typ" : "Nazwa portu");
        this.appendChild(this.field);
    }
}

export class EditableTable extends HTMLElement {
    static types = new Set("exec bool number integer unsigned signed decimal string wstring byte char".split(" "));

    connectedCallback() {
        if (this.firstChild)
            return;

        this.innerHTML = `<header><strong></strong><button type="button"><span class="glyphicon glyphicon-plus" aria-hidden="true"></span> Dodaj</button></header>
            <div class="columns"><span>Nazwa</span><span>Typ</span></div><section></section>`;
        this.querySelector("strong")!.innerText = this.getAttribute("label")!;
        this.querySelector("button")!.onclick = () => this.add("", "float32");
        this.oninput = () => this.validate();
        this.reset();
    }

    reset() {
        this.querySelector("section")!.replaceChildren();
        this.add("exec", "exec");
    }

    add(name: string, type: string) {
        const row = document.createElement("div");
        row.innerHTML = `<editable-field></editable-field><editable-field types></editable-field>
            <button type="button" aria-label="Usuń port"><span class="glyphicon glyphicon-minus" aria-hidden="true"></span></button>`;
        row.children[0].setAttribute("value", name);
        row.children[1].setAttribute("value", type);
        this.querySelector("section")!.appendChild(row);
        row.querySelector("button")!.onclick = () => {
            row.remove();
            this.validate();
        };
        if (!name)
            row.querySelector("input")!.focus();
        this.validate();
    }

    validate() {
        const names = new Set<string>();
        const rows = this.querySelectorAll("section > div");
        const single = this.ports.filter(p => p.type === "exec").length === 1;
        for (const row of rows) {
            const name = row.querySelector("input")!;
            const type = row.querySelector("select")!;
            const key = name.value.trim().toLowerCase();
            name.setCustomValidity(!key ? "Podaj nazwę portu" : names.has(key) ? "Nazwa już istnieje" : "");
            names.add(key);
            type.disabled = row.querySelector("button")!.disabled = single && type.value === "exec";
        }
    }

    get ports(): Port[] {
        return Array.from(this.querySelectorAll("section > div"), row => ({
            name: row.querySelector("input")!.value.trim(),
            type: row.querySelector("select")!.value
        }));
    }
}
