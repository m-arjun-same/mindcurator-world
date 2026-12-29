/* v215 Papers portal plaza spec (pure, qa/papers.test.mjs imports this):
   five portals in a row in the FRONT plaza facing the road (+z local),
   inside the plot (half-depth 12.8), all five colours, fountain + basin. */
export const PAPERS_PORTALS = {
  z: 8.6, facing: '+z', plotHalfDepth: 12.8, width: 5.6, height: 7.4,
  xs: [-14, -7, 0, 7, 14],
  colours: [0x2a7fff, 0xffb02a, 0xff3a30, 0x2aff7a, 0xb04aff],
  fountain: { jetsPerPortal: 72, basin: true, splash: true },
  sign: 'PAPERS'
};
