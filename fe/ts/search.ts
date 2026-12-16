type Template = {
    title: string;
    category: string | null;
    id: string;
}

export type SearchResult = {
    id: string;
    name: string;
}

const TemplateCategories: Map<string, Template[]> = new Map<string, Template[]>();

export function addToCategories(element: HTMLTemplateElement) {
    const data: Template = {
        id: element.id,
        category: (element.dataset.category as string) ?? null,
        title: element.dataset.title as string
    }
    if (data.category !== null && data.category !== '') {
        if (!TemplateCategories.has(data.category)) {
            TemplateCategories.set(data.category, [data]);
        } else {
            TemplateCategories.get(data.category)?.push(data)
        }
    }
    if (!TemplateCategories.has("all"))
        TemplateCategories.set("all", [data]);
    else
        TemplateCategories.get("all")?.push(data);
}

export function getCategories(): string[] {
    var res: string[] = []
    for (var cat of TemplateCategories.keys()) {
        res.push(cat)
    }
    return res
}

export function searchInCategory(category: string, query: string): SearchResult[] | null {
    if (!TemplateCategories.has(category))
        return null;
    var res: SearchResult[] = [];
    for (var item of TemplateCategories.get(category) as Template[]) {
        if (item.title.toLowerCase().includes(query.toLowerCase()))
            res.push({id: item.id, name: item.title});
    }
    return res.length > 0 ? res : null;
}

export function allFromCategory(category: string): SearchResult[] | null {
    if (!TemplateCategories.has(category))
        return null;
    return TemplateCategories.get(category)?.map<SearchResult>((v, _idx, _arr) => {
        return {id: v.id, name: v.title};
    }) ?? null;
}