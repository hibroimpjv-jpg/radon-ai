# python build.py https://your-site.netlify.app  ->  one page with everything inside, ready for the exe
import re,sys,base64,pathlib
d=pathlib.Path(__file__).parent;site=sys.argv[1].rstrip('/')
assert re.fullmatch(r'https?://[a-z0-9.:-]+',site),'That is not a site address'
h=(d/'index.html').read_text('utf-8')
h=h.replace('href="images/icon.png"','href="data:image/png;base64,'+base64.b64encode((d/'images/icon.png').read_bytes()).decode()+'"')
h=re.sub(r'<script src="([a-z]+\.js)"></script>',lambda m:'<script>'+("const SITE='"+site+"'\n" if m[1]=='base.js' else '')+(d/m[1]).read_text('utf-8')+'</script>',h)
assert 'src="' not in h
(d/'Radon AI.html').write_text(h,'utf-8',newline='\n');print('built for',site,len(h))
