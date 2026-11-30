import { writeFile } from 'node:fs/promises';
import puppeteer from 'puppeteer';
import { config } from './config.js';

/**
 * Ouvre la page Planity et renvoie les prestations brutes :
 * [{ family, label, description, duration, price }]
 */
export async function scrapeServices() {
    const browser = await puppeteer.launch({
        // Nécessaire sur les runners Linux de GitHub Actions.
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    try {
        const page = await browser.newPage();
        await page.setViewport({ width: 1366, height: 900 });

        console.log(`📄 Ouverture de ${config.url}`);
        await page.goto(config.url, { waitUntil: 'networkidle2', timeout: config.timeouts.navigation });

        try {
            await page.waitForSelector(config.selectors.card, { timeout: config.timeouts.element });
            await expandAllCategories(page);
        } finally {
            // Toujours garder le HTML : indispensable quand Planity change sa page.
            await writeFile(config.debugHtmlFile, await page.content());
        }

        const services = await page.evaluate(extractInPage, config.selectors);
        console.log(`🔍 ${services.length} prestations extraites`);
        return services;
    } finally {
        await browser.close();
    }
}

/** Clique sur chaque « Voir plus » et attend que les cartes supplémentaires apparaissent. */
async function expandAllCategories(page) {
    const { card, showMore } = config.selectors;
    const countCards = () => page.$$eval(card, (els) => els.length);

    const buttons = await page.$$(showMore);
    if (buttons.length === 0) return;

    const before = await countCards();
    for (const button of buttons) {
        await button.evaluate((el) => el.click());
    }

    // Attend que le nombre de cartes ne bouge plus.
    const deadline = Date.now() + config.timeouts.expand;
    let last = before;
    while (Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 500));
        const now = await countCards();
        if (now === last && now > before) break;
        last = now;
    }
    console.log(`📂 ${buttons.length} « Voir plus » ouverts : ${before} → ${last} cartes`);
}

/** Exécuté dans le navigateur : ne peut utiliser aucune variable extérieure. */
function extractInPage(sel) {
    const clean = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const results = [];

    for (const title of document.querySelectorAll(sel.category)) {
        const family = clean(title) || 'Sans catégorie';
        for (const card of title.parentElement.querySelectorAll(sel.card)) {
            const label = clean(card.querySelector(sel.name));
            if (!label) continue;
            results.push({
                family,
                label,
                description: clean(card.querySelector(sel.details)),
                duration: clean(card.querySelector(sel.duration)),
                price: clean(card.querySelector(sel.price)),
            });
        }
    }
    return results;
}
