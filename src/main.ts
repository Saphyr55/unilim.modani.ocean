import { createSimulator, destroySimulator, startSimulator, type Simulator } from './simulator';
import { connectControls } from './ui/controls';

const view = document.querySelector<HTMLElement>('#view');
const controls = document.querySelector<HTMLElement>('#ctl');
const fpsLabel = document.querySelector<HTMLElement>('#fps');

if (!view || !controls || !fpsLabel) {
  throw new Error();
}

const sim: Simulator = createSimulator(view);
connectControls(sim, controls, fpsLabel);

startSimulator(sim);

window.addEventListener('pagehide', (event) => {
  // Keep the simulator alive if the browser stores this page in its back/forward cache.
  if (!event.persisted) {
    destroySimulator(sim);
  }
}, { once: true });
