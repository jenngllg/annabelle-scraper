import { readFile, writeFile } from 'node:fs/promises';

/**
 * Format du snapshot (inchangé depuis la première version) :
 * [{ family, label, items: [{ description, duration, price }] }], trié.
 */
export function buildSnapshot(rawServices) {
    const groups = new Map();
    for (const { family, label, description, duration, price } of rawServices) {
        const key = `${family}|${label}`;
        if (!groups.has(key)) groups.set(key, { family, label, items: [] });
        groups.get(key).items.push({ description, duration, price });
    }
    return normalize([...groups.values()]);
}

/**
 * Uniformise espaces et ordre pour que deux snapshots équivalents soient identiques en JSON
 * (les anciens snapshots gardaient les retours à la ligne des descriptions).
 */
export function normalize(snapshot) {
    const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    const text = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
    const itemKey = (i) => `${i.description}|${i.duration}|${i.price}`;
    return snapshot
        .map((g) => ({
            family: text(g.family),
            label: text(g.label),
            items: g.items
                .map((i) => ({ description: text(i.description), duration: text(i.duration), price: text(i.price) }))
                .sort((a, b) => cmp(itemKey(a), itemKey(b))),
        }))
        .sort((a, b) => cmp(`${a.family}|${a.label}`, `${b.family}|${b.label}`));
}

export function countItems(snapshot) {
    return snapshot.reduce((n, g) => n + g.items.length, 0);
}

export async function loadSnapshot(file) {
    try {
        return normalize(JSON.parse(await readFile(file, 'utf8')));
    } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
    }
}

export async function saveSnapshot(file, snapshot) {
    await writeFile(file, JSON.stringify(snapshot, null, 2) + '\n');
}
