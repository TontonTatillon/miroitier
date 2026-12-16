// Lance Chromium : celui de Playwright s'il est installé (`npx playwright-core install chromium`),
// sinon @sparticuz/chromium (dépendance optionnelle, utile dans les environnements restreints),
// ou le navigateur indiqué par la variable d'environnement CHROME_PATH.
const { chromium } = require('playwright-core');
module.exports = async function launch() {
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH });
  try { return await chromium.launch(); } catch { /* pas de Chromium Playwright : repli */ }
  const c = (await import('@sparticuz/chromium')).default;
  return chromium.launch({ executablePath: await c.executablePath(), args: c.args.filter((a) => a !== '--single-process') });
};
