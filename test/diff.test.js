import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffSnapshots, hasChanges } from '../src/diff.js';
import { buildSnapshot, normalize } from '../src/snapshot.js';

const item = (description, duration, price) => ({ description, duration, price });
const group = (label, ...items) => ({ family: 'Visage', label, items });

test('aucun changement quand les snapshots sont identiques, même dans un autre ordre', () => {
    const a = [group('Soin', item('A', '1h', '50 €'), item('B', '30min', '30 €'))];
    const b = [group('Soin', item('B', '30min', '30 €'), item('A', '1h', '50 €'))];
    assert.equal(hasChanges(diffSnapshots(normalize(a), normalize(b))), false);
});

test('un changement de prix est une modification', () => {
    const changes = diffSnapshots([group('Soin', item('A', '1h', '50 €'))], [group('Soin', item('A', '1h', '55 €'))]);
    assert.deepEqual(changes.added, []);
    assert.deepEqual(changes.removed, []);
    assert.deepEqual(changes.modified, [
        { family: 'Visage', label: 'Soin', before: item('A', '1h', '50 €'), after: item('A', '1h', '55 €') },
    ]);
});

test('une nouvelle option de même durée est un ajout, pas une modification (ancien bug)', () => {
    const before = [group('Soin', item('Court', '1h', '50 €'))];
    const after = [group('Soin', item('Court', '1h', '50 €'), item('Long', '1h', '70 €'))];
    const changes = diffSnapshots(before, after);
    assert.equal(changes.modified.length, 0);
    assert.deepEqual(changes.added.map((c) => c.item), [item('Long', '1h', '70 €')]);
});

test('un ancien élément ne peut être apparié qu’une seule fois', () => {
    const before = [group('Soin', item('A', '1h', '50 €'))];
    const after = [group('Soin', item('B', '1h', '50 €'), item('C', '1h', '50 €'))];
    const changes = diffSnapshots(before, after);
    assert.equal(changes.added.length + changes.modified.length, 2);
    assert.equal(changes.removed.length + changes.modified.length, 1);
});

test('une prestation entière ajoutée ou supprimée', () => {
    const changes = diffSnapshots([group('Ancien', item('A', '1h', '50 €'))], [group('Nouveau', item('B', '1h', '50 €'))]);
    assert.deepEqual(changes.removed, [{ family: 'Visage', label: 'Ancien', item: item('A', '1h', '50 €') }]);
    assert.deepEqual(changes.added, [{ family: 'Visage', label: 'Nouveau', item: item('B', '1h', '50 €') }]);
});

test('buildSnapshot regroupe par famille et nom', () => {
    const snapshot = buildSnapshot([
        { family: 'Visage', label: 'Soin', description: 'B', duration: '1h', price: '2 €' },
        { family: 'Corps', label: 'Massage', description: '', duration: '1h', price: '60 €' },
        { family: 'Visage', label: 'Soin', description: 'A', duration: '1h', price: '1 €' },
    ]);
    assert.deepEqual(snapshot, [
        { family: 'Corps', label: 'Massage', items: [item('', '1h', '60 €')] },
        { family: 'Visage', label: 'Soin', items: [item('A', '1h', '1 €'), item('B', '1h', '2 €')] },
    ]);
});
