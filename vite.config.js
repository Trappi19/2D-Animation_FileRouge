import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Le projet a DEUX pages HTML. Par défaut, « vite build » ne construit que index.html :
// on lui indique donc aussi jeu.html, sinon la vitrine et « Ouvrir en grand » seraient vides en ligne.
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 700,   // three.js pèse ~550 ko : c'est normal, on évite juste l'avertissement
    rolldownOptions: {
      input: {
        accueil: resolve(import.meta.dirname, 'index.html'),
        jeu: resolve(import.meta.dirname, 'jeu.html'),
      },
    },
  },
});
