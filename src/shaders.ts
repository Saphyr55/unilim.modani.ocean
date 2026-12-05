const includeRegex = /^\s*#include\s+["<](.*?)[">]\s*$/gm;

export const loadShader = async (url: string, stack: string[] = []): Promise<string> => {
    const absoluteUrl = new URL(url, window.location.href).href;

    if (stack.includes(absoluteUrl)) {
        throw new Error(`Circular shader include: ${[...stack, absoluteUrl].join(" -> ")}`);
    }

    const response = await fetch(absoluteUrl);

    if (!response.ok) {
        throw new Error(`Failed to load shader: ${absoluteUrl}`);
    }

    const source = await response.text();

    const nextStack = [...stack, absoluteUrl];

    const matches = [...source.matchAll(includeRegex)];

    let result = source;

    for (const match of matches) {
        const includePath = match[1];
        const includeUrl = new URL(includePath, absoluteUrl).href;

        const includedSource = await loadShader(
            includeUrl,
            nextStack
        );

        result = result.replace(match[0], '\n' + includedSource);
    }

    return result;
}

export const [SKY_VERTEX, SKY_FRAGMENT] = [
    await loadShader('/unilim.modani.ocean/shaders/materials/sky.vert'),
    await loadShader('/unilim.modani.ocean/shaders/materials/sky.frag')
];

export const [OCEAN_VERTEX, OCEAN_FRAGMENT] = [
    await loadShader('/unilim.modani.ocean/shaders/materials/ocean.vert'),
    await loadShader('/unilim.modani.ocean/shaders/materials/ocean.frag')
];

