const DISCORD_LIMIT = 2000;

export function formatChanges(changes, url) {
    const lines = ['**🔍 Changements détectés sur Planity**', `<${url}>`];

    const section = (title, list, render) => {
        if (list.length === 0) return;
        lines.push('', `**${title} (${list.length}) :**`);
        list.forEach((change, i) => {
            lines.push(`\`${i + 1}.\` **${change.family}** › ${change.label}`);
            lines.push(...render(change).map((l) => `   └ ${l}`));
        });
    };
    const describe = (item) => [`${item.description || 'Sans description'} • ${item.duration} • ${item.price}`];

    section('❌ Prestations supprimées', changes.removed, (c) => describe(c.item));
    section('✅ Nouvelles prestations', changes.added, (c) => describe(c.item));
    section('🔄 Prestations modifiées', changes.modified, ({ before, after }) => {
        const out = [];
        if (before.price !== after.price) out.push(`Prix : ~~${before.price}~~ → ${after.price}`);
        if (before.duration !== after.duration) out.push(`Durée : ~~${before.duration}~~ → ${after.duration}`);
        if (before.description !== after.description) out.push(`Description : « ${before.description} » → « ${after.description} »`);
        return out;
    });

    return lines.join('\n');
}

/** Découpe un texte en messages de moins de 2000 caractères, si possible entre deux lignes. */
export function splitMessage(text, limit = DISCORD_LIMIT) {
    const messages = [];
    let current = '';
    for (let line of text.split('\n')) {
        if (line.length > limit) line = line.slice(0, limit - 1) + '…';
        if (current && current.length + 1 + line.length > limit) {
            messages.push(current);
            current = line;
        } else {
            current = current ? `${current}\n${line}` : line;
        }
    }
    if (current) messages.push(current);
    return messages;
}

export async function sendToDiscord(webhookUrl, text) {
    for (const content of splitMessage(text)) {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
        });
        if (!response.ok) {
            throw new Error(`Discord a répondu ${response.status} : ${await response.text()}`);
        }
        await new Promise((r) => setTimeout(r, 500)); // évite la limite de débit
    }
}
