// SectionLabel: a section's name over its rows, bodyStrong in text, 28 above it and 8 under it, on the margin; a
// heading for a screen reader's headings list.

import {KitElement, define, h} from "./element.js";

class QpSectionLabel extends KitElement {
	build() {
		this.head = h("h2", {class: "qp-type-body-strong"});
		this.append(this.head);
	}

	update() {
		this.head.textContent = this.label ?? "";
	}
}

define("qp-section-label", QpSectionLabel, {label: String});
