import { FloatingElement } from "./elements/element";
import { FloatingNodeInput, FloatingNodeOutput } from './elements/params'

export type Workspace = {
    links: Map<FloatingNodeInput, FloatingNodeOutput>
    objects: FloatingElement[]
    inputs: Map<string,string> | null
    outputs: Map<string,string> | null
    name?: string
    saved?: Snapshot
    isFunction: boolean
}

export type Project = {
    open?: boolean
    main: Workspace
    functions: Workspace[]
}

type Current = {
    project: Project
    workspace: Workspace
}

var example: Project = {
    main: {
        links: new Map<FloatingNodeInput, FloatingNodeOutput>(),
        objects: [],
        inputs: null,
        outputs: null,
        isFunction: false
    }, 
    functions: []
}

export var projects: Map<string, Project> = new Map<string, Project>()
projects.set("Example", example)
export var curr: Current = {project: example as Project, workspace: example.main}

export type Snapshot = {
    objects: {template: string, x: number, y: number, values: (string | boolean)[]}[]
    links: number[][]
    x: number
    y: number
}

export function newWorkspace(name: string, inputs: Map<string,string> | null = null, outputs: Map<string,string> | null = null): Workspace {
    return {name, inputs, outputs, objects: [], links: new Map(), isFunction: inputs !== null};
}
