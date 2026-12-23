/* Mind Curator World — the people of Contact (js/in/contact.js, same local metres). Someone stands behind the desk at the
   back of the vault; she greets you and tells you the three ways to reach the studio, pointing to the brass plates. */
import { hostScene } from './_host.js?v=229';

const OX = -0.9;
export default (ctx) => hostScene(ctx, { id: 'contact', ask: 4.6, fy: 0.055, room: [OX - 2.6, OX + 2.6, -1.4, 3.3],
  manager: { model: 'office-staff-woman-28', name: 'Reception', post: [OX, -1.12], door: [OX, 3.2], height: 1.66 },
  stops: [
    { key: 't1', path: [], at: [OX - 2.3, 1.3], lookY: 1.45 },
    { key: 't2', path: [], at: [OX + 2.3, 1.3], lookY: 1.45 },
    { key: 't3', path: [], at: [OX, -1.4], lookY: 1.6 }] });
