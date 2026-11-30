export const config = {
    url: process.env.PLANITY_URL ?? 'https://www.planity.com/anna-belle-institut-68000-colmar',
    snapshotFile: process.env.SNAPSHOT_FILE ?? 'snapshot.json',
    debugHtmlFile: process.env.DEBUG_HTML_FILE ?? 'debug-page.html',
    discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL,

    // Refuse un scraping qui trouve moins de X % des prestations précédentes :
    // presque toujours une page cassée ou bloquée, pas une vraie suppression.
    minRatioVsPrevious: Number(process.env.MIN_RATIO ?? 0.5),

    timeouts: {
        navigation: 60_000,
        element: 30_000,
        expand: 10_000,
    },

    // Les classes CSS de Planity sont générées (ex. "service-module_price-pLu8r") :
    // on cible uniquement le préfixe stable.
    selectors: {
        category: '[class*="service_set-module_title"]',
        showMore: '[class*="service_set-module_showMore"]',
        card: '[class*="service-module_businessService"]',
        name: '[class*="service-module_name"]',
        details: '[class*="service-module_details"]',
        duration: '[class*="service-module_duration"]',
        price: '[class*="service-module_price"]',
    },
};
