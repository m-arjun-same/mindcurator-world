/* Mind Curator World — the people of Free Sample (js/in/free-sample.js, same local metres). The manager stands in the
   lobby at the foot of the core; his tour: the step on the wall, what "free sample first" means, and the way up to the glass. */
import { hostScene } from './_host.js?v=221roadclear1';

export default (ctx) => hostScene(ctx, { id: 'free-sample', fy: 0.08, room: [-5.2, 0.2, -5.9, 0.4],
  manager: { model: 'manager-m', post: [-1.7, -1.9], door: [-0.65, -0.15], height: 1.78 },
  stops: [
    { key: 't1', path: [[-1.6, -2.4]], at: [0.2, -2.5], lookY: 1.7 },
    { key: 't2', path: [], at: [0.2, -2.5], lookY: 1.7 },
    { key: 't3', path: [[-2.2, -2.2]], at: [-3.46, -3.2], lookY: 3.4 }] });
