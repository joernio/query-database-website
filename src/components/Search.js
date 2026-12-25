const itemsjs = require('itemsjs');

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Code from '@site/src/components/Code';
import {usePluginData} from '@docusaurus/useGlobalData';

const REPO_URL = 'https://github.com/joernio/joern/tree/master/querydb';
const NO_FILTERS = {language: [], tags: []};

const toggle = (values, value) =>
  values.includes(value) ? values.filter(v => v !== value) : [...values, value];

// Query titles and descriptions use backticks for inline code
const InlineCode = ({ text }) =>
  text.split(/`([^`]+)`/).map((part, i) => i % 2 ? <code key={i}>{part}</code> : part);

const FilterGroup = ({ title, buckets, selected, onToggle }) => (
  <fieldset className="qdb-filter-group">
    <legend>{title}</legend>
    {buckets.map(({ key, doc_count }) => (
      <label key={key} className="qdb-filter">
        <input
          type="checkbox"
          name={key}
          checked={selected.includes(key)}
          onChange={() => onToggle(key)} />
        <span className="qdb-filter-name">{key}</span>
        <span className="qdb-filter-count">{doc_count}</span>
      </label>
    ))}
  </fieldset>
);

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

const Query = ({ query, filters, onToggle }) => {
  const { name, title, description, author, language, tags } = query;
  const positive = query.positiveExampleHighlighted;
  const negative = query.negativeExampleHighlighted;

  const chip = (group, value) => (
    <button
      key={group + value}
      type="button"
      className="qdb-chip"
      aria-pressed={filters[group].includes(value)}
      title={`Filter by ${value}`}
      onClick={() => onToggle(group, value)}>
      {value}
    </button>
  );

  return (
    <article className="qdb-query" id={name}>
      <div className="qdb-query-about">
        <h2><a href={`#${name}`}>{name}</a></h2>
        <h3><InlineCode text={title} /></h3>
        {description.trim() !== '-' && <p><InlineCode text={description} /></p>}
        <div className="qdb-chips">
          {chip('language', language)}
          {tags.filter(tag => tag !== language).map(tag => chip('tags', tag))}
        </div>
        <p className="qdb-author">by {author}</p>
      </div>
      <div className="qdb-query-code">
        <div className="qdb-panel">
          <CopyButton text={query.formattedTraversal} />
          <Code highlightedCode={query.highlightedTraversal} />
        </div>
        {(positive || negative) && <Examples positive={positive} negative={negative} />}
      </div>
    </article>
  );
};

const Search = () => {
  const { qdb } = usePluginData('staticcode');
  const [text, setText] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchInput = useRef();

  useEffect(() => {
    const focusSearch = (e) => {
      const isTyping = e.target.matches('input:not([type="checkbox"]), textarea, [contenteditable]');
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping) {
        e.preventDefault();
        searchInput.current.focus();
      }
    };
    document.addEventListener('keydown', focusSearch);
    return () => document.removeEventListener('keydown', focusSearch);
  }, []);

  const index = useMemo(() => itemsjs(qdb, {
    sortings: {
      name_asc: {field: 'name', order: 'asc'}
    },
    aggregations: {
      tags: {title: 'Tags', size: 100, conjunction: false},
      language: {title: 'Language', size: 100, conjunction: false}
    },
    searchableFields: ['name', 'title', 'description', 'tags']
  }), [qdb]);

  const search = (options) =>
    index.search({per_page: qdb.length, sort: 'name_asc', ...options}).data;

  const facets = useMemo(() => search({}).aggregations, [index]);
  const results = useMemo(
    () => search(text ? {query: text, filters} : {filters}).items,
    [index, text, filters]
  );

  const handleToggle = (group, value) =>
    setFilters(current => ({...current, [group]: toggle(current[group], value)}));

  const handleClear = () => {
    setText('');
    setFilters(NO_FILTERS);
  };

  const filterCount = filters.language.length + filters.tags.length;
  const isFiltered = filterCount > 0 || text.length > 0;

  return (
    <div className="qdb">
      <header className="qdb-header">
        <h1>Joern Query Database</h1>
        <input
          ref={searchInput}
          type="search"
          className="qdb-search"
          placeholder="Search queries (press / to focus)"
          aria-label="Search queries"
          value={text}
          onChange={e => setText(e.target.value)} />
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
              buckets={facets.language.buckets}
              selected={filters.language}
              onToggle={value => handleToggle('language', value)} />
            <FilterGroup
              title="Tags"
              buckets={facets.tags.buckets}
              selected={filters.tags}
              onToggle={value => handleToggle('tags', value)} />
          </div>
        </aside>

        <section className="qdb-results" aria-label="Queries">
          <div className="qdb-status">
            <span role="status">
              {isFiltered ? `${results.length} of ${qdb.length} queries` : `${qdb.length} queries`}
            </span>
            {isFiltered && <button type="button" onClick={handleClear}>Clear search and filters</button>}
          </div>
          {results.map(query => (
            <Query key={query.name} query={query} filters={filters} onToggle={handleToggle} />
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
