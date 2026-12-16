import {isArrayType} from '../types';
import {getTypeColor, scalar, type Scalar} from '../utils';

export class FloatingNodeConnector extends HTMLSpanElement {
    constructor() {
        super();
    }

    connectedCallback() {
        var parent: FloatingNodeInput | FloatingNodeOutput;
        if (this.parentElement instanceof FloatingNodeInput) {
            parent = this.parentElement as FloatingNodeInput
        } else if (this.parentElement instanceof FloatingNodeOutput) {
            parent = this.parentElement as FloatingNodeOutput
        } else {
            console.error("Wrong parent tag: ", this.parentElement?.tagName)
            return;
        }

        const type = parent.getAttribute("type") ?? "float32";
        const name = parent.getAttribute("name") ?? "";

        this.classList.add("glyphicon");

        if (type === "exec")
            this.classList.add("glyphicon-play")
        else if (isArrayType(type))
            this.classList.add("glyphicon-th")
        else
            this.classList.add("glyphicon-record")

        this.style.color = getTypeColor(type.split("[")[0]);
        this.title = parent.title || `${name} (${type})`;
    }
}

export class FloatingNodeInput extends HTMLElement {
    connector: FloatingNodeConnector | null = null;
    field: HTMLInputElement;

    constructor() {
        super();
        this.field = document.createElement("input");
    }

    connectedCallback() {
        if (this.contains(this.field) || this.connector !== null)
            return;

        const type = this.getAttribute("type") ?? "float32";
        const name = this.getAttribute("name") ?? "";
        const value = this.getAttribute("value") ?? "";

        if (!this.hasAttribute("constant")) {
            this.connector = new FloatingNodeConnector();
            this.appendChild(this.connector);
        }

        if (type === "exec") {
            this.appendChild(document.createTextNode(name));
            return;
        }

        const label = document.createElement("label");
        const input = this.field;

        input.name = name;
        input.value = value;
        input.setAttribute("aria-label", name);
        input.title = this.title || type;

        if (type === "string" || type === "wstring") {
            input.placeholder = name;
        } else {
            label.appendChild(document.createTextNode(name));

            if (isArrayType(type)) {
                input.placeholder = "[…]";
            } else if (type.includes("/")) {
                input.placeholder = "{…}";
            } else if (type === "bool") {
                input.type = "checkbox";
                input.checked = value === "true" || value === "1";
            } else if (type === "int64" || type === "uint64" || ["integer", "signed", "unsigned"].includes(type)) {
                input.inputMode = "numeric";
            } else {
                input.type = "number";
                input.step = (type.startsWith("float") || type === "number" || type === "decimal") ? "any" : "1";
            }
        }

        label.appendChild(input);
        this.appendChild(label);

        const validate = () => {
            try {
                void this.value;
                input.setCustomValidity("");
            } catch {
                input.setCustomValidity("Oczekiwano " + type);
            }
        }

        input.addEventListener("input", validate);
        validate();
    }

    get value(): Scalar | Scalar[] | undefined {
        const type = this.getAttribute("type") ?? "float32";
        const value = this.field.value;

        if (type === "bool")
            return this.field.checked;

        if (type === "string" || type === "wstring")
            return value;

        if (this.field.validity.badInput)
            throw new TypeError(type);

        if (value === "")
            return undefined;

        if (type === "array") {
            const array: unknown = JSON.parse(value);
            if (!Array.isArray(array))
                throw new TypeError(type);
            return array;
        }

        if (!type.includes("["))
            return scalar(type, type.includes("/") ? JSON.parse(value) : value);

        const items: unknown = JSON.parse(value);
        const base = type.split("[")[0];
        const size = type.slice(base.length + 1, -1);

        if (!Array.isArray(items))
            throw new TypeError(type);

        if (size.startsWith("<=")) {
            if (items.length > Number(size.slice(2)))
                throw new TypeError(type);
        } else if (size !== "" && items.length !== Number(size)) {
            throw new TypeError(type);
        }

        return items.map((item) => scalar(base, item));
    }
}

export class FloatingNodeOutput extends HTMLElement {
    connector: FloatingNodeConnector;

    constructor() {
        super();
        this.connector = new FloatingNodeConnector();
    }

    connectedCallback() {
        if (this.contains(this.connector))
            return;

        const name = this.getAttribute("name") ?? "";

        this.appendChild(document.createTextNode(name));
        this.appendChild(this.connector);
    }
}