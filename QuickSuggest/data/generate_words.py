"""
Generates data/words.json for QuickSuggest.

The popularity scores are SYNTHETIC (random, but repeatable because of the
fixed seed). They are NOT real search analytics. They exist only so the app
has something realistic-looking to rank by.

Run from the QuickSuggest folder:   python data/generate_words.py
"""
import json
import random
from pathlib import Path

random.seed(7)  # same seed -> same file every time

# Single words (topics people might search for)
BASE_WORDS = """
program programming project product production profile progress professional
python java javascript html css react node data database design developer
development engineering engineer computer science software hardware network
security cloud server website web app application mobile android iphone laptop
keyboard mouse monitor camera phone tablet music movie movies song songs video
game games gaming sport sports cricket football tennis chess news weather
travel train flight hotel food recipe recipes pizza pasta coffee tea cake bread
chicken health fitness yoga diet doctor medicine hospital school college
university exam exams math maths physics chemistry biology history geography
english hindi language grammar dictionary book books novel library story poem
art drawing painting photo photography fashion shoes shirt dress watch bag
money bank banking finance budget tax insurance loan job jobs resume interview
career business marketing startup company office meeting email market stock
crypto bitcoin car cars bike bus taxi map maps city country india delhi mumbai
pune bangalore london paris tokyo river mountain beach park garden flower tree
animal dog cat bird fish weather rain summer winter festival holiday birthday
wedding party gift shopping sale offer discount price review reviews tutorial
course courses class lecture notes assignment homework quiz test question
answer solution problem algorithm algorithms structure structures tree trie
graph sorting search searching engine robot robotics ai machine learning deep
neural model chatbot internet wifi bluetooth battery charger cable printer
scanner speaker headphones earphones television radio podcast podcasts blog
youtube channel social media friends family home house kitchen room bed table
chair window door light electricity water energy solar power plant planet space
rocket satellite earth moon star sun climate environment pollution recycling
""".split()

# Second words used to build two-word phrases such as "programming tutorial"
MODIFIERS = """
tutorial guide course basics examples projects ideas tips tricks notes book
books questions answers interview jobs salary near me online free download app
price review reviews best top list for beginners in hindi pdf video videos
management design training certificate news today live update history meaning
definition vs comparison tools software kit set class classes exam syllabus
""".split()

entries = {}

for word in BASE_WORDS:
    entries[word] = random.randint(5_000, 100_000)

for word in BASE_WORDS:
    for mod in MODIFIERS:
        phrase = f"{word} {mod}"
        # Phrases are usually less popular than single words
        entries.setdefault(phrase, random.randint(10, 20_000))

data = [{"word": w, "popularity": p} for w, p in entries.items()]
random.shuffle(data)  # file order is NOT sorted, so ranking must be done by the code

out = Path(__file__).parent / "words.json"
out.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
print(f"Wrote {len(data)} entries to {out}")
