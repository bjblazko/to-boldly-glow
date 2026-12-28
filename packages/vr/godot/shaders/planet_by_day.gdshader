shader_type spatial;
render_mode unshaded, shadows_disabled, blend_add, depth_draw_always;

// The Moon in a bright sky: what is not lit is as bright as the sky before it, so the ball only adds
// light, but hides the stars.
#include "planet.gdshaderinc"
