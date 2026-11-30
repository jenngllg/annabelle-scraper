/**
 * Compare deux snapshots et renvoie :
 * { added: [{family, label, item}], removed: [...], modified: [{family, label, before, after}] }
 *
 * Pour chaque prestation (famille + nom) :
 *  1. les éléments strictement identiques sont ignorés ;
 *  2. parmi les restants, deux éléments de même description sont un « modifié » (prix/durée changés) ;
 *  3. s'il reste exactement un ancien et un nouveau élément, c'est aussi un « modifié » ;
 *  4. tout le reste est un ajout ou une suppression.
 * Chaque ancien élément ne peut être apparié qu'une seule fois.
 */
export function diffSnapshots(previous, current) {
    const changes = { added: [], removed: [], modified: [] };
    const prevMap = indexByKey(previous);
    const currMap = indexByKey(current);

    for (const key of new Set([...prevMap.keys(), ...currMap.keys()])) {
        const prev = prevMap.get(key);
        const curr = currMap.get(key);
        const { family, label } = prev ?? curr;
        const result = diffItems(prev?.items ?? [], curr?.items ?? []);

        for (const item of result.added) changes.added.push({ family, label, item });
        for (const item of result.removed) changes.removed.push({ family, label, item });
        for (const pair of result.modified) changes.modified.push({ family, label, ...pair });
    }
    return changes;
}

export function hasChanges(changes) {
    return changes.added.length + changes.removed.length + changes.modified.length > 0;
}

function indexByKey(snapshot) {
    return new Map(snapshot.map((g) => [`${g.family}|${g.label}`, g]));
}

function diffItems(prevItems, currItems) {
    const same = (a, b) => a.description === b.description && a.duration === b.duration && a.price === b.price;

    const prevLeft = [...prevItems];
    const currLeft = [];
    for (const item of currItems) {
        const i = prevLeft.findIndex((p) => same(p, item));
        if (i >= 0) prevLeft.splice(i, 1);
        else currLeft.push(item);
    }

    const modified = [];
    for (let c = currLeft.length - 1; c >= 0; c--) {
        const p = prevLeft.findIndex((item) => item.description === currLeft[c].description);
        if (p >= 0) {
            modified.push({ before: prevLeft[p], after: currLeft[c] });
            prevLeft.splice(p, 1);
            currLeft.splice(c, 1);
        }
    }
    if (prevLeft.length === 1 && currLeft.length === 1) {
        modified.push({ before: prevLeft.pop(), after: currLeft.pop() });
    }

    return { added: currLeft, removed: prevLeft, modified: modified.reverse() };
}
