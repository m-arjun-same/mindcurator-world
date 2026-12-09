/* Mind Curator World — what he can wear. One list, used by the wardrobe at home (the clothes on its hangers and the
   cards he picks from) and by js/character.js (which puts the choice on him).

   Each entry: key, name, line (the card's small line), shirt and legs (sRGB colours).
   The first is the character's own outfit, untouched. The others are the same T-shirt and trousers in another cloth:
   his outfit picture is redrawn, the shirt and the trousers each taken to their colour with every fold and seam kept.

   TO ADD A WHOLE OTHER OUTFIT LATER (a separate model): add `file: 'assets/char/<name>.glb'` to an entry. That file must be
   the same man on the same rig with the same clips as assets/char/driver.glb; it is fetched only when he picks it and takes
   the place of the body he has on. `shirt` and `legs` are then only the colours of what hangs in the wardrobe.

   BARE is what he has on with his clothes off (for the shower): the same man in swim shorts. With it null nothing
   offers to undress him. */
export const OUTFITS = [
  { key: 'white', name: 'White tee, blue jeans', line: 'What you came in', shirt: 0xe9e6df, legs: 0x4a6388 },
  { key: 'navy', name: 'Navy tee, stone jeans', line: 'Cotton jersey, bleached denim', shirt: 0x35466c, legs: 0xb5a88f },
  { key: 'charcoal', name: 'Charcoal tee, black jeans', line: 'Heavy cotton, black denim', shirt: 0x54575c, legs: 0x2a2c31 },
  { key: 'olive', name: 'Olive tee, dark indigo jeans', line: 'Garment-dyed cotton, raw denim', shirt: 0x767d58, legs: 0x303b5a },
  { key: 'sky', name: 'Pale blue tee, grey jeans', line: 'Soft cotton, washed grey denim', shirt: 0xa9c0d6, legs: 0x6d7074 },
  { key: 'gym', name: 'Gym kit', line: 'Dark training tee, black track trousers', shirt: 0x2b2f36, legs: 0x1b1d21 }
];
export const BARE = 'assets/char/driver-shorts.glb';   /* fetched only when he takes his clothes off; it has no clips of its own (the dressed body's move it) */
