// HeadButton: a page's head's word that opens something, words on the page alone (iOS Kit/Bars.swift `HeadButton`):
// `glyph` before its `label`, in gold while `lit` (what today earned), a chevron after them where a list opens under it
// (`menu`). Pump home's streak (its days in the numbers' type, `number`) and the place its pumps train at. `spoken`
// names it to a screen reader and `hint` is what it does, read after its name. Its count rolls through `words`
// (lib/carry.js).

import {KitElement, define, h} from "./element.js";

class QpHeadButton extends KitElement {
	build() {
		this.art = h("qp-art", {"aria-hidden": "true"});
		this.words = h("span", {class: "qp-head-words"});
		this.chevron = h("i", {class: "qp-chevron", "aria-hidden": "true"});
		this.control = h("button", {type: "button", class: "qp-head-button"}, this.art, this.words, this.chevron);
		this.append(this.control);
	}

	update() {
		if (this.glyph) this.art.name = this.glyph;
		this.art.hidden = !this.glyph;
		this.art.classList.toggle("qp-gold", this.lit);
		this.words.classList.toggle("qp-type-num-medium", this.number);
		this.words.classList.toggle("qp-type-label", !this.number);
		this.words.textContent = this.label ?? "";
		this.chevron.hidden = !this.menu;
		for (const [attr, value] of [["aria-label", this.spoken], ["aria-description", this.hint]]) {
			if (value) this.control.setAttribute(attr, value);
			else this.control.removeAttribute(attr);
		}
	}
}

define("qp-head-button", QpHeadButton, {
	glyph: String, label: String, lit: Boolean, number: Boolean, menu: Boolean, spoken: String, hint: String,
});
