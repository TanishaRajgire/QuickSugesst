# Test Cases and Results

All results below were observed by running the real application in a browser (served over
`http://localhost`) and the automated engine test `node tests/trie.test.js`.

## A. Search input

| # | Input | Expected | Actual result | Pass |
|---|-------|----------|---------------|------|
| 1 | *(empty)* | No list; "Start typing to see suggestions." | Same | ✔ |
| 2 | `    ` (spaces only) | No list; "Only spaces typed — please type some letters." | Same | ✔ |
| 3 | `PRO` (uppercase) | Same results as `pro` | product, progress, project, program, problem | ✔ |
| 4 | `pro` (lowercase) | Top 5 ranked by popularity | product 90,319 › progress 75,239 › project 56,750 › program 47,445 › problem 32,363 | ✔ |
| 5 | `  PRO` (leading spaces) | Trimmed → same as `pro` | Same as #4 | ✔ |
| 6 | `zzzq` (no match) | "No words start with "zzzq"." | Same | ✔ |
| 7 | `123` (numbers) | No crash; explains only letters/spaces exist | "No suggestions for "123". The word list contains only letters and spaces." | ✔ |
| 8 | `@#!` (special chars) | No crash; same explanation | Same as #7 | ✔ |
| 9 | `p` (one letter) | Exactly 5 suggestions | price, product, pizza, progress, power | ✔ |
| 10 | `machine le` | No match (dataset has "machine" + modifiers, not "machine learning") | "No words start with "machine le"." | ✔ |
| 11 | Input > 50 characters | Blocked by `maxlength="50"` | Cannot type more | ✔ |

## B. Selection and controls

| # | Action | Expected | Actual | Pass |
|---|--------|----------|--------|------|
| 12 | Type `pro`, press ↓ then Enter | First suggestion selected | Input = "product"; "You selected: "product" (popularity 90,319)" | ✔ |
| 13 | Click a suggestion | Same as Enter | Same | ✔ |
| 14 | Click ✕ | Input, list and selection cleared | Input empty, message cleared, ✕ hidden | ✔ |
| 15 | Esc | Closes the dropdown | Closed | ✔ |

## C. Dataset validation (tested by feeding fake files to `loadDataset()`)

| # | Dataset | Expected | Actual | Pass |
|---|---------|----------|--------|------|
| 16 | File missing (HTTP 404) | Error shown, input disabled | "Error: Could not load data/words.json (HTTP 404)." | ✔ |
| 17 | Invalid JSON `{not json` | Error shown | "Error: words.json is not valid JSON." | ✔ |
| 18 | JSON object instead of list | Error shown | "Error: words.json must contain a list (array) of word records." | ✔ |
| 19 | Empty list `[]` | Error shown | "Error: The dataset has no valid words." | ✔ |
| 20 | 10 records: `Apple`/10, `apple `/50 (duplicate), popularity `"high"`, `-3`, `Infinity`, empty word, `null`, `a1b`, missing word, `arm`/7 | Invalid skipped, duplicate merged keeping 50 | 7 invalid skipped, 1 duplicate merged, results: apple 50, arm 7 | ✔ |
| 21 | Opened via `file://` | Error + hint to use Live Server | Hint appended to error message | ✔ (by code path) |

## D. Engine correctness (automated: `node tests/trie.test.js`)

| # | Check | Result |
|---|-------|--------|
| 22 | Small example: `pro` → project, product, program, pro, proxy (ranked, max 5) | ✔ |
| 23 | Transitions for `pro` = 3 | ✔ |
| 24 | Tie-break: equal popularity sorted alphabetically | ✔ |
| 25 | Trie results == linear search results for **all 313** one-to-three-letter prefixes in the real dataset | ✔ |
| 26 | Linear search examines every record (15,544) | ✔ |

Output: `All tests passed (313 prefixes compared on 15544 words).`

## E. Performance dashboard

| # | Check | Result |
|---|-------|--------|
| 27 | Both methods use the same words and prefix | Dataset size column equal for both ✔ |
| 28 | "Same top results?" shows Yes | Yes for every prefix tried ✔ |
| 29 | Dataset size 1,000 → linear examines 1,000; Trie transitions still = prefix length | ✔ |
| 30 | Timings are live, not fixed | Values change between runs and devices ✔ |
