/* Mind Curator World — the people of the Showroom (js/in/showroom.js, same local metres). The manager stands inside the
   door at the start of the gallery; her tour: the six tall screens, round the end of the stone wall into the reading room
   with its framed sites, the look-book table and the desk at the glass. Someone works at the long table. */
import { hostScene } from './_host.js?v=221roadclear1';

const FY = 0.35;
export default (ctx) => hostScene(ctx, { id: 'showroom', far: 11, fy: FY, room: [-12.6, 15.8, -5.4, 4.4],
  manager: { model: 'manager-woman', post: [-9.4, 2.7], door: [-11.6, 4.4], height: 1.68 }, back: [[-11.9, -1.3], [-11.9, 2.2]],
  stops: [
    { key: 't1', path: [[-8.6, 2.4], [-1.6, 2.4]], at: [-0.4, 0.9], lookY: 2.3 },
    { key: 't2', path: [[-8.6, 2.4], [-11.9, 2.2], [-11.9, -1.3], [-9.6, -0.95], [0.2, -0.95]], at: [1.6, 0.2], lookY: 1.6 },
    { key: 't3', path: [[6.4, -0.95]], at: [11.8, -4.85], lookY: 0.9 }],
  desks: [{ model: 'office-staff-woman-28', chair: [1.3, -3.65], face: 0, top: FY + 0.742, height: 1.66 }] });
