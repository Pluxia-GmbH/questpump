// Card: a group of content on the page or in a window's own surface, with nothing drawn round it; `rows`, its rows one
// under the other with a hairline between them. `raised`, for what stands apart from the page or over a figure (a
// notice, an ask's answers): card with a 1-px line edge (lifted under Increase Contrast), an inner top highlight and an
// 18 radius, its content padded, its rows by themselves.

import {KitElement, define} from "./element.js";

class QpCard extends KitElement {}

define("qp-card", QpCard, {rows: Boolean, raised: Boolean});
