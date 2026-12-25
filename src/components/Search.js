import React, { useEffect, useMemo, useRef, useState } from 'react';
import Code from '@site/src/components/Code';
import { labelFor } from '@site/src/components/labels';
import {usePluginData} from '@docusaurus/useGlobalData';

const REPO_URL = 'https://github.com/joernio/joern/tree/master/querydb';
const NO_FILTERS = {language: [], tags: []};
const DEFAULT_SORT = 'severity';
const VISIBLE_FILTERS = 8;

const byTitle = (a, b) => a.title.localeCompare(b.title, 'en', {ignorePunctuation: true});
const bySeverity = (a, b) => b.score - a.score || byTitle(a, b);
const byLanguage = (a, b) =>
  labelFor('language', a.language).localeCompare(labelFor('language', b.language), 'en');
const SORTINGS = {
  severity: {label: 'Highest severity first', compare: bySeverity},
  'severity-asc': {label: 'Lowest severity first', compare: (a, b) => a.score - b.score || byTitle(a, b)},
  language: {label: 'Language, then severity', compare: (a, b) => byLanguage(a, b) || bySeverity(a, b)},
  title: {label: 'Title A–Z', compare: byTitle},
};

const toggle = (values, value) =>
  values.includes(value) ? values.filter(v => v !== value) : [...values, value];

const countValues = (values) => {
  const counts = new Map();
  values.forEach(value => counts.set(value, (counts.get(value) || 0) + 1));
  return [...counts]
    .map(([value, count]) => ({value, count}))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'en'));
};

const searchableText = ({ name, title, description, author, language, tags, formattedTraversal }) =>
  [
    name, title, description, author, language, labelFor('language', language),
    ...tags, ...tags.map(tag => labelFor('tags', tag)), formattedTraversal,
  ].join('\n').toLowerCase();

// The search, filters and sorting live in the URL, so that a view can be shared
const readUrl = () => {
  const params = new URLSearchParams(window.location.search);
  const sort = params.get('sort');
  return {
    text: params.get('q') || '',
    filters: {language: params.getAll('language'), tags: params.getAll('tag')},
    sort: Object.hasOwn(SORTINGS, sort || '') ? sort : DEFAULT_SORT,
  };
};

const writeUrl = ({ text, filters, sort }) => {
  const params = new URLSearchParams();
  if (text) params.set('q', text);
  filters.language.forEach(value => params.append('language', value));
  filters.tags.forEach(value => params.append('tag', value));
  if (sort !== DEFAULT_SORT) params.set('sort', sort);
  const search = params.toString();
  const { pathname, hash } = window.location;
  window.history.replaceState(window.history.state, '', pathname + (search && `?${search}`) + hash);
};

