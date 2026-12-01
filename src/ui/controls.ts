import { syncSimulator, type SimulationParameterKey, type Simulator } from '../simulator';

type ControlDefinition = {
    key: SimulationParameterKey;
    label: string;
    min: number;
    max: number;
    step: number;
}

const PARAMETERS: ControlDefinition[] = [
    { key: 'wind', label: 'Wind', min: 1, max: 200, step: 1 },
    { key: 'fetch', label: 'Fetch', min: 10, max: 500, step: 10 },
    { key: 'dir', label: 'Direction', min: 0, max: 6.28, step: 0.05 },
    { key: 'delta', label: 'Directionality', min: 0, max: 1, step: 0.01 },
    { key: 'swell', label: 'Swell', min: 0, max: 1, step: 0.01 },
    { key: 'chop', label: 'Chop', min: 0, max: 3.0, step: 0.01 },
    { key: 'foam', label: 'Foam', min: 0, max: 1.5, step: 0.05 },
    { key: 'sun', label: 'Sun', min: -80, max: 80, step: 0.5 },
    { key: 'dist', label: 'Distance', min: 8, max: 160, step: 1 },
];

export function connectControls(
    sim: Simulator,
    controls: HTMLElement,
    fpsLabel: HTMLElement,
): () => void {
    const sliders = new Map<SimulationParameterKey, HTMLInputElement>();
    let updateTimer: number | undefined;

    for (const parameter of PARAMETERS) {
        const wrapper = document.createElement('label');
        const slider = document.createElement('input');

        wrapper.append(document.createTextNode(parameter.label));
        Object.assign(slider, {
            type: 'range',
            min: parameter.min,
            max: parameter.max,
            step: parameter.step,
            value: sim.params[parameter.key],
        });

        slider.addEventListener('input', () => {
            window.clearTimeout(updateTimer);
            updateTimer = window.setTimeout(() => {
                syncSimulator(sim, { [parameter.key]: Number(slider.value) });
            }, 60);
        });

        wrapper.appendChild(slider);
        controls.appendChild(wrapper);
        sliders.set(parameter.key, slider);
    }

    sim.onDist = (value) => {
        const distanceSlider = sliders.get('dist');
        if (distanceSlider) distanceSlider.value = String(value);
    };

    sim.onFps = (fps) => {
        fpsLabel.textContent = `${fps} i/s`;
    };

    return () => {
        window.clearTimeout(updateTimer);
        sim.onDist = undefined;
        sim.onFps = undefined;
        controls.replaceChildren();
    };
}
