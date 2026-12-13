// Copying a code block's text, with no React and no imports, so `lede-copy.js` can carry it to a page of plain markup.
// CodeBlock and CopyButton use `copyText`; `enhanceCodeBlocks` gives CodeBlock's static markup the same button.

/** How a copy ended: on the clipboard, or selected on the page for the reader to copy, where the page may not write it. */
export type CopyResult = 'copied' | 'selected';

/** What the button says after a press, by result. `selected` names the key for the reader's platform. */
export function copyStatus(result: CopyResult): string {
  if (result === 'copied') return 'Copied';
  // A touch screen has no keys to name: the selection's own menu copies it.
  if (typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches) return 'Selected';
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  return `Press ${mac ? '⌘C' : 'Ctrl+C'}`;
}

/** Selects an element's text on the page. */
function select(el: Element) {
  const selection = getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * Puts `text` on the clipboard. Where the Clipboard API is missing or refused, as in a sandboxed frame such as a Claude
 * artifact, it tries the browser's copy command on a hidden copy of the text; where that fails too it selects `fallback`
 * on the page, when given, so the reader can copy it themselves, and resolves `'selected'`.
 */
export async function copyText(text: string, fallback?: Element | null): Promise<CopyResult> {
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    // The copy command needs a selection: a hidden field holds the text, so the reader's own selection is all that moves.
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    const focused = document.activeElement as HTMLElement | null;
    // Beside the code, so a popup or dialog that holds it keeps focus inside.
    (fallback?.parentElement ?? document.body).append(field);
    field.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    field.remove();
    focused?.focus({ preventScroll: true });
    if (ok) return 'copied';
    if (fallback) select(fallback);
    return 'selected';
  }
}

/** The copy and check glyphs, 16×16 in `currentColor`, as CodeBlock draws them. */
export const COPY_ICON = '<path d="M5.5 5.5V3.75c0-.69.56-1.25 1.25-1.25h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25H10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="2.5" y="5.5" width="8" height="8" rx="1.25" stroke="currentColor" stroke-width="1.5"/>';
export const CHECK_ICON = '<path d="m3 8.5 3.25 3.25L13 5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>';

/**
 * The button's name: “Copy <what>”, and after a press its words first, as a voice command names it: “Copied <what>” or
 * “Press ⌘C to copy <what>”, or on a touch screen “Selected <what>”.
 */
export function copyName(what: string, result?: CopyResult): string {
  if (!result) return `Copy ${what}`;
  const said = copyStatus(result);
  return said.startsWith('Press') ? `${said} to copy ${what}` : `${said} ${what}`;
}

/** How long the button shows its result before it's a copy button again. */
export const COPY_RESET_MS = 2000;

const svg = (paths: string) => `<svg viewBox="0 0 16 16" fill="none">${paths}</svg>`;
// One listener per page, though lede.js and lede-copy.js each carry this file.
const LISTENING = Symbol.for('lede.copy.listening');

/**
 * Gives every CodeBlock in `root` that's static markup a copy button, as the React CodeBlock renders once it mounts. A
 * block with `data-copy` already has one, or turned it off with `data-copy="off"`. `lede.js` and `lede-copy.js` run this
 * on the page when it loads; call it again after adding blocks.
 */
export function enhanceCodeBlocks(root: ParentNode = document) {
  for (const figure of root.querySelectorAll<HTMLElement>('figure.ld-code:not([data-copy])')) {
    const pre = figure.querySelector('.ld-code-pre');
    if (!pre) continue;
    const what = figure.querySelector('.ld-code-title')?.textContent?.trim() || 'code';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ld-btn ld-btn-gray ld-btn-sm ld-btn-icononly ld-code-copy';
    button.setAttribute('aria-label', copyName(what));
    button.dataset.what = what;
    button.innerHTML = `<span class="ld-btn-icon" aria-hidden="true">${svg(COPY_ICON)}</span><span class="ld-code-copy-status"></span>`;
    const status = document.createElement('span');
    status.className = 'ld-sr-only';
    status.setAttribute('role', 'status');
    pre.after(button, status);
    figure.dataset.copy = 'on';
  }
  const doc = document as Document & { [LISTENING]?: true };
  if (doc[LISTENING]) return;
  doc[LISTENING] = true;
  const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();
  document.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest?.('figure[data-copy="on"] > .ld-code-copy');
    // A React CodeBlock's button handles its own press.
    if (!button || button.hasAttribute('data-react')) return;
    const figure = button.parentElement!;
    const pre = figure.querySelector('.ld-code-pre')!;
    void copyText(pre.textContent ?? '', pre).then((result) => {
      const said = copyStatus(result);
      button.setAttribute('data-state', result);
      button.setAttribute('aria-label', copyName(button.getAttribute('data-what') ?? 'code', result));
      button.querySelector('.ld-btn-icon')!.innerHTML = svg(result === 'copied' ? CHECK_ICON : COPY_ICON);
      button.querySelector('.ld-code-copy-status')!.textContent = said;
      const status = button.nextElementSibling;
      if (status?.getAttribute('role') === 'status') status.textContent = said;
      clearTimeout(timers.get(button));
      timers.set(button, setTimeout(() => {
        button.removeAttribute('data-state');
        button.setAttribute('aria-label', copyName(button.getAttribute('data-what') ?? 'code'));
        button.querySelector('.ld-btn-icon')!.innerHTML = svg(COPY_ICON);
        button.querySelector('.ld-code-copy-status')!.textContent = '';
        if (status?.getAttribute('role') === 'status') status.textContent = '';
      }, COPY_RESET_MS));
    });
  });
}
