// CardRow: one row of a list drawn on its own (a long list's item): its `place` in the list (alone, first, middle,
// last) gives it the hairline over every row but the first.

import {KitElement, define} from "./element.js";

class QpCardRow extends KitElement {}

define("qp-card-row", QpCardRow, {place: String});
