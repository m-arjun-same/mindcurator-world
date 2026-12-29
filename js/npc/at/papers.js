/* Mind Curator World — the people of Papers (js/in/papers.js, same local metres). The manager stands where the passage
   opens into the long room; his tour is the four documents on the back wall, one by one. At the far table someone works. */
import { hostScene } from './_host.js?v=221roadclear1';

const FY = 0.28;
export default (ctx) => hostScene(ctx, { id: 'papers', far: 10, fy: FY, room: [-9.25, 10.45, -3.25, 0.9],
  manager: { model: 'manager-m', post: [1.0, -1.35], door: [-1.3, 0.9], height: 1.78 }, back: [[1.6, -1.9]],
  stops: [
    { key: 't1', path: [[0.2, -1.9], [-5.6, -1.9]], at: [-6.9, -3.25], lookY: 1.95 },
    { key: 't2', path: [[-1.7, -1.9]], at: [-2.9, -3.25], lookY: 1.95 },
    { key: 't3', path: [[2.7, -1.9]], at: [1.5, -3.25], lookY: 1.95 },
    { key: 't4', path: [[6.8, -1.9]], at: [5.6, -3.25], lookY: 1.95 }],
  desks: [{ model: 'office-staff-man-45', chair: [8.85, -1.8], face: Math.PI / 2, top: FY + 0.75, height: 1.74 }] });
