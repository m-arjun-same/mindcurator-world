/* Mind Curator World — the people of After-Care (js/in/after-care.js, same local metres). An older man looks after the
   glasshouse; he stands where the path meets the clearing. His tour: the step and the care plan on the oak stand, and
   the benches among the plants. */
import { hostScene } from './_host.js?v=221roadclear1';

const FY = 0.55;
export default (ctx) => hostScene(ctx, { id: 'after-care', far: 9, ask: 5, fy: FY, room: [-9, 4.5, -4.5, 9.2],
  manager: { model: 'street-man-68', post: [-2.3, 3.35], door: [-2.3, 8.7], height: 1.7 }, back: [[-3.3, 0.9], [-3.25, 2.8]],
  stops: [
    { key: 't1', path: [[-3.25, 2.8], [-3.3, 0.7]], at: [-3.16, -0.35], lookY: 1.4 },
    { key: 't2', path: [[-1.4, 0.55]], at: [-1.44, -0.35], lookY: 1.4 },
    { key: 't3', path: [], at: [-0.35, 1.6], lookY: 0.5 }] });