// Query titles and descriptions use backticks for inline code
const InlineCode = ({ text }) =>
  text.split(/`([^`]+)`/).map((part, i) => i % 2 ? <code key={i}>{part}</code> : part);

const FilterGroup = ({ title, group, options, selected, onToggle }) => {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll
    ? options
    : options.filter(({ value }, i) => i < VISIBLE_FILTERS || selected.includes(value));

  return (
    <fieldset className="qdb-filter-group">
      <legend>{title}</legend>
      {visible.map(({ value, count }) => (
        <label key={value} className="qdb-filter" title={value}>
          <input
            type="checkbox"
            name={value}
            checked={selected.includes(value)}
            onChange={() => onToggle(group, value)} />
          <span className="qdb-filter-name">{labelFor(group, value)}</span>
          <span className="qdb-filter-count">{count}</span>
        </label>
      ))}
      {options.length > VISIBLE_FILTERS &&
        <button
          type="button"
          className="qdb-link qdb-filter-more"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer' : `Show all ${options.length}`}
        </button>
      }
    </fieldset>
  );
};

const CopyButton = ({ text }) => {
  const [label, setLabel] = useState('Copy');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleClick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setLabel('Copied');
    } catch (e) {
      setLabel('Copy failed');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLabel('Copy'), 1500);
  };

  return (
    <button type="button" className="qdb-copy" onClick={handleClick} aria-live="polite">
      {label}
    </button>
  );
};

const Examples = ({ positive, negative }) => (
  <details className="qdb-examples">
    <summary>Code examples</summary>
    <div className="qdb-examples-grid">
      {positive &&
        <div className="qdb-example qdb-example-match">
          <h4>The query matches</h4>
          <Code highlightedCode={positive} />
        </div>
      }
      {negative &&
        <div className="qdb-example">
          <h4>The query does not match</h4>
          <Code highlightedCode={negative} />
        </div>
      }
    </div>
  </details>
);

const Intro = () => (
  <div className="qdb-intro">
    <p>
      Ready-made queries that find bugs and vulnerabilities in source code
      with <a href="https://joern.io">Joern</a>, the open-source code analysis platform.
    </p>
    <details className="qdb-howto">
      <summary>How to run a query</summary>
      <ol>
        <li><a href="https://docs.joern.io/installation/">Install Joern</a>.</li>
        <li>
          Scan your code with one query, using the name shown below its title:
          <code>joern-scan path/to/code --names call-to-gets</code>
        </li>
        <li>
          Or explore the results yourself: start <code>joern</code>, load your code
          with <code>importCode("path/to/code")</code>, then paste a query copied from this page.
        </li>
      </ol>
      <p>
        Without <code>--names</code>, <code>joern-scan</code> runs every query tagged “In default scan”.
        The severity is the score set by the query's author: the higher it is, the more serious the finding.
      </p>
    </details>
  </div>
);

const scoreLevel = (score) => score >= 7 ? 'high' : score >= 4 ? 'medium' : 'low';

const Query = ({ query, filters, isOpen, onOpenChange, onToggle }) => {
  const { name, title, description, author, language, tags, score } = query;
  const positive = query.positiveExampleHighlighted;
  const negative = query.negativeExampleHighlighted;
  const detailId = `${name}-detail`;
  const topics = tags.filter(tag => tag !== language && tag !== 'default');

  const chip = (group, value) => (
    <button
      key={group + value}
      type="button"
      className="qdb-chip"
      aria-pressed={filters[group].includes(value)}
      title={`Filter by ${value}`}
      onClick={() => onToggle(group, value)}>
      {labelFor(group, value)}
    </button>
  );

  return (
    <article className={isOpen ? 'qdb-query qdb-query-open' : 'qdb-query'} id={name}>
      <h2>
        <button
          type="button"
          className="qdb-row"
          aria-expanded={isOpen}
          aria-controls={detailId}
          onClick={() => onOpenChange(name)}>
          <span className={`qdb-score qdb-score-${scoreLevel(score)}`} title={`Severity ${score}`}>
            <span className="qdb-sr-only">Severity </span>{score}
          </span>
          <span className="qdb-row-title">
            <span><InlineCode text={title} /></span>
            <span className="qdb-row-name">{name}</span>
          </span>
          <span className="qdb-row-meta">
            <span className="qdb-row-topics">{topics.map(tag => labelFor('tags', tag)).join(', ')}</span>
            <span className="qdb-row-language">{labelFor('language', language)}</span>
          </span>
        </button>
      </h2>
      <div id={detailId} className="qdb-detail" hidden={!isOpen}>
        <div className="qdb-query-about">
          {!['', '-'].includes(description.trim()) && <p><InlineCode text={description} /></p>}
          <div className="qdb-chips">
            {chip('language', language)}
            {tags.filter(tag => tag !== language).map(tag => chip('tags', tag))}
          </div>
          <p className="qdb-author">by {author}</p>
          <a className="qdb-permalink" href={`#${name}`}>Link to this query</a>
        </div>
        <div className="qdb-query-code">
          <div className="qdb-panel">
            <CopyButton text={query.formattedTraversal} />
            <Code highlightedCode={query.highlightedTraversal} />
          </div>
          {(positive || negative) && <Examples positive={positive} negative={negative} />}
        </div>
      </div>
    </article>
  );
};

const ListHeader = ({ sort, onSort }) => {
  const column = (label, next, direction) => (
    <button
      type="button"
      className="qdb-column"
      aria-pressed={Boolean(direction)}
      title={SORTINGS[next].label}
      onClick={() => onSort(next)}>
      {label}{direction && <span aria-hidden="true">{direction === 'down' ? ' ↓' : ' ↑'}</span>}
    </button>
  );
  const severityDirection = {severity: 'down', 'severity-asc': 'up'}[sort];

  return (
    <div className="qdb-list-header">
      {column('Severity', sort === 'severity' ? 'severity-asc' : 'severity', severityDirection)}
      {column('Query', 'title', sort === 'title' && 'up')}
      <div className="qdb-row-meta">
        <span>Tags</span>
        {column('Language', 'language', sort === 'language' && 'up')}
      </div>
    </div>
  );
};

