const $ = (selector) => document.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

const searchInput = $('.qdb-search');
const sortSelect = $('.qdb-sort');
const checkboxes = $$('.qdb-filter input');
const list = $('.qdb-list');

const queries = $$('.qdb-query').map(element => {
  const { score, language, tags } = element.dataset;
  const text = (selector) => $$(selector, element).map(part => part.textContent).join('\n');
  return {
    element,
    language,
    score: Number(score),
    tags: JSON.parse(tags),
    title: text('.qdb-title'),
    languageLabel: text('.qdb-row-language'),
    content: [
      text('.qdb-title, .qdb-row-name, .qdb-description, .qdb-chip, .qdb-author, .qdb-panel code'), language, tags,
    ].join('\n').toLowerCase(),
  };
});

const byTitle = (a, b) => a.title.localeCompare(b.title, 'en', {ignorePunctuation: true});
const bySeverity = (a, b) => b.score - a.score || byTitle(a, b);
const SORTINGS = new Map([
  ['severity', bySeverity],
  ['severity-asc', (a, b) => a.score - b.score || byTitle(a, b)],
  ['language', (a, b) => a.languageLabel.localeCompare(b.languageLabel, 'en') || bySeverity(a, b)],
  ['title', byTitle],
]);

const selected = (group) => checkboxes.filter(box => box.name === group && box.checked).map(box => box.value);
const visibleQueries = () => queries.filter(({ element }) => !element.hidden);

// The search, filters and sorting live in the URL, so that a view can be shared
const readUrl = () => {
  const params = new URLSearchParams(location.search);
  searchInput.value = params.get('q') || '';
  checkboxes.forEach(box => { box.checked = params.getAll(box.name).includes(box.value); });
  sortSelect.value = SORTINGS.has(params.get('sort')) ? params.get('sort') : 'severity';
};

const writeUrl = () => {
  const params = new URLSearchParams();
  if (searchInput.value) params.set('q', searchInput.value);
  checkboxes.filter(box => box.checked).forEach(box => params.append(box.name, box.value));
  if (sortSelect.value !== 'severity') params.set('sort', sortSelect.value);
  const search = params.toString();
  history.replaceState(null, '', location.pathname + (search && `?${search}`) + location.hash);
};

const updateExpandButton = () => {
  const visible = visibleQueries();
  const button = $('.qdb-expand');
  button.hidden = visible.length === 0;
  button.textContent = visible.every(({ element }) => element.open) ? 'Collapse all' : 'Expand all';
};

const update = () => {
  const words = searchInput.value.toLowerCase().split(/\s+/).filter(Boolean);
  const languages = selected('language');
  const tags = selected('tag');
  const filterCount = languages.length + tags.length;
  const isFiltered = filterCount > 0 || searchInput.value !== '';

  queries.forEach(query => {
    query.element.hidden = !(
      words.every(word => query.content.includes(word))
      && (languages.length === 0 || languages.includes(query.language))
      && (tags.length === 0 || tags.some(tag => query.tags.includes(tag)))
    );
  });
  const count = visibleQueries().length;

  $('.qdb-count').textContent = isFiltered ? `${count} of ${queries.length} queries` : `${queries.length} queries`;
  $('.qdb-clear').hidden = !isFiltered;
  $('.qdb-empty').hidden = count > 0;
  $('.qdb-list-header').hidden = count === 0;
  $('.qdb-search-key').hidden = searchInput.value !== '';
  $$('.qdb-chip').forEach(chip => {
    const active = chip.dataset.group === 'language' ? languages : tags;
    chip.ariaPressed = active.includes(chip.dataset.value);
  });

  const toggle = $('.qdb-filters-toggle');
  const filtersOpen = toggle.ariaExpanded === 'true';
  $('.qdb-filters').classList.toggle('qdb-filters-open', filtersOpen);
  toggle.textContent = (filtersOpen ? 'Hide filters' : 'Show filters')
    + (filterCount > 0 ? ` (${filterCount} active)` : '');

  updateExpandButton();
  writeUrl();
};

const updateSorting = () => {
  const sorting = sortSelect.value;
  list.append(...queries.toSorted(SORTINGS.get(sorting)).map(({ element }) => element));
  $$('.qdb-column').forEach(column => {
    const isActive = column.dataset.sort === sorting.replace('-asc', '');
    column.ariaPressed = isActive;
    column.dataset.direction = !isActive ? '' : sorting === 'severity' ? 'down' : 'up';
  });
  writeUrl();
};

// A link such as #call-to-gets opens that query
const openLinkedQuery = () => {
  const linked = queries.find(({ element }) => `#${encodeURIComponent(element.id)}` === location.hash);
  if (linked) {
    linked.element.open = true;
    linked.element.scrollIntoView();
  }
};

const copyCode = async (button) => {
  try {
    await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Copy failed';
  }
  clearTimeout(button.timer);
  button.timer = setTimeout(() => { button.textContent = 'Copy'; }, 1500);
};

searchInput.addEventListener('input', update);
checkboxes.forEach(box => box.addEventListener('change', update));
sortSelect.addEventListener('change', updateSorting);
window.addEventListener('hashchange', openLinkedQuery);
// "toggle" does not bubble, so it has to be captured
list.addEventListener('toggle', updateExpandButton, true);

$('.qdb-filters-toggle').addEventListener('click', ({ currentTarget }) => {
  currentTarget.ariaExpanded = currentTarget.ariaExpanded !== 'true';
  update();
});

$('.qdb-clear').addEventListener('click', () => {
  searchInput.value = '';
  checkboxes.forEach(box => { box.checked = false; });
  update();
});

$('.qdb-expand').addEventListener('click', () => {
  const visible = visibleQueries();
  const open = !visible.every(({ element }) => element.open);
  visible.forEach(({ element }) => { element.open = open; });
});

$$('.qdb-filter-more').forEach(button => button.addEventListener('click', () => {
  const showAll = button.parentElement.classList.toggle('qdb-show-all');
  button.ariaExpanded = showAll;
  button.textContent = showAll ? button.dataset.less : button.dataset.more;
}));

$$('.qdb-column').forEach(column => column.addEventListener('click', () => {
  const { sort } = column.dataset;
  sortSelect.value = sort === 'severity' && sortSelect.value === 'severity' ? 'severity-asc' : sort;
  updateSorting();
}));

list.addEventListener('click', ({ target }) => {
  if (target.matches('.qdb-copy')) {
    copyCode(target);
  } else if (target.matches('.qdb-chip')) {
    const { group, value } = target.dataset;
    const box = checkboxes.find(box => box.name === group && box.value === value);
    box.checked = !box.checked;
    update();
  }
});

document.addEventListener('keydown', (event) => {
  const isTyping = document.activeElement.matches('input:not([type="checkbox"]), select');
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !isTyping) {
    event.preventDefault();
    searchInput.focus();
  }
});

readUrl();
updateSorting();
update();
openLinkedQuery();
