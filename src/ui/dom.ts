/** Petite fabrique d'éléments DOM typée. */

type Child = Node | string | null | undefined | false;
type Props = Record<string, string | number | boolean | EventListener | undefined>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = String(v);
    else if (k === 'text') el.textContent = String(v);
    else if (k === 'style') el.setAttribute('style', String(v));
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

export function button(label: string, onClick: () => void, cls = 'note', extra: Props = {}): HTMLButtonElement {
  return h('button', { class: cls, type: 'button', onclick: () => onClick(), ...extra }, label);
}

export function artUrl(name: string): string {
  return `${import.meta.env.BASE_URL}assets/${name}.webp`;
}

/** Fond peint d'un écran, avec dégradé de repli si l'image manque. */
export function backdrop(name: string, accent: string): HTMLDivElement {
  const el = h('div', { class: 'backdrop', style: `--accent:${accent}` });
  const img = new Image();
  img.decoding = 'async';
  img.alt = '';
  img.src = artUrl(name);
  img.onload = () => el.classList.add('ready');
  img.onerror = () => img.remove();
  el.append(img);
  return el;
}
