// performance.js — the "check every word" approach, and fair timing of both.
// Needs trie.js loaded first (uses compareSuggestions and TOP_K).

// Linear search: look at EVERY record, keep the ones that start with the prefix,
// then sort the matches by popularity.
function linearSearch(records, prefix) {
  let wordChecks = 0;
  const matches = [];

  for (const record of records) {
    wordChecks++;                         // one full word record examined
    if (record.word.startsWith(prefix)) matches.push(record);
  }

  matches.sort(compareSuggestions);
  return {
    suggestions: matches.slice(0, TOP_K),
    wordChecks: wordChecks,
    totalMatches: matches.length,
  };
}

// Runs fn `repeats` times and returns the average time of one run in milliseconds.
// A single query is too fast to measure reliably, so we repeat and average.
function averageTimeMs(fn, repeats) {
  const start = performance.now();
  for (let i = 0; i < repeats; i++) fn();
  return (performance.now() - start) / repeats;
}

// Compares both methods on the SAME records and the SAME prefix.
// The trie search is so fast that the browser's timer cannot see one run,
// so it is repeated 20x more often than linear search before averaging.
function comparePerformance(trie, records, prefix, repeats) {
  const linear = linearSearch(records, prefix);
  const trieResult = trie.search(prefix);

  const linearMs = averageTimeMs(() => linearSearch(records, prefix), repeats);
  const trieMs = averageTimeMs(() => trie.search(prefix), repeats * 20);

  // The trie reads only the cached entries it returns; linear reads every record.
  const trieRecordsRead = trieResult.suggestions.length;
  const scansAvoidedPct = records.length === 0
    ? 0
    : ((records.length - trieRecordsRead) / records.length) * 100;

  return {
    datasetSize: records.length,
    linearWordChecks: linear.wordChecks,
    totalMatches: linear.totalMatches,
    trieTransitions: trieResult.transitions,
    trieRecordsRead: trieRecordsRead,
    returned: trieResult.suggestions.length,
    linearMs: linearMs,
    trieMs: trieMs,
    scansAvoidedPct: scansAvoidedPct,
    sameResults: JSON.stringify(linear.suggestions) === JSON.stringify(trieResult.suggestions),
  };
}

if (typeof module !== "undefined") {
  module.exports = { linearSearch, comparePerformance };
}
