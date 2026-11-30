import { config } from './config.js';
import { scrapeServices } from './scrape.js';
import { buildSnapshot, countItems, loadSnapshot, saveSnapshot } from './snapshot.js';
import { diffSnapshots, hasChanges } from './diff.js';
import { formatChanges, sendToDiscord } from './discord.js';

async function main() {
    const current = buildSnapshot(await scrapeServices());
    const previous = await loadSnapshot(config.snapshotFile);

    checkSanity(current, previous);

    if (!previous) {
        await saveSnapshot(config.snapshotFile, current);
        console.log(`💾 Premier snapshot enregistré (${countItems(current)} prestations)`);
        return;
    }

    const changes = diffSnapshots(previous, current);
    if (!hasChanges(changes)) {
        console.log('✅ Aucun changement');
        return;
    }

    const message = formatChanges(changes, config.url);
    console.log(message);

    // Notifier avant d'enregistrer : si Discord échoue, le job échoue
    // et les changements seront de nouveau détectés au prochain passage.
    if (config.discordWebhookUrl) {
        await sendToDiscord(config.discordWebhookUrl, message);
        console.log('📨 Notification Discord envoyée');
    } else {
        console.warn('⚠️ DISCORD_WEBHOOK_URL absent : notification non envoyée');
    }

    await saveSnapshot(config.snapshotFile, current);
    console.log(`💾 Snapshot mis à jour (${countItems(current)} prestations)`);
}

/** Refuse un résultat vide ou qui a fondu : page cassée, bloquée ou sélecteurs obsolètes. */
function checkSanity(current, previous) {
    const now = countItems(current);
    if (now === 0) {
        throw new Error(`Aucune prestation trouvée : la page a sans doute changé (voir ${config.debugHtmlFile})`);
    }
    if (previous) {
        const before = countItems(previous);
        if (now < before * config.minRatioVsPrevious) {
            throw new Error(
                `Seulement ${now} prestations contre ${before} la dernière fois : résultat jugé anormal, ` +
                    `rien n'est enregistré ni envoyé (voir ${config.debugHtmlFile}, ou relancer avec MIN_RATIO=0 si c'est voulu)`,
            );
        }
    }
}

main().catch((error) => {
    console.error('💥', error);
    process.exitCode = 1;
});
