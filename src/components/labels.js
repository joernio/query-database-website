// Readable names for the languages and tags used in querydb.json.
// Values without an entry fall back to the tag itself, e.g. "race-condition" -> "Race condition".
const LABELS = {
  language: {
    c: 'C',
    ghidra: 'Ghidra (binaries)',
    javascript: 'JavaScript',
    php: 'PHP',
  },
  tags: {
    badfn: 'Dangerous function',
    badimpl: 'Faulty implementation',
    default: 'In default scan',
    integers: 'Integer handling',
    metrics: 'Code metrics',
    posix: 'POSIX',
    setxid: 'User and group IDs',
    'sql-injection': 'SQL injection',
    strings: 'String handling',
    uaf: 'Use after free',
    xss: 'Cross-site scripting',
  },
};

export const labelFor = (group, value) => {
  if (Object.hasOwn(LABELS[group], value)) {
    return LABELS[group][value];
  }
  const words = value.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};
