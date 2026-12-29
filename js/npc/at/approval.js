/* Mind Curator World — the people of Approval (js/in/approval.js, same local metres). They are up in the viewing room in
   the beam. The manager stands by the head of the stair; his tour: the step on the wall, what a revision round is, and
   the site that waits for a yes at the far end. Someone works at the middle desk. */
import { hostScene } from './_host.js?v=221roadclear1';

const FY = 15.155;
export default (ctx) => hostScene(ctx, { id: 'approval', far: 11, ask: 4, fy: FY, room: [-10.3, 10.3, -3.6, 3.6],
  manager: { model: 'manager-m', post: [-5.9, 2.45], door: [-8.4, 2.6], height: 1.78 }, back: [[5.6, 2.4]],
  stops: [
    { key: 't1', path: [[-7.0, 2.2]], at: [-10.2, -0.6], lookY: 1.8 },
    { key: 't2', path: [[-6.2, 2.4], [5.6, 2.4], [8.9, 2.3]], at: [10.2, 2.6], lookY: 1.85 },
    { key: 't3', path: [[8.9, 1.9]], at: [10.2, 0], lookY: 1.85 }],
  desks: [{ model: 'office-staff-man-45', chair: [0.3, -0.62], face: Math.PI, top: FY + 0.762, height: 1.74 }] });
