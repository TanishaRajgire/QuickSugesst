// Run with:  node tests/trie.test.js
// Checks that the Trie gives correct, correctly-ranked results and always
// agrees with the simple linear search on the real dataset.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

Object.assign(global, require("../js/trie.js")); // performance.js uses these globals
const { linearSearch } = require("../js/performance.js");

// 1. Small hand-checked example
const t = new Trie();
[["program", 50], ["project", 90], ["product", 70], ["pro", 10], ["apple", 99], ["prism", 5], ["proxy", 1]]
  .forEach(([w, p]) => t.insert(w, p));

assert.deepStrictEqual(t.search("pro").suggestions.map((s) => s.word),
  ["project", "product", "program", "pro", "proxy"]);           // ranked, only top 5
assert.strictEqual(t.search("pro").transitions, 3);             // one per character
assert.deepStrictEqual(t.search("xyz").suggestions, []);        // no match
assert.deepStrictEqual(t.search("p").suggestions.length, 5);    // never more than 5
assert.strictEqual(t.search("pro").suggestions.length, 5);
assert.strictEqual(t.wordCount, 7);

// Tie-break: equal popularity -> alphabetical
const tie = new Trie();
tie.insert("cab", 5); tie.insert("car", 5); tie.insert("cat", 9);
assert.deepStrictEqual(tie.search("ca").suggestions.map((s) => s.word), ["cat", "cab", "car"]);

// 2. Trie and linear search must agree for every 1-3 letter prefix in the real data
const records = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/words.json"), "utf8"));
const big = new Trie();
records.forEach((r) => big.insert(r.word, r.popularity));

const prefixes = new Set();
records.forEach((r) => { for (let i = 1; i <= 3; i++) prefixes.add(r.word.slice(0, i)); });
for (const p of prefixes) {
  assert.deepStrictEqual(big.search(p).suggestions, linearSearch(records, p).suggestions, "mismatch for " + p);
}
assert.strictEqual(linearSearch(records, "pro").wordChecks, records.length);

console.log(`All tests passed (${prefixes.size} prefixes compared on ${records.length} words).`);
