// Every value placed into an html`...` template is escaped, unless it is itself
// the result of such a template. All HTML of the page has to be created this way.

const ENTITIES = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};

class Html {
  constructor(text) {
    this.text = text;
  }
}

const render = (value) => {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(render).join('');
  if (value === null || value === undefined || value === false) return '';
  return String(value).replace(/[&<>"']/g, char => ENTITIES[char]);
};

export const html = (strings, ...values) =>
  new Html(strings.reduce((text, string, i) => text + render(values[i - 1]) + string));
