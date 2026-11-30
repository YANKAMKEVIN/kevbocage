import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/jeu.css';
import './styles/lieux.css';
import './styles/ecrans.css';
import { App } from './ui/app';
import { precharger, url } from './ui/assets';
import { exposerCrochets } from './ui/crochets';
import { ecranFin } from './ui/ecrans/fin';
import { ecranIntro } from './ui/ecrans/intro';
import { ecranJeu } from './ui/ecrans/jeu';
import { ecranTitre } from './ui/ecrans/titre';
import { stockageNavigateur } from './ui/stockage';
import { toast } from './ui/toasts';
import { calqueOuvert, fermerCalque } from './ui/focus';
import { initNatif } from './native/natif';

async function demarrer(): Promise<void> {
  const racine = document.getElementById('app');
  if (!racine) return;
  const racineStyle = document.documentElement.style;
  racineStyle.setProperty('--tuile-herbe', `url(${url('tuile_herbe')})`);
  racineStyle.setProperty('--tuile-terre', `url(${url('tuile_terre')})`);
  racineStyle.setProperty('--piece', `url(${url('piece')})`);
  racineStyle.setProperty('--tuile-humide', `url(${url('tuile_terre_humide')})`);
  const barre = document.getElementById('chargement-barre');
  await precharger((r) => barre?.style.setProperty('--progres', String(r)));
  document.getElementById('chargement')?.classList.add('fini');
  const { stockage, persistant } = stockageNavigateur();
  const app = new App(racine, stockage);
  const prevenir = (): void => toast(app, 'Sauvegarde impossible sur cet appareil : ta partie sera perdue en fermant la page. Exporte-la depuis les réglages.', 'alerte');
  app.surEchecSauvegarde = prevenir;
  app.routeur.titre = ecranTitre;
  app.routeur.intro = ecranIntro;
  app.routeur.jeu = ecranJeu;
  app.routeur.fin = ecranFin;
  exposerCrochets(app);
  app.aller({ ecran: 'titre' });
  // Appli Android : bouton retour (fenêtres comme Échap, puis écran titre), partie enregistrée en arrière-plan.
  initNatif({
    etatRetour: () => ({ fenetre: calqueOuvert(), ecran: app.route.ecran }),
    retour: (a) => {
      if (a === 'fermer') fermerCalque();
      else if (a === 'titre') {
        app.sauver();
        app.aller({ ecran: 'titre' });
      }
    },
    veille: (c) => app.veille(c),
  });
  if (!persistant) prevenir();
  window.setTimeout(() => document.getElementById('chargement')?.remove(), 700);
}

void demarrer();
