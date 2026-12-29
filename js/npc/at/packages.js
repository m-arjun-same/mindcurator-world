/* Mind Curator World — the people of Packages (js/in/packages.js, same local metres). The manager stands inside the door
   of the glass cube, the Premium room; his tour: the Premium package and the care plan on the two stone steles, then the
   wall of live sites, and a word on the two smaller rooms next door. Someone works at the long table by the glass. */
import { hostScene } from './_host.js?v=221roadclear1';

const FY = 0.88;
export default (ctx) => hostScene(ctx, { id: 'packages', far: 10, fy: FY, room: [1.8, 15.2, -13.9, -0.5],
  manager: { model: 'manager-m', post: [13.5, -9.0], door: [15.2, -10.5], height: 1.78 }, back: [[5.2, -11.3], [9.4, -12.1], [13.2, -11.7]],
  stops: [
    { key: 't1', path: [[13.3, -11.6]], at: [12.2, -13.0], lookY: 1.7 },
    { key: 't2', path: [[12.4, -12.1], [9.4, -12.1]], at: [8.0, -13.0], lookY: 1.7 },
    { key: 't3', path: [[6.2, -12.0], [5.2, -11.0], [5.2, -9.8]], at: [3.5, -7.2], lookY: 2.6 }],
  desks: [{ model: 'office-staff-man-30', chair: [10.05, -3.9], face: 0, top: FY + 0.742, height: 1.76 }] });
