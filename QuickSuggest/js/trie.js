// trie.js — the Trie (prefix tree) that powers QuickSuggest.
//
// Idea: every word is stored one character per level. Words that share a
// beginning ("pro" in "program", "project", "product") share the same nodes.
// Every node also remembers the TOP 5 most popular words that pass through it,
// so answering a query is just "walk down the prefix, read the cached list".

const TOP_K = 5; // how many suggestions we keep and show

// Sorts suggestions: higher popularity first; if equal, alphabetical (A→Z).
// Used by BOTH the Trie and the linear search so their ranking is identical.
function compareSuggestions(a, b) {
  if (b.popularity !== a.popularity) return b.popularity - a.popularity;
  return a.word.localeCompare(b.word);
}

class TrieNode {
  constructor() {
    this.children = new Map();   // character -> TrieNode  (e.g. "r" -> node)
    this.isEndOfWord = false;    // terminal marker: a complete word ends here
    this.popularity = 0;         // popularity of that word (if isEndOfWord)
    this.topSuggestions = [];    // cached top-K {word, popularity} under this prefix
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty prefix ""
    this.wordCount = 0;
    this.nodeCount = 1;         // counts the root
  }

  // Adds one word. Assumes the word is already normalised and not a duplicate
  // (script.js removes duplicates before building).
  insert(word, popularity) {
    const entry = { word: word, popularity: popularity };
    let node = this.root;

    for (const ch of word) {                     // visit each character in order
      if (!node.children.has(ch)) {              // no path yet -> create a node
        node.children.set(ch, new TrieNode());
        this.nodeCount++;
      }
      node = node.children.get(ch);              // step down (reuses shared prefixes)
      this.updateTopSuggestions(node, entry);    // this word is a candidate for this prefix
    }

    node.isEndOfWord = true;
    node.popularity = popularity;
    this.wordCount++;
  }

  // Keeps at most TOP_K best entries in node.topSuggestions.
  // The list never grows above 6 items, so sorting it is a constant-size job.
  updateTopSuggestions(node, entry) {
    const list = node.topSuggestions;
    if (list.length === TOP_K && compareSuggestions(entry, list[TOP_K - 1]) > 0) {
      return; // worse than the current 5th place -> ignore (quick exit)
    }
    list.push(entry);
    list.sort(compareSuggestions);
    if (list.length > TOP_K) list.pop(); // drop the 6th
  }

  // Follows the prefix one character at a time.
  // Returns the cached suggestions plus how many node transitions it made.
  search(prefix) {
    let node = this.root;
    let transitions = 0;

    for (const ch of prefix) {
      transitions++;
      node = node.children.get(ch);
      if (node === undefined) {
        return { suggestions: [], transitions: transitions }; // path breaks: no word has this prefix
      }
    }
    // .slice() returns a copy so the caller cannot accidentally change the cache
    return { suggestions: node.topSuggestions.slice(), transitions: transitions };
  }

  // Total cached entries across all nodes (shows the memory cost of caching).
  countCachedEntries() {
    let total = 0;
    const stack = [this.root];
    while (stack.length > 0) {
      const node = stack.pop();
      total += node.topSuggestions.length;
      for (const child of node.children.values()) stack.push(child);
    }
    return total;
  }
}

// Lets tests/trie.test.js load this file in Node.js. Ignored by the browser.
if (typeof module !== "undefined") {
  module.exports = { Trie, TrieNode, compareSuggestions, TOP_K };
}
