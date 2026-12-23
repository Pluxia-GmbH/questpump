// TopBar: a root's head, 52 high: what the root says of itself at the leading edge (`lead`: Pump home's streak, Hero's
// name) and the round gear that opens the Menu at the trailing one (qp-menu). It shows no title, which the tab bar says
// already; `heading` stays the page's heading for a screen reader. `action`: a control before the gear (Pump home's
// place, the Book's search, the Saga's Share today).

import {KitElement, define, emit, h} from "./element.js";

class QpTopBar extends KitElement {
	build() {
		this.head = h("h1", {class: "qp-unseen"});
		this.room = h("span", {class: "qp-bar-room"});
		this.gear = h("qp-round-button", {icon: "menu", "on:click": () => emit(this, "qp-menu")});
		this.append(this.head, this.room, this.gear);
	}

	update() {
		this.head.textContent = this.heading ?? "";
	}

	/** What stands at the leading edge (none: null). */
	set lead(el) {
		this.ensure();
		this.room.replaceChildren(...(el ? [el] : []));
	}

	/** The control before the gear (none: null). */
	set action(el) {
		this.ensure();
		if (el === this.actionEl) return;
		this.actionEl?.remove();
		this.actionEl = el ?? null;
		if (el) this.insertBefore(el, this.gear);
	}
}

define("qp-top-bar", QpTopBar, {heading: String});
