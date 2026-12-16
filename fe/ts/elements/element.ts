import {clamp, glyphicons, elementStyle} from '../utils';
import { canvas } from '../canvas';

export class FloatingElement extends HTMLElement {
    constructor() {
        super();
    }

    connectedCallback() {
        if (this.shadowRoot !== null)
            return;

        const workspace = document.querySelector(".workspace");
        const shadow = this.attachShadow({mode: "open"});

        shadow.adoptedStyleSheets = [glyphicons, elementStyle];

        const title = this.getAttribute("title");
        const template = this.getAttribute("template");
        const glyph = this.getAttribute("glyph");

        var header : HTMLElement | null = null;

        if (title !== null) {
            header = document.createElement("span")
            if (glyph !== null) {
                const icon = document.createElement("span")
                icon.classList.add("glyphicon", `glyphicon-${glyph}`)
                header.appendChild(icon)
            }
            header.appendChild(document.createTextNode(title))
            header.part.add("header")
            shadow.appendChild(header)
            shadow.appendChild(document.createElement("hr"))
        }

        var body : HTMLElement | null = null;

        if (template !== null) {
            const tpl = document.querySelector(`template#${template}`) as HTMLTemplateElement;
            const content = tpl.content.cloneNode(true);

            if (!tpl.hasAttribute("data-transformative")) {
                this.createExec(true, content);
                this.createExec(false, content);
            }

            body = document.createElement("form");
            body.part.add("body")
            body.addEventListener("submit", (ev) => ev.preventDefault());
            body.appendChild(content);

            const inputs = body.querySelectorAll("node-input");
            const outputs = body.querySelectorAll("node-output"); 

            const inParams = this.moveChildren(inputs, "inputs");
            const outParams = this.moveChildren(outputs, "outputs");

            body.appendChild(inParams);
            body.appendChild(outParams);

            shadow.appendChild(body);
        }

        const handle = header === null ? this : header;

        const element = this;

        handle.addEventListener("pointerdown", (event) => {
            if (event.button !== 0)
                return;
            if (event.altKey) {
                if (template === "entry" || (template === "return" &&
                    workspace?.querySelectorAll('floating-node[template="return"]').length === 1))
                    return;
                workspace?.removeChild(element);
                return;
            }
        
            handle.setPointerCapture(event.pointerId);
        
            const startX = event.clientX;
            const startY = event.clientY;
        
            const initialX = element.offsetLeft;
            const initialY = element.offsetTop;
        
            function move(event: PointerEvent) {
                let x = initialX + event.clientX - startX;
                let y = initialY + event.clientY - startY;
        
                if (canvas !== null) {
                    const minX = canvas.offsetLeft;
                    const minY = canvas.offsetTop;
        
                    const maxX = minX + canvas.offsetWidth - element.offsetWidth;
                    const maxY = minY + canvas.offsetHeight - element.offsetHeight;
        
                    x = clamp(x,minX,maxX);
                    y = clamp(y,minY,maxY);
                }
        
                element.style.left = `${x}px`;
                element.style.top = `${y}px`;
            }
        
            function stop() {
                handle.removeEventListener("pointermove", move);
                handle.removeEventListener("pointerup", stop);
                handle.removeEventListener("pointercancel", stop);
                handle.removeEventListener("lostpointercapture", stop);
            }
        
            handle.addEventListener("pointermove", move);
            handle.addEventListener("pointerup", stop);
            handle.addEventListener("pointercancel", stop);
            handle.addEventListener("lostpointercapture", stop);
        });
    }

    private moveChildren(children: NodeListOf<Element>, cls: string): HTMLDivElement {
        const column = document.createElement("div");
        column.classList.add(cls);
        column.append(...children);
        return column;
    }

    private createExec(inOut: boolean, set: Node) {
        const exec = document.createElement(`node-${inOut ? "input" : "output"}`);
        exec.setAttribute("name", inOut ? "previous" : "next")
        exec.setAttribute("type", "exec")
        if (set.firstChild !== null)
            set.insertBefore(exec, set.firstChild)
        else
            set.appendChild(exec)
    }

}