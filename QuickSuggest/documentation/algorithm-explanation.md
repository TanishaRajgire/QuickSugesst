# QuickSuggest — Technical Documentation

## 1. Problem analysis
**Input:** a list of words with popularity scores, plus the letters the user types.
**Output:** up to 5 words that start with those letters, most popular first.

What makes it hard:
- It runs on **every keystroke**, so it must be fast.
- The list can be **large**. Checking every word every time gets slower as the list grows.
- The results must be **ranked**, and sorting all matches every time is extra work.

Key observation: the word list does not change while the user types. So we can do the hard work
**once** at load time (build an organised structure), and make every query cheap.

## 2. Proposed solution
1. Load `words.json`, validate each record, merge duplicates.
2. Build a **Trie** once. Every node stores the **top 5** words under its prefix.
3. On each keystroke: normalise the input → walk the Trie → return the node's cached top 5.
4. For comparison, also run a **linear search** (check every word, then sort) on the same input,
   and display counts and timings for both.

## 3. Architecture
```
 ┌──────────────┐  fetch   ┌──────────────────────┐  insert  ┌──────────────┐
 │ words.json   │ ───────► │ script.js            │ ───────► │ trie.js      │
 │ (15,544 recs)│          │ validateDataset()    │          │ Trie         │
 └──────────────┘          │ normalise()          │ ◄─────── │ search()     │
                           │ handleInput()        │ results  └──────────────┘
   user types ───────────► │ renderSuggestions()  │
   (index.html)            │ renderPerformance()  │ ───────► ┌──────────────────┐
                           └──────────────────────┘ compare  │ performance.js   │
                                                             │ linearSearch()   │
                                                             │ comparePerformance│
                                                             └──────────────────┘
```
Script load order in `index.html`: `trie.js` → `performance.js` → `script.js`
(each file uses functions from the files before it).

## 4. Trie structure
```js
class TrieNode {
  children       // Map: character -> TrieNode
  isEndOfWord    // true if a complete word ends at this node (terminal marker)
  popularity     // that word's popularity
  topSuggestions // up to 5 {word, popularity}, best first
}
```
Example with `pro`(10), `program`(50), `project`(90):
```
root
 └─ p  top: project, program, pro
    └─ r  top: project, program, pro
       └─ o  ★pro   top: project, program, pro
          ├─ g ─ r ─ a ─ m ★program        top: program
          └─ j ─ e ─ c ─ t ★project        top: project
```
`★` = `isEndOfWord`. The nodes `p → r → o` are **shared** by all three words.

## 5. Algorithm flowchart
```
          ┌──────────────┐
          │ User types   │
          └──────┬───────┘
                 ▼
     normalise: lowercase, trim, squash spaces
                 ▼
          ┌──────────────┐  yes   ┌─────────────────────────────┐
          │ empty?       │ ─────► │ hide list, show "start typing"│
          └──────┬───────┘        └─────────────────────────────┘
                 │ no
                 ▼
        node = root; for each character c:
                 ▼
          ┌───────────────────┐ no  ┌──────────────────────────┐
          │ node has child c? │ ──► │ return [] → "no matches" │
          └──────┬────────────┘     └──────────────────────────┘
                 │ yes: node = child, transitions++
                 ▼
        all characters done → return node.topSuggestions
                 ▼
        show dropdown (≤ 5, ranked) + run comparison dashboard
```

## 6. Pseudocode
```
INSERT(word, popularity):
    node ← root
    for each character c in word:
        if c not in node.children:
            node.children[c] ← new TrieNode
        node ← node.children[c]
        UPDATE_TOP(node, {word, popularity})
    node.isEndOfWord ← true
    node.popularity ← popularity

UPDATE_TOP(node, entry):
    if node.topSuggestions has 5 entries and entry ranks below the 5th: return
    add entry; sort by popularity (desc), then word (A→Z)
    if more than 5: remove the last

SEARCH(prefix):
    node ← root; transitions ← 0
    for each character c in prefix:
        transitions ← transitions + 1
        if c not in node.children: return ([], transitions)
        node ← node.children[c]
    return (copy of node.topSuggestions, transitions)

LINEAR_SEARCH(records, prefix):
    matches ← []; checks ← 0
    for each record in records:
        checks ← checks + 1
        if record.word starts with prefix: add record to matches
    sort matches by popularity (desc), then word (A→Z)
    return (first 5 matches, checks, size of matches)
```

## 7. Complexity
N = words, S = total characters, L = prefix length, K = 5, M = matching words.

- **Build:** each character of each word is visited once → S steps. At each step the top-K list
  (max 6 items) may be sorted: O(K log K), a constant because K = 5. Total ≈ **O(S)**.
  Measured: ~130 ms for 15,544 words on the development laptop (varies by device).
- **Trie query:** L map lookups + copying K results → **O(L + K)**. Does **not** depend on N.
- **Linear query:** N `startsWith` checks (each up to L chars) + sort M matches →
  **O(N·L + M log M)**. Grows with N.
- **Memory:** up to one node per character inserted (shared prefixes reduce this), each with a
  `Map` and a top-K array. Measured: 71,291 nodes, 93,810 cached entries. This is **more** memory
  than the plain array — the price paid for fast queries.

## 8. Performance comparison methodology
- Both methods use the **same** `activeRecords` array and the **same** normalised prefix.
- We report **different kinds of work separately** — they are not the same unit:
  - *Word records examined*: linear = every record (N); Trie = only the K cached entries it returns.
  - *Trie node transitions*: one `Map` lookup per typed character (L). This is a small step,
    **not** a full word comparison.
  - *Build time*: one-time Trie construction cost, shown separately in the Dataset section.
  - *Query time*: average of repeated runs (`performance.now()`), linear 50×, Trie 1000×,
    because one Trie search is shorter than the browser's timer can measure.
- *Full-word scans avoided* = (N − K) / N × 100%.
- *Same top results?* confirms both methods return identical suggestions.
- All numbers are measured live; nothing is hard-coded. Results vary by device, browser, and load.
- The **dataset size** dropdown (1,000 / 5,000 / all) shows linear checks growing with N while
  Trie transitions stay equal to the prefix length.

Example measured on the development laptop (Chrome-based browser, 15,544 words):

| Prefix | Linear records examined | Trie transitions | Matches | Linear avg | Trie avg |
|--------|------------------------|------------------|---------|-----------|----------|
| `p` | 15,544 | 1 | 1,740 | 0.63 ms | 0.0003 ms |
| `pro` | 15,544 | 3 | 522 | 0.19 ms | 0.0001 ms |
| `program` | 15,544 | 7 | 116 | 0.12 ms | 0.0001 ms |

Both are fast in absolute terms at this size; the important point is that the linear cost grows
with N and the Trie query cost does not.

## 9. Test cases and results
See [test-cases.md](test-cases.md).
