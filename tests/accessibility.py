"""Static palette contrast, native controls, and safe external navigation."""
import re
from pathlib import Path
from html.parser import HTMLParser
from xml.etree import ElementTree as ET
css=Path('journey-v7.css').read_text()
palette={}
def props(s):return dict(re.findall(r'(--[a-z-]+):\s*(#[0-9a-fA-F]{3,8})',s))
for rule in re.findall(r'(?:^|\n):root\{([^}]+)\}',css):palette.update(props(rule))
def rgb(c):
 c=c.lstrip('#')
 if len(c)==3:c=''.join(x*2 for x in c)
 return [int(c[i:i+2],16)/255 for i in (0,2,4)]
def lum(c):return sum(k*(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for k,x in zip((.2126,.7152,.0722),rgb(c)))
def ratio(a,b):
 a,b=sorted([lum(a),lum(b)],reverse=True);return (a+.05)/(b+.05)
palettes={'night':palette}
for mood in ('dawn','day','dusk'):
 match=re.search(r':root\[data-mood="'+mood+r'"\]\{([^}]+)\}',css)
 assert match,mood
 palettes[mood]={**palette,**props(match.group(1))}
for mood,p in palettes.items():
 for foreground,background in (('--text','--ink'),('--muted','--ink'),('--accent','--ink'),('--on-accent','--accent'),('--accent','--surface'),('--prose','--ink')):
  result=ratio(p[foreground],p[background])
  assert result>=4.5,(mood,foreground,background,result)
 print(mood, 'minimum text contrast',round(min(ratio(p[a],p[b]) for a,b in (('--text','--ink'),('--muted','--ink'),('--accent','--ink'),('--on-accent','--accent'),('--accent','--surface'),('--prose','--ink'))),2))
class Inspect(HTMLParser):
 def __init__(self):super().__init__();self.external=0;self.buttons=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='a':
   href=a.get('href','')
   if href.startswith('https://'):
    assert a.get('target')=='_blank',href
    assert {'noopener','noreferrer'}<=set(a.get('rel','').split()),href
    self.external+=1
   elif 'person.url' not in href and 'project.url' not in href:assert a.get('target')!='_blank',href
  if tag=='button' and 'data-mood-cycle' in a:
   assert a.get('type')=='button' and a.get('aria-label')
   self.buttons+=1
for source in ('index.html','_layouts/post.html'):
 page=Path(source).read_text();parser=Inspect();parser.feed(page)
 assert parser.external and parser.buttons==1,source
 assert page.index('/journey-clock.js')<page.index('/journey-v7.css'),source
assert 'prefers-reduced-motion:reduce' in css
assert '.mood-toggle:focus-visible' in css
assert '.mood-toggle[hidden]{display:none}' in css
assert 'include_relative eustochia-journey.svg' in Path('index.html').read_text()
ET.parse('eustochia-journey.svg')
print("Palette contrast, markup, reduced-motion rules and external links passed.")

assert '@media(hover:hover) and (pointer:fine)' in css
assert '.frame:hover .mood-toggle' in css and '.mood-toggle:focus-visible' in css
assert 'data-mood-title' in Path('index.html').read_text()
projects=Path('_data/projects.yml').read_text()
assert 'visibility: private' in projects and 'name: Telos' in projects and 'url:' not in projects
assert 'project.visibility == "public" and project.url' in Path('index.html').read_text()
assert 'site.data.influences' in Path('index.html').read_text()
print("Hover/focus, scene titles, private project safety and influence list passed.")

assert "data-local-clock" in Path("index.html").read_text()
assert "visual-inspiration" in Path("index.html").read_text() and "Outside of software" not in Path("index.html").read_text()
assert Path("telos-mark.svg").exists()
ET.parse("telos-mark.svg")
print("Original Greek-themed scene, visual inspiration and clock markup passed.")

svg=Path("eustochia-journey.svg").read_text()
for mood in ("dawn","day","dusk","night"):
 assert f"wanderer-pose pose-{mood}" in svg and f"data-mood=\"{mood}\"] .horizon-art .pose-{mood}" in css
assert ".horizon-art .wanderer-pose{opacity:0" in css
print("All four illustrated poses and CSS visibility selectors present.")

assert "crescent-mask" in svg and "celestial-moon" in svg and "celestial-sun" in svg
assert 'data-mood="night"] .horizon-art .celestial-moon' in css
assert 'data-mood="day"] .horizon-art .celestial-sun' in css
print("Sun and moon visibility and crescent shape rules passed.")

assert not re.search(r'\[data-mood="[^"]+"\]\s+\.hero-art\s+\.mood-toggle\{[^}]*(?:left|top|right|bottom):',css), 'Mood-specific button position found' 
print('Celestial control position stays fixed across moods.')

assert '[data-mood-reset]' in Path('journey-clock.js').read_text()
assert '.mood-reset[hidden]{display:none!important}' in css
assert 'data-mood-reset hidden' in Path('index.html').read_text()
print('Accessible reset control present and hidden by default.')

for source in ('index.html','_layouts/post.html'):
 page=Path(source).read_text()
 assert 'Yes, I was built with AI - and proud of it' in page
 assert 'class="ai-easter-egg"' in page and 'aria-describedby="ai-credit-note"' in page
 assert 'id="ai-credit-note"' in page
assert '.ai-easter-egg:hover .ai-credit-note' in css and '.ai-easter-egg[open] .ai-credit-note' in css
assert 'cursive' in css and '.ai-credit-note{transition:none!important}' in css
print('Handwritten credit hover, focus and native tap toggle present.')

assert 'font-family:"Site Handwritten"' in css and 'data:font/ttf;base64,' in css
assert Path('licenses/Caveat-OFL.txt').read_text().startswith('Copyright 2014 The Caveat Project Authors')


# The touch/narrow layout updates artwork color directly, retaining a tiny
# opacity/transform transition and the existing reduced-motion override.
assert '@media (max-width:780px), (hover:none) and (pointer:coarse)' in css
assert '.theme-ready .horizon-art ellipse,.theme-ready .horizon-art g{transition:none}' in css
assert '.horizon-art rect[filter="url(#grain)"]{display:none}' in css
assert 'touch-action:manipulation' in css
print('Mobile theme avoids per-path interpolation and filtered grain.')
