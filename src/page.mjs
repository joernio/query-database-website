import { html } from './html.mjs';
import { tokenize } from './highlight.mjs';
import { labelFor } from './labels.mjs';

const REPO_URL = 'https://github.com/joernio/joern/tree/master/querydb';
const VISIBLE_FILTERS = 8;

// Browsers refuse any script, style or image that is not served from this site
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self'",
  "base-uri 'none'", "form-action 'none'",
].join('; ');

// Joern exports a traversal as `{ cpg => ... }`, older versions as `cpg => ...`
const formatTraversal = (traversalAsString) => {
  const trimmed = traversalAsString.trim();
  const withoutBraces = trimmed.startsWith('{') && trimmed.endsWith('}') ? trimmed.slice(1, -1) : trimmed;
  const lines = withoutBraces
    .replace(/^\s*cpg\s*=>[^\S\n]*\n?/, '')
    .trimEnd()
    .split('\n');
  const indent = lines[0].match(/^\s*/)[0];
  const clean = lines
    .map(line => line.startsWith(indent) ? line.slice(indent.length) : line)
    .join('\n');
  return `({${clean}}).l`;
};

const countValues = (values) => {
  const counts = new Map();
  values.forEach(value => counts.set(value, (counts.get(value) || 0) + 1));
  return [...counts].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b, 'en'));
};

// Query titles and descriptions use backticks for inline code
const inlineCode = (text) =>
  text.split(/`([^`]+)`/).map((part, i) => i % 2 ? html`<code>${part}</code>` : part);

const code = (text) => html`<pre class="qdb-code" tabindex="0"><code>${
  tokenize(text).map(([type, part]) => type ? html`<span class="qdb-${type}">${part}</span>` : part)
}</code></pre>`;

const filterGroup = (title, group, values) => {
  const options = countValues(values);
  return html`
    <fieldset class="qdb-filter-group">
      <legend>${title}</legend>
      ${options.map(([value, count], i) => html`
        <label class="qdb-filter${i >= VISIBLE_FILTERS && ' qdb-filter-extra'}" title="${value}">
          <input type="checkbox" name="${group}" value="${value}" autocomplete="off">
          <span class="qdb-filter-name">${labelFor(group, value)}</span>
          <span class="qdb-filter-count">${count}</span>
        </label>`)}
      ${options.length > VISIBLE_FILTERS && html`
        <button type="button" class="qdb-link qdb-filter-more" aria-expanded="false"
          data-more="Show all ${options.length}" data-less="Show fewer">Show all ${options.length}</button>`}
    </fieldset>`;
};

const intro = html`
  <div class="qdb-intro">
    <p>
      Ready-made queries that find bugs and vulnerabilities in source code
      with <a href="https://joern.io">Joern</a>, the open-source code analysis platform.
    </p>
    <details class="qdb-howto">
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
  </div>`;

const chip = (group, value) => html`
  <button type="button" class="qdb-chip" aria-pressed="false" title="Filter by ${value}"
    data-group="${group}" data-value="${value}">${labelFor(group, value)}</button>`;

const examples = ({ positive = [], negative = [] } = {}) => {
  const example = (title, text, className) => text && html`
    <div class="qdb-example ${className}">
      <h4>${title}</h4>
      ${code(text.replace(/^\s*\n/gm, ''))}
    </div>`;
  return (positive[0] || negative[0]) && html`
    <details class="qdb-examples">
      <summary>Code examples</summary>
      <div class="qdb-examples-grid">
        ${example('The query matches', positive[0], 'qdb-example-match')}
        ${example('The query does not match', negative[0], '')}
      </div>
    </details>`;
};

const scoreLevel = (score) => score >= 7 ? 'high' : score >= 4 ? 'medium' : 'low';

const queryRow = ({ name, title, description, author, language, tags, score, traversalAsString, codeExamples }) => {
  const topics = tags.filter(tag => tag !== language && tag !== 'default');
  return html`
    <details class="qdb-query" id="${name}" data-score="${score}" data-language="${language}"
      data-tags="${JSON.stringify(tags)}">
      <summary class="qdb-row">
        <span class="qdb-score qdb-score-${scoreLevel(score)}" title="Severity ${score}"><span
          class="qdb-sr-only">Severity </span>${score}</span>
        <span class="qdb-row-title">
          <span class="qdb-title">${inlineCode(title)}</span>
          <span class="qdb-row-name">${name}</span>
        </span>
        <span class="qdb-row-meta">
          <span class="qdb-row-topics">${topics.map(tag => labelFor('tag', tag)).join(', ')}</span>
          <span class="qdb-row-language">${labelFor('language', language)}</span>
        </span>
      </summary>
      <div class="qdb-detail">
        <div class="qdb-query-about">
          ${!['', '-'].includes(description.trim()) && html`<p class="qdb-description">${inlineCode(description)}</p>`}
          <div class="qdb-chips">
            ${chip('language', language)}
            ${tags.filter(tag => tag !== language).map(tag => chip('tag', tag))}
          </div>
          <p class="qdb-author">by ${author}</p>
          <a class="qdb-permalink" href="#${encodeURIComponent(name)}">Link to this query</a>
        </div>
        <div class="qdb-query-code">
          <div class="qdb-panel">
            <button type="button" class="qdb-copy" aria-live="polite">Copy</button>
            ${code(formatTraversal(traversalAsString))}
          </div>
          ${examples(codeExamples)}
        </div>
      </div>
    </details>`;
};

// `version` changes with the content of the script and the stylesheet, so that browsers don't mix old and new files
export const renderPage = (queries, version) => html`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Joern Query Database</title>
  <meta name="description" content="Ready-made queries that find bugs and vulnerabilities in source code with Joern.">
  <link rel="canonical" href="https://queries.joern.io/">
  <link rel="icon" href="img/favicon.ico">
  <link rel="stylesheet" href="site.css?v=${version}">
  <script src="site.js?v=${version}" defer></script>
