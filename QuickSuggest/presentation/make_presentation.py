"""
Builds presentation/project-presentation.pptx.
Needs: pip install python-pptx
Run from the QuickSuggest folder:  python presentation/make_presentation.py
"""
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

BLUE = RGBColor(0x25, 0x63, 0xEB)
DARK = RGBColor(0x1F, 0x29, 0x37)
HERE = Path(__file__).parent

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]


def add_slide(title, bullets=None, mono=None):
    s = prs.slides.add_slide(BLANK)
    bar = s.shapes.add_shape(1, 0, 0, prs.slide_width, Inches(1.1))
    bar.fill.solid(); bar.fill.fore_color.rgb = BLUE; bar.line.fill.background()
    tf = bar.text_frame; tf.text = title
    p = tf.paragraphs[0]; p.font.size = Pt(32); p.font.bold = True
    p.font.color.rgb = RGBColor(255, 255, 255)
    if bullets:
        body = s.shapes.add_textbox(Inches(0.7), Inches(1.5), Inches(12), Inches(5.6)).text_frame
        body.word_wrap = True
        for i, b in enumerate(bullets):
            para = body.paragraphs[0] if i == 0 else body.add_paragraph()
            para.text = ("• " if not b.startswith("  ") else "    – ") + b.strip()
            para.font.size = Pt(22 if not b.startswith("  ") else 18)
            para.font.color.rgb = DARK
            para.space_after = Pt(10)
    if mono:
        body = s.shapes.add_textbox(Inches(0.7), Inches(1.4), Inches(12), Inches(5.8)).text_frame
        body.word_wrap = False
        for i, line in enumerate(mono.strip("\n").split("\n")):
            para = body.paragraphs[0] if i == 0 else body.add_paragraph()
            para.text = line; para.font.name = "Consolas"; para.font.size = Pt(16)
            para.font.color.rgb = DARK
    return s


# 1. Title
s = prs.slides.add_slide(BLANK)
t = s.shapes.add_textbox(Inches(1), Inches(2.3), Inches(11.3), Inches(3)).text_frame
t.text = "QuickSuggest"
t.paragraphs[0].font.size = Pt(60); t.paragraphs[0].font.bold = True; t.paragraphs[0].font.color.rgb = BLUE
for line, size in [("Smart Autocomplete Engine", 30), ("PS-07 · Autocomplete Engine · Trie + popularity ranking", 20)]:
    p = t.add_paragraph(); p.text = line; p.font.size = Pt(size); p.font.color.rgb = DARK

add_slide("Introduction", [
    "Search boxes and phone keyboards suggest words after a few letters",
    "QuickSuggest: type a prefix → see the 5 most popular matching words",
    "Built with HTML, CSS, vanilla JavaScript and a JSON word list",
    "Shows live how much work a Trie saves compared with checking every word",
])
add_slide("Problem Statement", [
    "Given the first few letters, find every word that begins with them",
    "Order suggestions so the most popular appear first",
    "Report how much work was saved compared with checking every word",
    "Requirements:",
    "  Load a large list of words with popularity",
    "  Find words by prefix",
    "  Rank and show the most popular first",
    "  Demonstrate that organised searching avoids checking every word",
])
add_slide("Problem Analysis", [
    "Runs on every keystroke → must be very fast",
    "Checking all N words every time: work grows with the list size",
    "Sorting all matches every time adds even more work",
    "Key insight: the word list doesn't change while typing",
    "  Do the heavy work ONCE at load time",
    "  Make every query cheap",
])
add_slide("Proposed Solution", [
    "Load words.json and validate it (skip bad records, merge duplicates)",
    "Build a Trie once; each node caches the top-5 words under its prefix",
    "On each keystroke: normalise input → walk the Trie → return cached top 5",
    "Also run a linear search on the same input to compare work and time",
    "Dataset: 15,544 words/phrases with synthetic popularity scores",
])
add_slide("Architecture", mono="""
 words.json ──fetch──► script.js ──insert──► trie.js
 (15,544 records)      validateDataset()      Trie, TrieNode
                       normalise()      ◄──── search()
 user types ─────────► handleInput()
 (index.html)          renderSuggestions()
                       renderPerformance() ──► performance.js
                                               linearSearch()
                                               comparePerformance()

 Script order: trie.js → performance.js → script.js
""")
add_slide("Data Structure: Trie", mono="""
 TrieNode { children: Map, isEndOfWord, popularity, topSuggestions[≤5] }

 Words: pro (10), program (50), project (90)

 root
  └─ p      top: project, program, pro
     └─ r   top: project, program, pro
        └─ o ★pro      top: project, program, pro
           ├─ g─r─a─m ★program
           └─ j─e─c─t ★project

 ★ = end of word.  p→r→o is SHARED by all three words.
""")
add_slide("Algorithms", mono="""
 INSERT(word, pop):                    SEARCH(prefix):
   node ← root                           node ← root
   for each char c in word:              for each char c in prefix:
     if c not in node.children:            if c not in node.children:
       create child c                        return []        // no match
     node ← child c                        node ← child c
     update node.top5 with word          return node.top5    // already ranked
   mark node as end of word

 Ranking: popularity high → low, ties alphabetical (same function for both methods)
 Linear: check every word with startsWith, then sort all matches
""")
add_slide("Complexity", [
    "N = words, S = total characters, L = prefix length, K = 5",
    "Trie build: ≈ O(S) — one-time (top-5 update is constant work)",
    "Trie query: O(L + K) — does not depend on N",
    "Linear query: O(N·L) checks + O(M log M) sort of matches",
    "Trie memory: 71,291 nodes + 93,810 cached entries for 15,544 words",
    "  Trade-off: more memory and build time for much faster queries",
    "  A Trie is not always better: for one query on a small list, a loop is fine",
])

