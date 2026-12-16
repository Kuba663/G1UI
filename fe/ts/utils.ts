export function clamp(v: number, min: number, max: number): number {
    return Math.max(min, Math.min(v, max));
}
export const glyphicons = new CSSStyleSheet();
glyphicons.replaceSync(String.raw`
    .glyphicon { font-family:'Glyphicons Halflings'; font-style:normal }
    .glyphicon-th::before { content:"\e011" }
    .glyphicon-record::before { content:"\e165" }
    .glyphicon-play::before { content:"\e072" }
    .glyphicon-scale::before { content:"\e230" }
`);
export const elementStyle: CSSStyleSheet = loadStyleSheet("element-style");

export function loadStyleSheet(id: string): CSSStyleSheet {
    const link = document.querySelector(`link#${id}`) as HTMLLinkElement;
    const stylesheet = new CSSStyleSheet();
    fetch(link.href).then(response => {
        if (!response.ok)
            throw new Error(`Cannot load stylesheet: ${link.href}`);
        response.text().then(text => stylesheet.replace(text))
    });

    return stylesheet;
}

const colors: Record<string, string> = {
    bool: "#c62828",
    byte: "#725344",
    char: "#a34279",
    string: "#b620be",
    wstring: "#7937c5",
    int8: "#005a86",
    int16: "#147fbd",
    int32: "#2340d9",
    int64: "#492790",
    uint8: "#007875",
    uint16: "#148d9c",
    uint32: "#4b7410",
    uint64: "#235332",
    float32: "#009344",
    float64: "#bd6400",
    exec: "#000000",
    array: "#576778", 
    number: "#187877",
    integer: "#2564ac", 
    decimal: "#168634", 
    signed: "#5745ac", 
    unsigned: "#028895",
};

export function getTypeColor(type: string) {
    if (!Object.prototype.hasOwnProperty.call(colors, type))
        colors[type] = `hsl(${Object.keys(colors).length * 137.508} 70% 38%)`;

    return colors[type];
}

export type Scalar = number | bigint | boolean | string | Record<string, unknown>;

export function scalar(type: string, value: unknown): Scalar {
    if (["number", "decimal", "integer", "signed", "unsigned"].includes(type)) {
        if (typeof value === "boolean" && type !== "decimal" && type !== "signed")
            return value;
        if (typeof value !== "string" && typeof value !== "number")
            throw new TypeError(type);

        const text = String(value).trim();
        if (type === "decimal" || (type === "number" && !/^[+-]?\d+$/.test(text))) {
            if (!text || !Number.isFinite(Number(text)))
                throw new TypeError(type);
            return Number(text);
        }
        if (!/^[+-]?\d+$/.test(text) || (typeof value === "number" && !Number.isSafeInteger(value)))
            throw new TypeError(type);

        const n = BigInt(text);
        const min = type === "unsigned" ? 0n : -(2n ** 63n);
        const max = type === "signed" ? 2n ** 63n : 2n ** 64n;
        if (n < min || n >= max)
            throw new TypeError(type);
        return Number.isSafeInteger(Number(n)) ? Number(n) : n;
    }

    if (type.includes("/") && value && typeof value === "object" && !Array.isArray(value))
        return value as Record<string, unknown>;
    if (type === "bool" && typeof value === "boolean") return value;
    if (/^w?string$/.test(type) && typeof value === "string") return value;
    if (type === "byte" || type === "char") type = "uint8";
    if (typeof value === "number" || (typeof value === "string" && value.trim())) {
        if (/^float(32|64)$/.test(type) && Number.isFinite(type === "float32" ? Math.fround(+value) : +value))
            return +value;
        const int = /^(u?)int(8|16|32|64)$/.exec(type);
        if (
            int &&
            /^-?\d+$/.test(String(value)) &&
            (typeof value === "string" || Number.isSafeInteger(value))
        ) {
            const n = BigInt(value),
                limit = 2n ** BigInt(+int[2] - (int[1] ? 0 : 1));
            if (n >= (int[1] ? 0n : -limit) && n < limit) return int[2] === "64" ? n : Number(n);
        }
    }
    throw new TypeError(type);
}
