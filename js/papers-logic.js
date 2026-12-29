/* v215 Papers portal plaza spec (pure, qa/papers.test.mjs imports this):
   five portals in a row in the FRONT plaza facing the road (+z local),
   set back inside the plot (half-depth 12.8, front edge 10.7, clear gap to footpath/road), all five colours, fountain + basin. */
export const PAPERS_PORTALS = {
  z: 6.4, setback: 2.0, frontEdge: 10.7, facing: '+z', plotHalfDepth: 12.8, width: 5.6, height: 7.4,
  xs: [-14, -7, 0, 7, 14],
  colours: [0x2a7fff, 0xffb02a, 0xff3a30, 0x2aff7a, 0xb04aff],
  fountain: { jetsPerPortal: 132, basin: true, arcs: true }, /* v219 3 nozzles x 44 droplets, no splash rings */
  sign: 'PAPERS'
};