# Demo slide with screenshot
s = add_slide("Demo")
img = HERE / "demo-screenshot.jpg"
if img.exists():
    s.shapes.add_picture(str(img), Inches(0.7), Inches(1.4), height=Inches(5.8))
d = s.shapes.add_textbox(Inches(8.7), Inches(1.6), Inches(4.3), Inches(5)).text_frame
d.word_wrap = True
for i, line in enumerate(["Live demo steps:", "1. Type 'pro'", "2. ↑ ↓ + Enter or click", "3. Try 'PRO', '123', spaces",
                          "4. Read the comparison table", "5. Switch dataset size 1,000 → All"]):
    p = d.paragraphs[0] if i == 0 else d.add_paragraph()
    p.text = line; p.font.size = Pt(20); p.font.bold = i == 0; p.font.color.rgb = DARK

# Performance slide with table
s = add_slide("Performance Analysis (measured, 15,544 words)")
rows = [("Prefix", "Linear: records examined", "Trie: transitions", "Matches", "Linear avg", "Trie avg"),
        ("p", "15,544", "1", "1,740", "0.63 ms", "0.0003 ms"),
        ("pro", "15,544", "3", "522", "0.19 ms", "0.0001 ms"),
        ("program", "15,544", "7", "116", "0.12 ms", "0.0001 ms")]
tbl = s.shapes.add_table(len(rows), 6, Inches(0.7), Inches(1.5), Inches(12), Inches(2.2)).table
for r, row in enumerate(rows):
    for c, val in enumerate(row):
        tbl.cell(r, c).text = val
        tbl.cell(r, c).text_frame.paragraphs[0].font.size = Pt(16)
n = s.shapes.add_textbox(Inches(0.7), Inches(4.1), Inches(12), Inches(3)).text_frame
n.word_wrap = True
for i, line in enumerate([
    "• Full-word scans avoided: (N − 5) / N ≈ 99.97%",
    "• A node transition is ONE map lookup, not a full word comparison — shown separately",
    "• Trie build time ≈ 130 ms, paid once at load",
    "• Times measured live with performance.now(); they vary by device and browser",
    "• 'Same top results?' = Yes for every query; 313 prefixes verified by automated test",
]):
    p = n.paragraphs[0] if i == 0 else n.add_paragraph()
    p.text = line; p.font.size = Pt(18); p.font.color.rgb = DARK

add_slide("Error Handling", [
    "Input: empty, spaces only, UPPERCASE, extra spaces, numbers, symbols — all handled",
    "No match: clear message instead of an empty box",
    "Dataset: missing file, invalid JSON, not a list, empty list → error message, search disabled",
    "Bad records skipped (bad word, negative/non-numeric popularity); duplicates merged",
    "Suggestions rendered with textContent (no HTML injection)",
])
add_slide("Conclusion", [
    "Working autocomplete engine with popularity-ranked top-5 suggestions",
    "Trie with cached top-K makes each query O(L + K), independent of list size",
    "Honest comparison: separate counts for records, transitions, build time and query time",
    "Limitations: synthetic popularity, exact prefix only, whole Trie in memory",
    "Future: typo tolerance, learn from user selections, compressed (radix) trie",
    "Thank you — Questions?",
])

out = HERE / "project-presentation.pptx"
prs.save(out)
print("Saved", out, "with", len(prs.slides), "slides")
