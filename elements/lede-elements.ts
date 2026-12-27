// Lede's everyday controls as custom elements, for a page with no build step: `<ld-switch label="Push alerts">` in
// place of a component mounted from lede.js. Each one renders the markup its React component does, on native inputs,
// `<dialog>` and buttons, in the page itself (no shadow root), so lede.css styles it. scripts/build-web.mjs makes it
// lede-elements.js, a classic script, so this file imports nothing. Its CSS is lede-elements.css, which ends lede.css.
//
// A child that a page adds to an element later, or an `innerHTML` it sets on one, moves into place, and so does a
// changed attribute's text.
export {};

type Attrs = Record<string, string | number | boolean | null | undefined>;

/** An element with attributes (null and false are left out) and children. Strings become text, never markup. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string | null | undefined)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) if (value != null && value !== false) node.setAttribute(name, value === true ? '' : String(value));
  node.append(...kids.filter((kid): kid is Node | string => kid != null && kid !== ''));
  return node;
}

/** An `<svg>` drawn from the static strings below. */
function svg(markup: string): Element {
  const box = document.createElement('div');
  box.innerHTML = markup;
  return box.firstElementChild!;
}
const chevron = (name: string) => svg(`<svg class="${name}" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
const dots = () => svg('<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="16" cy="10" r="1.6"/></svg>');

let count = 0;
const uid = (part: string) => `ld-${part}-${++count}`;
/** Waits for an element's transitions, which end at once under `prefers-reduced-motion`. */
const settled = (node: Element) => Promise.allSettled(node.getAnimations().map((animation) => animation.finished));
/** Runs after the next frame's layout, once per frame. */
function onResize(nodes: (Element | null)[], run: () => void) {
  let frame = 0;
  const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(run); });
  for (const node of nodes) if (node) observer.observe(node);
  return () => { observer.disconnect(); cancelAnimationFrame(frame); };
}

abstract class LedeElement extends HTMLElement {
  /** What the element rendered into itself. Any other child belongs to the page and goes to `place`. */
  protected parts: Element[] = [];
  private stop: (() => void) | undefined;

  connectedCallback() {
    if (!this.parts.length) this.build();
    else this.adopt();
    const observer = new MutationObserver(() => this.adopt());
    observer.observe(this, { childList: true });
    const end = this.start?.();
    this.stop = () => { observer.disconnect(); end?.(); };
  }

  disconnectedCallback() { this.stop?.(); this.stop = undefined; }

  attributeChangedCallback() { this.refresh(); }

  /** Writes the current values again, once there is something to write them to. */
  refresh() { if (this.parts.length) this.update(); }

  /** An attribute's text, or null when it's missing or empty. */
  protected text(name: string) { return this.getAttribute(name) || null; }

  private build() {
    const kids = [...this.childNodes].filter((node) => !this.parts.includes(node as Element));
    this.parts = this.render(kids);
    this.replaceChildren(...this.parts);
    this.update();
  }

  /** Children the page added after the first render: into place, or a fresh render when the first one was cleared. */
  private adopt() {
    if (this.parts.some((part) => part.parentNode !== this)) return this.build();
    const all = [...this.childNodes];
    const added = all.filter((node) => !this.parts.includes(node as Element));
    if (!added.length) return;
    const start = all.indexOf(this.parts[0]);
    this.place(added.filter((node) => all.indexOf(node) > start), 'append');
    this.place(added.filter((node) => all.indexOf(node) < start), 'prepend');
    this.update();
  }

  /** Builds the parts, taking in the children the page wrote. */
  protected abstract render(kids: ChildNode[]): Element[];
  /** Writes the attributes' current values into the parts. */
  protected update() {}
  /** Puts children added later where `render` put the first ones, after them or before. */
  protected place(_kids: ChildNode[], _at: 'append' | 'prepend') {}
  /** Starts listeners that end when the element leaves the page. */
  protected start?(): (() => void) | void;
}

/** Shows `text` in `node`, or hides the node when there's none. */
function show(node: HTMLElement, text: string | null) {
  if (node.textContent !== (text ?? '')) node.textContent = text;
  node.hidden = text == null;
}

/**
 * `<ld-page heading summary width="flow|narrow|full">`: the themed page, its `<main>` and its `<h1>`. Its children are
 * the page's sections. It sets `data-theme` on `<html>` from the reader's settings, or from the `light` or `dark` that
 * the page or a claude.ai viewer sets there.
 */
class Page extends LedeElement {
  static observedAttributes = ['heading', 'summary', 'width'];
  private heading = el('h1', { class: 'text-large-title ld-page-title', tabindex: -1 });
  private summary = el('p', { class: 'ld-page-summary' });
  private header = el('header', { class: 'ld-page-header' }, el('div', { class: 'ld-page-header-row' }, el('div', { class: 'ld-page-header-text' }, this.heading, this.summary)));
  private main = el('main');
  /** The theme the page or a viewer chose, and what this element wrote for it. */
  private chosen: string | undefined;
  private wrote: string | undefined;

  protected render(kids: ChildNode[]) {
    this.classList.add('ld-theme');
    this.dataset.surface ??= 'grouped';
    this.main.replaceChildren(this.header, ...kids);
    return [this.main];
  }
  protected place(kids: ChildNode[], at: 'append' | 'prepend') {
    if (at === 'append') this.main.append(...kids);
    else this.header.after(...kids);
  }
  protected update() {
    const width = this.text('width') ?? 'flow';
    this.main.className = `ld-page ld-stack-lg ld-page-inset${width === 'full' ? '' : ` ld-page-${width}`}`;
    show(this.heading, this.text('heading'));
    show(this.summary, this.text('summary'));
  }
  protected start() {
    const root = document.documentElement;
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const more = matchMedia('(prefers-contrast: more)');
    if (root.dataset.theme !== this.wrote) this.chosen = root.dataset.theme;
    const apply = () => {
      const base = this.chosen || (dark.matches ? 'dark' : 'light');
      this.wrote = more.matches && !base.endsWith('-hc') ? `${base}-hc` : base;
      if (root.dataset.theme !== this.wrote) root.dataset.theme = this.wrote;
      // This element's own write isn't a choice. Any other is, even of the theme already showing.
      observer.takeRecords();
    };
    const observer = new MutationObserver(() => { this.chosen = root.dataset.theme; apply(); });
    apply();
    observer.observe(root, { attributeFilter: ['data-theme'] });
    dark.addEventListener('change', apply);
    more.addEventListener('change', apply);
    return () => {
      observer.disconnect();
      dark.removeEventListener('change', apply);
      more.removeEventListener('change', apply);
    };
  }
}

const TABBABLE = ':is(a[href], button, input, select, textarea, [tabindex]):not(:disabled, [tabindex="-1"])';

/** `<ld-list heading summary footer empty level="2">`: a titled group of `<ld-row>`s. `empty` shows when it has none. */
class List extends LedeElement {
  static observedAttributes = ['heading', 'summary', 'footer', 'empty'];
  private titleId = uid('list');
  private heading!: HTMLHeadingElement;
  private summary = el('p', { class: 'ld-list-summary' });
  private header = el('header', { class: 'ld-list-header' }, this.summary);
  private rows = el('div', { class: 'ld-list-body' });
  private none = el('p', { class: 'ld-list-body ld-list-empty' });
  private footer = el('p', { class: 'ld-list-footer' });
  private section = el('section', { class: 'ld-list' }, this.header, this.rows, this.none, this.footer);

  protected render(kids: ChildNode[]) {
    this.heading ??= el(`h${this.text('level') ?? 2}` as 'h2', { class: 'ld-list-title', id: this.titleId });
    this.header.prepend(this.heading);
    this.rows.replaceChildren(...kids);
    return [this.section];
  }
  protected place(kids: ChildNode[], at: 'append' | 'prepend') { this.rows[at](...kids); }
  protected update() {
    const heading = this.text('heading');
    show(this.heading, heading);
    show(this.summary, this.text('summary'));
    show(this.footer, this.text('footer'));
    this.header.hidden = this.heading.hidden && this.summary.hidden;
    if (heading) this.section.setAttribute('aria-labelledby', this.titleId);
    else this.section.removeAttribute('aria-labelledby');
    const empty = !this.rows.childElementCount;
    show(this.none, empty ? this.text('empty') : null);
    this.rows.hidden = empty && !this.none.hidden;
    // A list with no items isn't one to a screen reader, so the role comes with the first row.
    if (empty) this.rows.removeAttribute('role');
    else this.rows.setAttribute('role', 'list');
  }
  protected start() {
    // The control that last had focus in a row, so a row that leaves with it hands focus to its neighbor.
    let last: Element | null = null;
    const focused = (event: Event) => { last = event.target as Element; };
    // Focus that left on its own, such as by a press on plain text, stays gone. A row taken away isn't in the page by
    // the time this runs, and a window that lost focus gives it back.
    const left = ({ target }: Event) => queueMicrotask(() => {
      if (last === target && last?.isConnected && last !== document.activeElement && document.hasFocus()) last = null;
    });
    const observer = new MutationObserver((records) => {
      this.update();
      for (const { removedNodes, nextSibling, previousSibling } of records) {
        const held = [...removedNodes].some((row) => !row.isConnected && row.contains(last));
        if (!held || (document.activeElement && document.activeElement !== document.body)) continue;
        last = null;
        for (const [from, step] of [[nextSibling, 'nextElementSibling'], [previousSibling, 'previousElementSibling']] as const) {
          let row = from instanceof Element ? from : from?.parentNode ? (from as ChildNode & NonDocumentTypeChildNode)[step] : null;
          for (; row; row = row[step]) {
            const target = row.querySelector<HTMLElement>('.ld-row-target') ?? row.querySelector<HTMLElement>(TABBABLE);
            if (target) return target.focus();
          }
        }
        if (this.heading.hidden) {
          const next = [...document.querySelectorAll<HTMLElement>(TABBABLE)].find((node) => this.compareDocumentPosition(node) === Node.DOCUMENT_POSITION_FOLLOWING && node.checkVisibility());
          return next?.focus();
        }
        this.heading.tabIndex = -1;
        this.heading.focus();
      }
    });
    this.rows.addEventListener('focusin', focused);
    this.rows.addEventListener('focusout', left);
    observer.observe(this.rows, { childList: true });
    return () => { this.rows.removeEventListener('focusin', focused); this.rows.removeEventListener('focusout', left); observer.disconnect(); };
  }
}

/**
 * `<ld-row heading subtitle value href current>`: one row. With `href` the whole row is its link. A child is its
 * trailing control, such as an `<ld-switch>` or an `<ld-menu>`, and a child with `slot="leading"` is its icon and one
 * with `slot="value"`, such as a status, is its value.
 */
class Row extends LedeElement {
  static observedAttributes = ['heading', 'subtitle', 'value', 'href', 'current'];
  private heading = el('span', { class: 'ld-row-title' });
  private subtitle = el('span', { class: 'ld-row-subtitle' });
  private value = el('span', { class: 'ld-row-value' });
  private leading = el('span', { class: 'ld-row-leading', 'aria-hidden': 'true' });
  private main = el('span', { class: 'ld-row-main' }, this.heading);
  private trailing = el('span', { class: 'ld-row-trailing' });
  private chevron = chevron('ld-row-chevron');
  private primary: HTMLElement = el('span');
  private row = el('div', { class: 'ld-row' });

  protected render(kids: ChildNode[]) {
    this.classList.add('ld-row-wrap');
    this.trailing.replaceChildren();
    this.leading.replaceChildren();
    this.value.replaceChildren();
    this.place(kids);
    return [this.row];
  }
  protected place(kids: ChildNode[]) {
    for (const kid of kids) {
      if (kid instanceof Element && kid.slot === 'leading') this.leading.append(kid);
      else if (kid instanceof Element && kid.slot === 'value') this.value.replaceChildren(kid);
      else if (kid instanceof Element || kid.textContent?.trim()) this.trailing.append(kid);
      else kid.remove();
    }
  }
  protected update() {
    const href = this.getAttribute('href');
    const tag = href == null ? 'span' : 'a';
    if (this.primary.localName !== tag || !this.primary.className) this.primary = el(tag, { class: `ld-row-primary${href == null ? '' : ' ld-row-target'}` });
    if (href != null) {
      this.primary.setAttribute('href', href);
      if (this.hasAttribute('current')) this.primary.setAttribute('aria-current', 'page');
      else this.primary.removeAttribute('aria-current');
    }
    this.heading.textContent = this.text('heading');
    this.subtitle.textContent = this.text('subtitle');
    if (!this.value.firstElementChild) this.value.textContent = this.text('value');
    // lede.css lays a row out by which parts it holds, so a part with nothing in it isn't there.
    const some = (...parts: Element[]) => parts.filter((part) => part === this.heading || part.childNodes.length);
    this.main.replaceChildren(...some(this.heading, this.subtitle));
    const primary = [...some(this.leading), this.main, ...some(this.value)];
    if (primary.length !== this.primary.childNodes.length || primary.some((part, i) => this.primary.childNodes[i] !== part)) this.primary.replaceChildren(...primary);
    const row = [this.primary, ...some(this.trailing), ...(href == null ? [] : [this.chevron])];
    // Moving a control would drop its focus, so the row changes only when its parts do.
    if (row.length !== this.row.childNodes.length || row.some((part, i) => this.row.childNodes[i] !== part)) this.row.replaceChildren(...row);
    this.classList.toggle('ld-row-lead', this.leading.childNodes.length > 0);
    // A switch or a menu in the row takes its name from the heading.
    for (const kid of this.trailing.children) if (kid instanceof LedeElement) kid.refresh();
  }
  protected start() {
    if (this.closest('.ld-list-body')) this.setAttribute('role', 'listitem');
  }
}

/**
 * `<ld-menu label>` around `<button>`s: a row's ••• menu. Give each button its own `click` listener. `data-tone="critical"`
 * marks one that destroys something. Its name comes from the row's heading when it has no `label`.
 */
class Menu extends LedeElement {
  static observedAttributes = ['label'];
  private trigger = el('button', { type: 'button', class: 'ld-row-more', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, dots());
  private menu = el('div', { class: 'ld-menu', id: uid('menu'), role: 'menu', popover: 'auto', tabindex: -1 });
  private typed = '';
  private typing = 0;
  /** Where the trigger was when the menu was placed beside it. */
  private placedBy?: DOMRect;

  protected render(kids: ChildNode[]) {
    this.trigger.setAttribute('aria-controls', this.menu.id);
    this.menu.replaceChildren(...kids);
    return [this.trigger, this.menu];
  }
  protected place(kids: ChildNode[], at: 'append' | 'prepend') { this.menu[at](...kids); }
  protected update() {
    const row = this.closest('ld-row')?.getAttribute('heading');
    const name = this.text('label') ?? (row ? `More actions for ${row}` : 'More actions');
    this.trigger.setAttribute('aria-label', name);
    this.menu.setAttribute('aria-label', name);
    for (const item of this.items()) {
      item.classList.add('ld-menu-item');
      item.classList.toggle('ld-menu-item-critical', item.dataset.tone === 'critical');
      item.type = 'button';
      item.setAttribute('role', 'menuitem');
      item.tabIndex = -1;
    }
  }
  private items() { return [...this.menu.querySelectorAll('button')]; }
  private enabled() { return this.items().filter((item) => !item.disabled && !item.hidden); }
  private light(item: HTMLElement | undefined) {
    for (const other of this.items()) other.toggleAttribute('data-highlighted', other === item);
    if (item) item.focus({ preventScroll: true });
  }
  private open(at: 'first' | 'last' | 'menu') {
    this.update();
    // Safari doesn't focus a pressed button, and closing returns focus to where it was.
    this.trigger.focus({ preventScroll: true });
    this.menu.showPopover();
    const box = this.trigger.getBoundingClientRect();
    this.placedBy = box;
    const { offsetWidth: width, offsetHeight: height } = this.menu;
    const gap = 6;
    const page = document.documentElement;
    const below = box.bottom + gap + height <= page.clientHeight || box.top - gap - height < 0;
    this.menu.style.left = `${Math.max(gap, Math.min(box.right, page.clientWidth - gap) - width)}px`;
    this.menu.style.top = `${below ? box.bottom + gap : box.top - gap - height}px`;
    const enabled = this.enabled();
    if (at === 'menu') this.menu.focus({ preventScroll: true });
    else this.light(enabled.at(at === 'first' ? 0 : -1));
  }
  protected start() {
    const { trigger, menu } = this;
    const end = new AbortController();
    const { signal } = end;
    // A press on the trigger closes an open `popover="auto"` before the click arrives, so the click would open it again.
    let wasOpen = false;
    trigger.addEventListener('pointerdown', () => { wasOpen = menu.matches(':popover-open'); }, { signal });
    trigger.addEventListener('click', (event) => {
      if (!wasOpen) this.open(event.detail === 0 ? 'first' : 'menu');
      wasOpen = false;
    }, { signal });
    trigger.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      this.open(event.key === 'ArrowDown' ? 'first' : 'last');
    }, { signal });
    menu.addEventListener('toggle', (event) => {
      const open = (event as ToggleEvent).newState === 'open';
      trigger.setAttribute('aria-expanded', String(open));
      trigger.toggleAttribute('data-popup-open', open);
      if (!open) this.light(undefined);
    }, { signal });
    menu.addEventListener('pointermove', (event) => {
      const item = (event.target as Element).closest('button');
      if (item && !item.disabled && !item.hasAttribute('data-highlighted')) this.light(item);
    }, { signal });
    menu.addEventListener('keydown', (event) => {
      const items = this.enabled();
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      const { key } = event;
      const to = key === 'ArrowDown' ? items[(at + 1) % items.length] : key === 'ArrowUp' ? items.at(at < 0 ? -1 : at - 1)
        : key === 'Home' ? items[0] : key === 'End' ? items.at(-1) : undefined;
      if (to) { event.preventDefault(); this.light(to); return; }
      if (key === 'Tab') { menu.hidePopover(); return; }
      if (key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || (key === ' ' && !this.typed)) return;
      event.preventDefault();
      clearTimeout(this.typing);
      this.typing = window.setTimeout(() => { this.typed = ''; }, 500);
      this.typed += key.toLowerCase();
      this.light(items.find((item) => item.textContent!.trim().toLowerCase().startsWith(this.typed)) ?? items[at]);
    }, { signal });
    // Closed on the way down, before the item's own listener runs, so a dialog it opens returns focus to the trigger.
    // When the listener takes the row away, `<ld-list>` places focus.
    menu.addEventListener('click', (event) => {
      if (!(event.target as Element).closest('button') || !menu.matches(':popover-open')) return;
      menu.hidePopover();
      trigger.focus({ preventScroll: true });
    }, { capture: true, signal });
    // It's placed once, when it opens, so it closes when what it points at moves. Safari reports the scroll that brought
    // the trigger into view after the menu has opened, and by then the trigger is still where the menu was placed.
    const close = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
    const scrolled = () => {
      const { left, top } = trigger.getBoundingClientRect();
      if (left !== this.placedBy?.left || top !== this.placedBy.top) close();
    };
    addEventListener('scroll', scrolled, { capture: true, passive: true, signal });
    addEventListener('resize', close, { signal });
    return () => { end.abort(); clearTimeout(this.typing); };
  }
}

/** Copies an element's attributes to the native control inside it, less the ones the element reads itself. */
function forward(from: Element, to: Element, own: string[]) {
  for (const { name, value } of from.attributes) {
    // An inline handler stays on the element, which the control's events bubble to.
    if (!own.includes(name) && !name.startsWith('on')) to.setAttribute(name, value);
  }
  // The page can find the control by an id of its own, and so can a script that restores what a reader typed.
  if (from.id && !to.id) to.id = `${from.id}-input`;
}
/** Mirrors attributes that change after the first render. */
function mirror(from: Element, to: Element, names: string[]) {
  for (const name of names) {
    const value = from.getAttribute(name);
    if (value === null) to.removeAttribute(name);
    else if (to.getAttribute(name) !== value) to.setAttribute(name, value);
  }
}

/** The native attributes a page can change later, as on the control itself: `checked` and `value` are what a reset goes back to. */
const SWITCH = ['checked', 'disabled', 'name', 'required', 'value'];
const FIELD = ['disabled', 'max', 'maxlength', 'min', 'name', 'placeholder', 'readonly', 'required', 'type', 'value'];

/**
 * `<ld-switch label name checked disabled>`, or around your own `<label>` and `<input type="checkbox">`. The input is
 * native, so it submits and resets with its form, and `change` bubbles. `checked` is live as a property. In an
 * `<ld-row>` it takes the row's heading as its name.
 */
class Switch extends LedeElement {
  static observedAttributes = ['label', 'aria-label', ...SWITCH];
  /** The native checkbox. */
  input!: HTMLInputElement;
  private label = el('span', { class: 'ld-switch-label' });
  private own = false;
  private name: string | null = null;

  protected render() {
    const input = this.querySelector('input');
    this.own = !!input;
    if (input) show(this.label, input.closest('label')?.textContent?.trim() || this.text('label'));
    this.input = input ?? el('input');
    if (!input) forward(this, this.input, ['label', 'class', 'id', 'style', 'slot', 'hidden']);
    this.input.type = 'checkbox';
    this.input.classList.add('ld-switch-input');
    this.input.setAttribute('role', 'switch');
    return [el('label', { class: 'ld-switch' }, this.label,
      el('span', { class: 'ld-switch-box' }, this.input, el('span', { class: 'ld-switch-track', 'aria-hidden': 'true' }, el('span', { class: 'ld-switch-knob' }))))];
  }
  protected update() {
    if (!this.own) {
      show(this.label, this.text('label'));
      mirror(this, this.input, SWITCH);
    }
    // The name belongs on the input alone: the element around it has no role to name.
    if (this.text('aria-label')) { this.name = this.text('aria-label'); this.removeAttribute('aria-label'); }
    const name = this.name ?? (this.own || !this.label.hidden ? null : this.closest('ld-row')?.getAttribute('heading'));
    if (name) this.input.setAttribute('aria-label', name);
    else if (!this.own) this.input.removeAttribute('aria-label');
  }
  get checked() { return this.input ? this.input.checked : this.hasAttribute('checked'); }
  set checked(on: boolean) { if (this.input) this.input.checked = on; else this.toggleAttribute('checked', on); }
}

/** One option of `<ld-segmented>`: its value, and its label when that differs. */
type Option = string | { value: string; label: string };

/**
 * `<ld-segmented label options="Day, Week, Month" value name block>`: one of a few options, as native radios. Set the
 * `options` property to `{ value, label }` objects when they differ. `change` bubbles, and `value` is live.
 */
class Segmented extends LedeElement {
  static observedAttributes = ['label', 'options', 'value', 'disabled', 'block', 'size'];
  private legend = el('legend', { class: 'ld-sr-only' });
  private thumb = el('span', { class: 'ld-seg-thumb', 'aria-hidden': 'true' });
  private set = el('fieldset', { class: 'ld-seg' }, this.legend, this.thumb);
  private given: Option[] | undefined;
  private drawn = '';
  private placed = '';
  private asked: string | null = null;
  private group = uid('seg');

  protected render() { return [this.set]; }
  get options(): Option[] { return this.given ?? (this.text('options') ?? '').split(',').map((option) => option.trim()).filter(Boolean); }
  set options(options: Option[]) { this.given = options; this.refresh(); }
  private radios() { return [...this.set.querySelectorAll('input')]; }
  get value(): string { return this.parts.length ? this.radios().find((radio) => radio.checked)?.value ?? '' : this.text('value') ?? ''; }
  set value(value: string) {
    if (!this.parts.length) { this.setAttribute('value', value); return; }
    for (const radio of this.radios()) radio.checked = radio.value === value;
    this.fit();
  }
  protected update() {
    this.legend.textContent = this.text('label');
    this.set.disabled = this.hasAttribute('disabled');
    this.set.classList.toggle('ld-seg-block', this.hasAttribute('block'));
    this.set.classList.toggle('ld-seg-sm', this.getAttribute('size') === 'sm');
    const options = this.options.map((option) => (typeof option === 'string' ? { value: option, label: option } : option));
    const key = JSON.stringify(options);
    if (key !== this.drawn) {
      const kept = this.drawn && this.value;
      this.drawn = key;
      const wanted = [kept, this.text('value')].find((value) => options.some((option) => option.value === value)) ?? options[0]?.value;
      const name = this.text('name') ?? this.group;
      for (const item of this.set.querySelectorAll('label')) item.remove();
      this.set.append(...options.map(({ value, label }, i) => el('label', { class: 'ld-seg-item' },
        el('input', { type: 'radio', class: 'ld-seg-input', id: `${this.id || name}-${i + 1}`, name, value, form: this.text('form'), required: this.hasAttribute('required'), checked: value === wanted }),
        el('span', { class: 'ld-seg-label' }, label))));
      if (this.isConnected) this.watch();
    } else if (this.text('value') !== this.asked) this.value = this.text('value') ?? '';
    this.asked = this.text('value');
    this.fit();
  }
  /**
   * Narrows the labels' insets and then stacks them when they don't fit side by side, and puts the thumb over the
   * checked one. The thumb slides only when the value changes, as in the React component.
   */
  private fit() {
    const { set, thumb } = this;
    if (!set.clientWidth) return;
    delete set.dataset.fit;
    for (const fit of ['tight', 'stacked']) {
      if (set.scrollWidth <= set.clientWidth + 1) break;
      set.dataset.fit = fit;
    }
    const at = this.radios().findIndex((radio) => radio.checked);
    const item = set.querySelectorAll<HTMLElement>('.ld-seg-item')[at];
    thumb.hidden = !item;
    if (!item) { this.placed = ''; return; }
    const box = [item.offsetLeft - thumb.offsetLeft, item.offsetTop - thumb.offsetTop, item.offsetWidth, item.offsetHeight];
    const place = `${at}:${box.join(' ')}`;
    if (place === this.placed) return;
    const slide = this.placed !== '' && !this.placed.startsWith(`${at}:`);
    this.placed = place;
    if (!slide) thumb.style.transition = 'none';
    ['x', 'y', 'w', 'h'].forEach((side, i) => thumb.style.setProperty(`--ld-seg-${side}`, `${box[i]}px`));
    if (!slide) { void thumb.offsetWidth; thumb.style.transition = ''; }
  }
  private unwatch: (() => void) | undefined;
  private watch() {
    this.unwatch?.();
    this.unwatch = onResize([this.set, this.parentElement, ...this.set.querySelectorAll('.ld-seg-item')], () => this.fit());
  }
  protected start() {
    const fit = () => this.fit();
    // A form's reset changes its radios after the event.
    const reset = (event: Event) => { if (event.target === this.radios()[0]?.form) setTimeout(fit); };
    this.addEventListener('change', fit);
    document.addEventListener('reset', reset);
    this.watch();
    return () => { this.removeEventListener('change', fit); document.removeEventListener('reset', reset); this.unwatch?.(); };
  }
}

/**
 * `<ld-disclosure heading summary meta level="3" open variant="plain">` around its next level. Fires `openchange`, with
 * `event.detail.open`, when the reader opens or closes it. `open` is live as an attribute and a property.
 */
class Disclosure extends LedeElement {
  static observedAttributes = ['heading', 'summary', 'meta', 'open', 'variant'];
  private heading = el('span', { class: 'ld-disc-title' });
  private summary = el('span', { class: 'ld-disc-summary' });
  private meta = el('span', { class: 'ld-disc-meta' });
  private button = el('button', { type: 'button', class: 'ld-disc-head' }, el('span', { class: 'ld-disc-text' }, this.heading, this.summary), this.meta, chevron('ld-disc-chevron'));
  private body = el('div', { class: 'ld-disc-body' });
  private panel = el('div', { class: 'ld-disc-panel', id: uid('disc') }, this.body);
  private section = el('section', { class: 'ld-disc' }, this.panel);
  private shown: boolean | undefined;

  protected render(kids: ChildNode[]) {
    this.button.setAttribute('aria-controls', this.panel.id);
    this.body.replaceChildren(...kids);
    if (!this.button.parentElement) this.section.prepend(el(`h${this.text('level') ?? 3}` as 'h3', { class: 'ld-disc-heading' }, this.button));
    return [this.section];
  }
  protected place(kids: ChildNode[], at: 'append' | 'prepend') { this.body[at](...kids); }
  protected update() {
    this.section.classList.toggle('ld-disc-plain', this.getAttribute('variant') === 'plain');
    show(this.heading, this.text('heading'));
    show(this.summary, this.text('summary'));
    show(this.meta, this.text('meta'));
    const open = this.open;
    if (open === this.shown) return;
    const first = this.shown === undefined;
    this.shown = open;
    this.button.setAttribute('aria-expanded', String(open));
    this.button.toggleAttribute('data-panel-open', open);
    void this.slide(open, first);
  }
  /** Opens or closes the panel over lede.css's transition. Closed, find-in-page still reaches it. */
  private async slide(open: boolean, first: boolean) {
    const { panel } = this;
    const size = (height: string) => panel.style.setProperty('--collapsible-panel-height', height);
    if (!first) {
      const edge = open ? 'data-starting-style' : 'data-ending-style';
      panel.removeAttribute('hidden');
      panel.removeAttribute('data-ending-style');
      size(`${this.body.offsetHeight}px`);
      if (open) panel.setAttribute(edge, '');
      void panel.offsetHeight;
      panel.toggleAttribute(edge, !open);
      await settled(panel);
      if (this.shown !== open) return;
      panel.removeAttribute('data-ending-style');
    }
    size('auto');
    if (!open) panel.setAttribute('hidden', 'until-found');
  }
  get open() { return this.hasAttribute('open'); }
  set open(open: boolean) { this.toggleAttribute('open', open); }
  protected start() {
    const toggle = (open: boolean) => {
      this.open = open;
      this.dispatchEvent(new CustomEvent('openchange', { detail: { open }, bubbles: true }));
    };
    const press = () => toggle(!this.open);
    const found = () => toggle(true);
    this.button.addEventListener('click', press);
    this.panel.addEventListener('beforematch', found);
    return () => { this.button.removeEventListener('click', press); this.panel.removeEventListener('beforematch', found); };
  }
}

/**
 * `<ld-alert-dialog trigger heading description confirm cancel tone="critical">`: a question before an action. Fires
 * `confirm` when the reader confirms. Without a `trigger`, open it with `show()`.
 */
class AlertDialog extends LedeElement {
  static observedAttributes = ['trigger', 'heading', 'description', 'confirm', 'cancel', 'tone'];
  private button = el('button', { type: 'button', 'aria-haspopup': 'dialog' });
  private heading = el('h2', { class: 'ld-dialog-title', id: uid('dialog-title') });
  private description = el('p', { class: 'ld-dialog-description', id: uid('dialog-text') });
  private no = el('button', { type: 'button', class: 'ld-btn ld-btn-gray' });
  private yes = el('button', { type: 'button' });
  private dialog = el('dialog', { class: 'ld-dialog', role: 'alertdialog', 'aria-labelledby': this.heading.id },
    this.heading, this.description, el('div', { class: 'ld-dialog-actions' }, this.no, this.yes));

  protected render() { return [this.button, this.dialog]; }
  protected update() {
    const tone = this.critical ? ' ld-btn-critical' : '';
    this.button.className = `ld-btn ld-btn-gray${tone}`;
    this.yes.className = `ld-btn ld-btn-filled${tone}`;
    show(this.button, this.text('trigger'));
    show(this.heading, this.text('heading'));
    show(this.description, this.text('description'));
    this.no.textContent = this.text('cancel') ?? 'Cancel';
    this.yes.textContent = this.text('confirm') ?? 'OK';
    if (this.description.hidden) this.dialog.removeAttribute('aria-describedby');
    else this.dialog.setAttribute('aria-describedby', this.description.id);
  }
  private get critical() { return this.getAttribute('tone') === 'critical'; }
  /** Opens the dialog, with focus on Cancel when `tone` is `critical` and on the confirm button otherwise. */
  show() {
    if (this.dialog.open) return;
    this.dialog.showModal();
    // From script, since a browser refuses `autofocus` in another site's frame, such as a Claude artifact's.
    (this.critical ? this.no : this.yes).focus();
  }
  protected start() {
    const open = () => { this.button.focus({ preventScroll: true }); this.show(); };
    const cancel = () => this.dialog.close();
    // Closed first, so focus is back where it was and a listener can move it on.
    const confirm = () => { this.dialog.close(); this.dispatchEvent(new CustomEvent('confirm', { bubbles: true })); };
    this.button.addEventListener('click', open);
    this.no.addEventListener('click', cancel);
    this.yes.addEventListener('click', confirm);
    return () => {
      this.button.removeEventListener('click', open);
      this.no.removeEventListener('click', cancel);
      this.yes.removeEventListener('click', confirm);
    };
  }
}

/**
 * `<ld-text-field label hint error rows size="lg">` with any attribute of `<input>`, such as `name`, `type` and
 * `required`, which go on the native input. `rows` makes it a `<textarea>`. Set `error` to mark it invalid and say how
 * to fix it. `value` is live as a property.
 */
class TextField extends LedeElement {
  static observedAttributes = ['label', 'hint', 'error', 'size', ...FIELD];
  /** The native control. */
  input!: HTMLInputElement | HTMLTextAreaElement;
  private label = el('label', { class: 'ld-field-label' });
  private hint = el('p', { class: 'ld-field-hint', id: uid('hint') });

  protected render() {
    const long = this.hasAttribute('rows');
    this.input = el(long ? 'textarea' : 'input');
    forward(this, this.input, ['label', 'hint', 'error', 'size', 'class', 'id', 'style', 'slot', 'hidden', ...(long ? ['value'] : [])]);
    if (long) (this.input as HTMLTextAreaElement).defaultValue = this.getAttribute('value') ?? '';
    this.input.classList.add('ld-field-input');
    this.input.id ||= uid('field');
    this.label.htmlFor = this.input.id;
    this.field.append(this.label, this.input, this.hint);
    return [this.field];
  }
  private field = el('div', { class: 'ld-field' });
  protected update() {
    const error = this.text('error');
    this.label.textContent = this.text('label');
    show(this.hint, error ?? this.text('hint'));
    mirror(this, this.input, this.input.localName === 'textarea' ? FIELD.filter((name) => name !== 'value') : FIELD);
    this.field.classList.toggle('ld-field-lg', this.getAttribute('size') === 'lg');
    this.field.toggleAttribute('data-invalid', !!error);
    this.input.toggleAttribute('data-invalid', !!error);
    if (error) this.input.setAttribute('aria-invalid', 'true');
    else this.input.removeAttribute('aria-invalid');
    if (this.hint.hidden) this.input.removeAttribute('aria-describedby');
    else this.input.setAttribute('aria-describedby', this.hint.id);
  }
  get value() { return this.input ? this.input.value : this.getAttribute('value') ?? ''; }
  set value(value: string) { if (this.input) this.input.value = value; else this.setAttribute('value', value); }
  /** Focuses the native control. */
  focus(options?: FocusOptions) { this.input?.focus(options); }
}

const ELEMENTS = {
  'ld-page': Page, 'ld-list': List, 'ld-row': Row, 'ld-menu': Menu, 'ld-switch': Switch, 'ld-segmented': Segmented,
  'ld-disclosure': Disclosure, 'ld-alert-dialog': AlertDialog, 'ld-text-field': TextField,
};
// An element reads its children when it's defined, so a script in the head waits for the page.
function defineAll() {
  for (const [name, element] of Object.entries(ELEMENTS)) if (!customElements.get(name)) customElements.define(name, element);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', defineAll);
else defineAll();
