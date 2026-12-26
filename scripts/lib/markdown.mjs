// The small part of Markdown that docs/ uses. All text is escaped before any tag is added.
import { escapeHtml } from './util.mjs';

function inline(text, link) {
  return escapeHtml(text)
    .split(/(`[^`]+`)/)
    .map((part) => (/^`.+`$/.test(part)
      ? `<code>${part.slice(1, -1)}</code>`
      : part
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\[([^\]]+)\]\(((?:https:\/\/|page:)[^\s)]+)\)/g, (_, label, href) => link(href, label))))
    .join('');
}

export const slug = (text) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export function markdown(source, link) {
  const out = [];
  let list = null;
  let code = null;
  const close = () => { if (list) out.push(`</${list}>`); list = null; };
  for (const line of source.split(/\r?\n/)) {
    if (line.startsWith('```')) {
      close();
      if (code) { out.push(`<pre tabindex="0"><code>${escapeHtml(code.join('\n'))}</code></pre>`); code = null; } else code = [];
      continue;
    }
    if (code) { code.push(line); continue; }
    const heading = /^(#{1,3})\s+(.+)/.exec(line);
    const item = /^(-|\d+\.)\s+(.+)/.exec(line);
    if (heading) {
      close();
      const level = heading[1].length;
      out.push(`<h${level}${level > 1 ? ` id="${slug(heading[2])}"` : ''}>${inline(heading[2], link)}</h${level}>`);
    } else if (item) {
      const kind = item[1] === '-' ? 'ul' : 'ol';
      if (list !== kind) { close(); out.push(`<${kind}>`); list = kind; }
      out.push(`<li>${inline(item[2], link)}</li>`);
    } else {
      close();
      if (line.trim()) out.push(`<p>${inline(line, link)}</p>`);
    }
  }
  close();
  return out.join('\n');
}
