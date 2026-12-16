const parent = new Map<string, string>([
    ["integer", "number"], ["decimal", "number"],
    ["unsigned", "integer"], ["signed", "integer"],
    ["bool", "unsigned"], ["byte", "unsigned"], ["char", "unsigned"],
    ["float32", "decimal"], ["float64", "decimal"]
]);

for (const bits of [8, 16, 32, 64]) {
    parent.set("uint" + bits, "unsigned");
    parent.set("int" + bits, "signed");
}

const arrayType = /^([^\[\]]+)\[((?:<=)?\d+)?\]$/;

export function isArrayType(type: string): boolean {
    return type === "array" || arrayType.test(type);
}

// Kierunek ma znaczenie. Pierwszy argument to wyjście, drugi to wejście.
export function canConnect(output: string, input: string): boolean {
    if (output === input)
        return true;

    if (input === "array")
        return isArrayType(output);

    const source = arrayType.exec(output);
    const target = arrayType.exec(input);

    if (source && target) {
        const size = source[2];
        const expected = target[2];

        if (expected && expected.startsWith("<=")) {
            if (!size || Number(size.replace("<=", "")) > Number(expected.slice(2)))
                return false;
        } else if (expected && expected !== size) {
            return false;
        }

        return canConnect(source[1], target[1]);
    }

    while (parent.has(output)) {
        output = parent.get(output)!;
        if (output === input)
            return true;
    }

    return false;
}