</head>
<body class="qdb">
  <header class="qdb-header">
    <h1>Joern Query Database</h1>
    <div class="qdb-search-box">
      <input type="search" class="qdb-search" placeholder="Search titles, tags or code"
        aria-label="Search queries" aria-keyshortcuts="/" autocomplete="off">
      <kbd class="qdb-search-key" aria-hidden="true">/</kbd>
    </div>
    <a class="qdb-contribute" href="${REPO_URL}">Contribute on GitHub</a>
  </header>
  <main class="qdb-body">
    <aside class="qdb-sidebar">
      <button type="button" class="qdb-filters-toggle" aria-expanded="false" aria-controls="qdb-filters">Show filters</button>
      <div id="qdb-filters" class="qdb-filters">
        ${filterGroup('Language', 'language', queries.map(query => query.language))}
        ${filterGroup('Tags', 'tag', queries.flatMap(query => query.tags))}
      </div>
    </aside>
    <section class="qdb-results" aria-label="Queries">
      ${intro}
      <div class="qdb-status">
        <span role="status" class="qdb-count">${queries.length} queries</span>
        <button type="button" class="qdb-link qdb-clear" hidden>Clear search and filters</button>
        <span class="qdb-status-actions">
          <button type="button" class="qdb-link qdb-expand">Expand all</button>
          <select class="qdb-sort" aria-label="Sort queries" autocomplete="off">
            <option value="severity">Highest severity first</option>
            <option value="severity-asc">Lowest severity first</option>
            <option value="language">Language, then severity</option>
            <option value="title">Title A–Z</option>
          </select>
        </span>
      </div>
      <div class="qdb-list-header">
        <button type="button" class="qdb-column" data-sort="severity">Severity</button>
        <button type="button" class="qdb-column" data-sort="title">Query</button>
        <div class="qdb-row-meta">
          <span>Tags</span>
          <button type="button" class="qdb-column" data-sort="language">Language</button>
        </div>
      </div>
      <div class="qdb-list">${queries.toSorted((a, b) => b.score - a.score).map(queryRow)}</div>
      <p class="qdb-empty" hidden>No query matches. Try a shorter search term or remove a filter.</p>
    </section>
  </main>
</body>
</html>
`.text;
