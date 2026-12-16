import {FloatingNodeConnector, FloatingNodeInput, FloatingNodeOutput} from './elements/params';
import {canConnect} from './types';
import { curr } from './project';

export const canvas = document.createElement("canvas")
canvas.width = window.innerWidth || 1024
canvas.height = window.innerHeight || 1024
document.querySelector(".workspace")?.appendChild(canvas)
const ctx = canvas.getContext("2d");

window.addEventListener("resize", (ev) => {
    canvas.width = Math.max(canvas.width, window.innerWidth || 1024)
    canvas.height = Math.max(canvas.height, window.innerHeight || 1024)
});

var connector: FloatingNodeConnector | null = null;
var pointerID: number | null = null;
var mouse = new DOMPoint();

export function connect(output: FloatingNodeOutput, input: FloatingNodeInput) {
    const inputType = input.getAttribute("type") ?? "float32";
    const outputType = output.getAttribute("type") ?? "float32";

    if (input.connector === null || !canConnect(outputType, inputType))
        return false;

    if (outputType === "exec") {
        curr.workspace.links.forEach((source, target) => {
            if (source === output && target !== input)
                unlink(target);
        });
    }

    curr.workspace.links.set(input, output);
    input.field.disabled = true;
    return true;
}

export function unlink(input: FloatingNodeInput) {
    curr.workspace.links.delete(input);
    input.field.disabled = false;
}

function getConnector(event: PointerEvent): FloatingNodeConnector | null {
    const element = document.elementFromPoint(event.clientX, event.clientY);

    if (element === null || element.shadowRoot === null)
        return null;

    const target = element.shadowRoot.elementFromPoint(event.clientX, event.clientY);

    if (target instanceof FloatingNodeConnector)
        return target;

    return null;
}

document.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || connector !== null)
        return;

    const target = getConnector(event);

    if (target === null)
        return;

    if (event.altKey && target.parentElement instanceof FloatingNodeInput) {
        unlink(target.parentElement);
        return;
    }

    canvas.setPointerCapture(event.pointerId);
    connector = target;
    pointerID = event.pointerId;
    mouse = new DOMPoint(event.clientX, event.clientY);
});

canvas.addEventListener("pointermove", (event) => {
    if (event.pointerId === pointerID) {
        mouse.x = event.clientX;
        mouse.y = event.clientY;
    }
});

canvas.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pointerID || connector === null)
        return;

    const start = connector.parentElement;
    const end = getConnector(event)?.parentElement;

    if (start instanceof FloatingNodeOutput && end instanceof FloatingNodeInput)
        connect(start, end);
    else if (start instanceof FloatingNodeInput && end instanceof FloatingNodeOutput)
        connect(end, start);

    stop(event);
});

function stop(event: PointerEvent) {
    if (event.pointerId === pointerID) {
        connector = null;
        pointerID = null;
    }
}

canvas.addEventListener("pointercancel", stop);
canvas.addEventListener("lostpointercapture", stop);

function center(element: FloatingNodeConnector) {
    const rect = element.getBoundingClientRect();
    return new DOMPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function drawConnection(start: DOMPoint, end: DOMPoint, color: string) {
    if (ctx === null)
        return;

    const distance = Math.max(40, Math.abs(end.x - start.x) / 2);

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.bezierCurveTo(start.x + distance, start.y, end.x - distance, end.y, end.x, end.y);
    ctx.strokeStyle = color;
    ctx.stroke();
}

function draw() {
    if (ctx === null)
        return;

    const rect = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio;
    const width = Math.round(rect.width * scale);
    const height = Math.round(rect.height * scale);

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }

    ctx.setTransform(scale, 0, 0, scale, -rect.left * scale, -rect.top * scale);
    ctx.clearRect(rect.left, rect.top, rect.width, rect.height);
    ctx.lineWidth = 2;

    curr.workspace.links.forEach((output, input) => {
        if (!output.isConnected || !input.isConnected || input.connector === null) {
            unlink(input);
            return;
        }

        drawConnection(center(output.connector), center(input.connector), output.connector.style.color);
    });

    if (connector !== null) {
        if (connector.parentElement instanceof FloatingNodeInput)
            drawConnection(mouse, center(connector), connector.style.color);
        else
            drawConnection(center(connector), mouse, connector.style.color);
    }

    requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
