import { defineConfig, devices } from '@playwright/test';

/** Port configurable : plusieurs serveurs peuvent tourner sur la même machine. */
const port = Number(process.env['PW_PORT'] ?? 4173);

export default defineConfig({
  testDir: 'e2e',
  timeout: 180_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'off', actionTimeout: 8_000 },
  projects: [
    // Le jeu au clavier se vérifie sur le profil ordinateur ; les cibles tactiles sur le profil téléphone.
    { name: 'mobile', testIgnore: /clavier/, use: { ...devices['Pixel 7'] } },
    // Les gestes tactiles, la mesure de perf (processeur de téléphone ralenti) et la grille mobile ne concernent que le profil téléphone.
    { name: 'ordinateur', testIgnore: /tactile|perf|cibles|grille/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    port,
    // Jamais de serveur existant : sur une machine partagée, un autre jeu peut occuper le même port.
    // (Chaque test vérifie aussi, via aides.ts, que la page servie est bien Clos-Fleuri.)
    reuseExistingServer: false,
  },
});
