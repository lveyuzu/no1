// KernelCraft master palette.
// Every ramp runs dark -> light and is hue-shifted by hand: the dark end leans
// cool (toward blue/purple), the light end leans warm (toward yellow).
const P = require("./pixel.cjs");

const hex = (s) => P.rgb(parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16));
const ramp = (...list) => list.map(hex);

const R = {
  // furniture wood (walnut / dark wood)
  wood: ramp("#1c1719", "#2c2226", "#3f312e", "#543f35", "#6b4f3e", "#836349", "#9c7a57", "#b59468"),
  // floor planks, a touch redder and lighter than furniture
  floor: ramp("#241c20", "#33272a", "#45342f", "#594336", "#6e5340", "#85664c", "#9b7a59"),
  // wallpaper sage
  sage: ramp("#252e30", "#323f3d", "#43534c", "#56695b", "#6b7f6c", "#84977b", "#9fae8d", "#bcc4a0"),
  // muted teal fabric / plastics
  teal: ramp("#172128", "#21313a", "#2f4448", "#3f5a59", "#507169", "#648b83", "#82a59a", "#a7c1b1"),
  // soft amber (lamp light, labels, signal "1")
  amber: ramp("#4d2e25", "#77462d", "#a16634", "#c4873f", "#d9a65a", "#e7c07b", "#f3dca3"),
  // warm cream (paper, beige plastic)
  cream: ramp("#6f655a", "#8e8270", "#ab9e85", "#c8ba9b", "#ddd0b0", "#f2e8cf", "#fbf6e6"),
  // warm charcoal (metal, screen glass)
  char: ramp("#121214", "#1b1a1d", "#262428", "#302f2b", "#43413b", "#5a574e", "#757164"),
  // deep forest (PCB, plants, night)
  forest: ramp("#111a1b", "#18262a", "#203430", "#293c35", "#344d42", "#426052", "#557563"),
  // leaves
  leaf: ramp("#1a2a2a", "#233a33", "#2f4c3a", "#3f6143", "#56774b", "#71905a", "#90a96c"),
  // brick / terracotta accent (books, pots, stamp)
  brick: ramp("#2e1a20", "#4a2425", "#6b3330", "#8c463a", "#a95e48", "#c27b5c", "#d69a76"),
  // steel (tools, brackets)
  steel: ramp("#1f2228", "#2f343b", "#424950", "#5a6267", "#757d7e", "#959b97", "#b7bbb1"),
  // night sky
  night: ramp("#0e1220", "#141a2b", "#1b2537", "#243246", "#2f4155"),
  // day sky
  sky: ramp("#5f7f86", "#739394", "#88a5a0", "#a2baab", "#bfcfb6", "#dde3c6"),
  // dusk sky
  dusk: ramp("#3b3148", "#5c4352", "#8a5a56", "#b8775c", "#d9a065", "#efc589"),
};

// Outline colors shared by every sprite, so all outlines match.
const OUT_LIT = hex("#4a3a33");
const OUT_SHADE = hex("#1c1719");

module.exports = { P, R, hex, OUT_LIT, OUT_SHADE };
