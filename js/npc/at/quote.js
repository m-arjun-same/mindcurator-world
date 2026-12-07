/* Mind Curator World — the people of Quote (js/in/quote.js, same local metres). The manager stands inside the door; her
   tour: the step on the back wall, the two documents signed here, the table. Two of the studio's people work at the table. */
import { hostScene } from './_host.js';

const FY = 0.1, TOP = FY + 0.742;
export default (ctx) => hostScene(ctx, { id: 'quote', fy: FY, room: [-4.3, 4.6, -5.2, 3.6],
  manager: { model: 'manager-woman', post: [-2.3, 1.7], door: [0, 3.8], height: 1.68 }, back: [[-3.2, 0.4]],
  stops: [
    { key: 't1', path: [[-3.2, 0.4], [-3.2, -3.7], [-0.9, -3.9]], at: [0.4, -5.2], lookY: 1.9 },
    { key: 't2', path: [[-1.5, -3.9]], at: [-2.55, -5.2], lookY: 1.75 },
    { key: 't3', path: [[-3.2, -3.7], [-3.1, -1.6]], at: [-0.5, -1.6], lookY: 0.8 }],
  desks: [
    { model: 'office-staff-man-30', chair: [-1.5, -2.45], face: 0, top: TOP, height: 1.76 },
    { model: 'office-staff-woman-28', chair: [0.5, -0.75], face: Math.PI, top: TOP, height: 1.66 }] });