const Search = () => {
  const { qdb } = usePluginData('staticcode');
  const [text, setText] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [openNames, setOpenNames] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [urlRead, setUrlRead] = useState(false);
  const searchInput = useRef();

  useEffect(() => {
    const focusSearch = (e) => {
      const isTyping = e.target.matches('input:not([type="checkbox"]), textarea, select, [contenteditable]');
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping) {
        e.preventDefault();
        searchInput.current.focus();
      }
    };
    document.addEventListener('keydown', focusSearch);
    return () => document.removeEventListener('keydown', focusSearch);
  }, []);

  // The page is prerendered without URL parameters, so they are applied after loading
  useEffect(() => {
    const fromUrl = readUrl();
    setText(fromUrl.text);
    setFilters(fromUrl.filters);
    setSort(fromUrl.sort);
    setUrlRead(true);
  }, []);

  useEffect(() => {
    if (urlRead) writeUrl({text, filters, sort});
  }, [urlRead, text, filters, sort]);

  // A link such as #call-to-gets opens that query
  useEffect(() => {
    if (!urlRead) return undefined;
    const openLinkedQuery = () => {
      const name = window.location.hash.slice(1);
      if (qdb.some(query => query.name === name)) {
        setOpenNames(names => names.includes(name) ? names : [...names, name]);
        requestAnimationFrame(() => document.getElementById(name)?.scrollIntoView());
      }
    };
    openLinkedQuery();
    window.addEventListener('hashchange', openLinkedQuery);
    return () => window.removeEventListener('hashchange', openLinkedQuery);
  }, [urlRead, qdb]);

  const options = useMemo(() => ({
    language: countValues(qdb.map(query => query.language)),
    tags: countValues(qdb.flatMap(query => query.tags)),
  }), [qdb]);

  const index = useMemo(() => qdb.map(query => ({query, content: searchableText(query)})), [qdb]);

  const results = useMemo(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    return index
      .filter(({ query, content }) =>
        words.every(word => content.includes(word))
        && (filters.language.length === 0 || filters.language.includes(query.language))
        && (filters.tags.length === 0 || filters.tags.some(tag => query.tags.includes(tag))))
      .map(({ query }) => query)
      .sort(SORTINGS[sort].compare);
  }, [index, text, filters, sort]);

  const handleToggle = (group, value) =>
    setFilters(current => ({...current, [group]: toggle(current[group], value)}));

  const handleClear = () => {
    setText('');
    setFilters(NO_FILTERS);
  };

  const filterCount = filters.language.length + filters.tags.length;
  const isFiltered = filterCount > 0 || text.length > 0;
  const allOpen = results.length > 0 && results.every(query => openNames.includes(query.name));

  return (
    <div className="qdb">
      <header className="qdb-header">
        <h1>Joern Query Database</h1>
        <div className="qdb-search-box">
          <input
            ref={searchInput}
            type="search"
            className="qdb-search"
            placeholder="Search titles, tags or code"
            aria-label="Search queries"
            aria-keyshortcuts="/"
            value={text}
            onChange={e => setText(e.target.value)} />
          {!text && <kbd className="qdb-search-key" aria-hidden="true" title="Press / to search">/</kbd>}
        </div>
        <a className="qdb-contribute" href={REPO_URL}>Contribute on GitHub</a>
      </header>

      <div className="qdb-body">
        <aside className="qdb-sidebar">
          <button
            type="button"
            className="qdb-filters-toggle"
            aria-expanded={filtersOpen}
            aria-controls="qdb-filters"
            onClick={() => setFiltersOpen(!filtersOpen)}>
            {filtersOpen ? 'Hide filters' : 'Show filters'}{filterCount > 0 && ` (${filterCount} active)`}
          </button>
          <div id="qdb-filters" className={filtersOpen ? 'qdb-filters qdb-filters-open' : 'qdb-filters'}>
            <FilterGroup
              title="Language"
              group="language"
              options={options.language}
              selected={filters.language}
              onToggle={handleToggle} />
            <FilterGroup
              title="Tags"
              group="tags"
              options={options.tags}
              selected={filters.tags}
              onToggle={handleToggle} />
          </div>
        </aside>

        <section className="qdb-results" aria-label="Queries">
          <Intro />
          <div className="qdb-status">
            <span role="status">
              {isFiltered ? `${results.length} of ${qdb.length} queries` : `${qdb.length} queries`}
            </span>
            {isFiltered &&
              <button type="button" className="qdb-link" onClick={handleClear}>Clear search and filters</button>
            }
            <span className="qdb-status-actions">
              {results.length > 0 &&
                <button
                  type="button"
                  className="qdb-link"
                  onClick={() => setOpenNames(allOpen ? [] : results.map(query => query.name))}>
                  {allOpen ? 'Collapse all' : 'Expand all'}
                </button>
              }
              <select
                className="qdb-sort"
                aria-label="Sort queries"
                value={sort}
                onChange={e => setSort(e.target.value)}>
                {Object.entries(SORTINGS).map(([value, { label }]) =>
                  <option key={value} value={value}>{label}</option>
                )}
              </select>
            </span>
          </div>
          {results.length > 0 && <ListHeader sort={sort} onSort={setSort} />}
          {results.map(query => (
            <Query
              key={query.name}
              query={query}
              filters={filters}
              isOpen={openNames.includes(query.name)}
              onOpenChange={name => setOpenNames(names => toggle(names, name))}
              onToggle={handleToggle} />
          ))}
          {results.length === 0 &&
            <p className="qdb-empty">No query matches. Try a shorter search term or remove a filter.</p>
          }
        </section>
      </div>
    </div>
  );
};

export default Search;
