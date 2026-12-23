# Builds separate pages (index/about/transformations/programs/contact) from the one-page source.
import re, json, sys
src=open('_source/site.html').read()
out=sys.argv[1] if len(sys.argv)>1 else '/home/claude/site/out'
import os; os.makedirs(out,exist_ok=True)
SITE="https://30plusmenclub.in"
url={"home":"/","about":"/about.html","transformations":"/transformations.html","programs":"/programs.html","pyramid":"/pyramid.html","contact":"/contact.html"}
ids=["home","about","transformations","programs","pyramid","contact"]
file={"home":"./","about":"about.html","transformations":"transformations.html","programs":"programs.html","pyramid":"pyramid.html","contact":"contact.html"}
fname={"home":"index.html","about":"about.html","transformations":"transformations.html","programs":"programs.html","pyramid":"pyramid.html","contact":"contact.html"}
m=re.search(r'const seo=\{(.*?)\};',src,re.S)
seo=json.loads('{'+re.sub(r'(\w+):\[','"\\1":[',m.group(1))+'}')
mains={}
for i in ids:
    st=src.index(f'<main class="page" id="page-{i}" hidden>'); en=src.index('</main>',st)+len('</main>')
    mains[i]=(st,en)
for i in ids:
    s=src
    # keep only this page's <main>
    for j in sorted(ids,key=lambda k:-mains[k][0]):
        st,en=mains[j]
        s=s[:st]+(s[st:en].replace(f'<main class="page" id="page-{j}" hidden>',f'<main class="page" id="page-{j}">',1) if j==i else '')+s[en:]
    t,d=seo[i]
    s=re.sub(r'<title>[^<]*</title>',f'<title>{t}</title>',s,count=1)
    s=re.sub(r'<meta name="description" content="[^"]*">',f'<meta name="description" content="{d}">',s,count=1)
    s=re.sub(r'<meta property="og:title" content="[^"]*">',f'<meta property="og:title" content="{t}">',s,count=1)
    s=re.sub(r'<meta property="og:description" content="[^"]*">',f'<meta property="og:description" content="{d}">',s,count=1)
    s=s.replace('<meta property="og:type" content="website">',f'<link rel="canonical" href="{SITE}{url[i]}">\n<meta property="og:type" content="website">\n<meta property="og:url" content="{SITE}{url[i]}">\n<meta property="og:image" content="{SITE}/img/prashanth-chair.jpg">',1)
    if i!="home": s=re.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "FAQPage".*?</script>\n','',s,count=1,flags=re.S)
    for j in ids: s=s.replace(f'href="#{j}"',f'href="{file[j]}"')
    s=re.sub(r'(<a href="[^"]*" data-nav="'+i+'")',r'\1 class="on" aria-current="page"',s)
    # router -> old #links redirect + nothing else
    rs=s.index('  const ids=["home"'); re_=s.index('addEventListener("hashchange",show);show();')+len('addEventListener("hashchange",show);show();')
    s=s[:rs]+'''  // old one-page links (#about, #programs…) open the new pages
  const old={about:"about.html",transformations:"transformations.html",programs:"programs.html",pyramid:"pyramid.html",contact:"contact.html"};
  const h=location.hash.slice(1);if(old[h]&&!location.pathname.endsWith(old[h]))location.replace(old[h]);'''+s[re_:]
    s=s.replace('else{a.href="#contact";a.removeAttribute("target");}','else{a.href="contact.html";a.removeAttribute("target");}')
    # guard contact-only scripts
    s=s.replace('goWa.addEventListener(','goWa&&goWa.addEventListener(').replace('goTg.addEventListener(','goTg&&goTg.addEventListener(')
    s=s.replace('  form.addEventListener("submit"','  if(form){form.addEventListener("submit"')
    s=s.replace('document.getElementById("again").addEventListener("click",()=>{form.reset();sent.hidden=true;wrap.hidden=false;});','document.getElementById("again").addEventListener("click",()=>{form.reset();sent.hidden=true;wrap.hidden=false;});}')
    open(f'{out}/{fname[i]}','w').write(s)
print('built', out)
