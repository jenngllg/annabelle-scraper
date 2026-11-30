import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatChanges, splitMessage } from '../src/discord.js';

test('splitMessage respecte la limite et coupe entre les lignes', () => {
    const text = Array.from({ length: 50 }, (_, i) => `ligne ${i} `.padEnd(100, 'x')).join('\n');
    const parts = splitMessage(text, 1000);
    assert.ok(parts.length > 1);
    for (const part of parts) assert.ok(part.length <= 1000);
    assert.equal(parts.join('\n'), text);
});

test('splitMessage tronque une ligne plus longue que la limite', () => {
    const parts = splitMessage('a'.repeat(3000), 2000);
    assert.equal(parts.length, 1);
    assert.equal(parts[0].length, 2000);
});

test('formatChanges affiche les modifications de prix', () => {
    const text = formatChanges(
        {
            added: [],
            removed: [],
            modified: [
                {
                    family: 'Visage',
                    label: 'Soin',
                    before: { description: 'A', duration: '1h', price: '50 €' },
                    after: { description: 'A', duration: '1h', price: '55 €' },
                },
            ],
        },
        'https://example.test',
    );
    assert.match(text, /Prestations modifiées \(1\)/);
    assert.match(text, /Prix : ~~50 €~~ → 55 €/);
    assert.doesNotMatch(text, /Durée/);
});
