// Minimal syntax highlighting, shared by Scala, C, Java, PHP and Kotlin

const KEYWORDS = [
  'abstract', 'break', 'case', 'catch', 'class', 'const', 'continue', 'def', 'default', 'do', 'echo', 'else',
  'extends', 'false', 'final', 'finally', 'for', 'foreach', 'fun', 'function', 'goto', 'if', 'implements',
  'implicit', 'import', 'instanceof', 'interface', 'lazy', 'match', 'new', 'null', 'object', 'override',
  'package', 'private', 'protected', 'public', 'return', 'sizeof', 'static', 'struct', 'super', 'switch',
  'this', 'throw', 'throws', 'trait', 'true', 'try', 'typedef', 'union', 'unsigned', 'val', 'var', 'void',
  'while', 'with', 'yield',
].join('|');

// The first alternative that matches wins, so comments and strings come before everything else
const TOKENS = new RegExp([
  String.raw`(?<comment>\/\*[\s\S]*?\*\/|\/\/.*)`,
  String.raw`(?<string>"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`,
  String.raw`(?<keyword>(?<![\w$.])(?:${KEYWORDS})\b)`,
  String.raw`(?<number>\b(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)[a-zA-Z]?\b)`,
  String.raw`(?<function>\b[a-zA-Z_]\w*(?=\s*\())`,
  String.raw`(?<operator>[=<>!+*\/%&|^~?:-]+)`,
  String.raw`(?<word>[\w$]+)`,
].join('|'), 'g');

// Splits code into [type, text] pairs. The type is null for text without a color.
export const tokenize = (code) => {
  const tokens = [];
  let end = 0;
  for (const match of code.matchAll(TOKENS)) {
    const [type] = Object.entries(match.groups).find(([, text]) => text !== undefined);
    if (match.index > end) tokens.push([null, code.slice(end, match.index)]);
    tokens.push([type === 'word' ? null : type, match[0]]);
    end = match.index + match[0].length;
  }
  if (end < code.length) tokens.push([null, code.slice(end)]);
  return tokens;
};
