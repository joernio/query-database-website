import React from "react";
import "prismjs/themes/prism-tomorrow.css";
import parse from 'html-react-parser';

export default function Code({ highlightedCode }) {
  return (
    <pre className="qdb-code" tabIndex={0}>
      <code>{parse(highlightedCode)}</code>
    </pre>
  );
}
