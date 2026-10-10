import './style.css';
import { unlockAudio } from './audio/unlock';
import { startTitleScene } from './render/title-scene';
import { setupUpdatePrompt } from './ui/update-prompt';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el as T;
}

const body = document.body;
byId('version').textContent = __APP_VERSION__;
setupUpdatePrompt(byId('update'));

byId<HTMLButtonElement>('start').addEventListener(
  'click',
  () => {
    // El audio se desbloquea dentro del propio toque (requisito de Safari).
    const audio = unlockAudio();
    body.dataset.audio = audio?.state ?? 'no-disponible';
    audio?.addEventListener('statechange', () => {
      body.dataset.audio = audio.state;
    });

    body.classList.add('started');
    void startTitleScene(byId('game')).then(() => {
      body.dataset.scene = 'titulo';
    });
  },
  { once: true },
);
