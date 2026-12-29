/* Mind Curator World — the people of Understand (js/in/understand.js, same local metres). The manager stands inside the
   door; her tour: the step on the back wall, the two sofas of the first conversation, the two ways to work, the loft. */
import { hostScene } from './_host.js?v=221roadclear1';

export default (ctx) => hostScene(ctx, { id: 'understand', fy: 3.07, room: [-6.1, 12.6, -9.0, 0.5],
  manager: { model: 'manager-woman', post: [1.5, -3.4], door: [-0.2, -1.65], height: 1.68 }, back: [[2.8, -4.4]],
  stops: [
    { key: 't1', path: [[3.0, -4.6], [3.6, -6.5]], at: [5.2, -8.65], lookY: 1.4 },
    { key: 't2', path: [[3.8, -5.1]], at: [6.0, -5.1], lookY: 0.5 },
    { key: 't3', path: [[2.7, -3.5]], at: [1.95, -1.86], lookY: 1.45 },
    { key: 't4', path: [[1.2, -4.3]], at: [-4.2, -6.5], lookY: 3.4 }] });
