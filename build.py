#!/usr/bin/env python3
"""Generates the static ScrapperTools site into ./public. Run: python3 build.py"""
import os, datetime, html
SITE="https://scrappertools.com"; OUT="public"
TOOLS=[
 dict(slug="html-to-markdown",title="HTML to Markdown Converter",short="Paste scraped HTML, get clean Markdown or plain text.",
  desc="Convert raw HTML into clean Markdown or plain text in your browser. Nothing is uploaded. Strips scripts, styles, nav and ads so you keep the content that matters for LLM pipelines, notes, or datasets.",
  aff="scraperapi,apify",afftitle="Need the HTML fetched for you?",
  body="""<label>HTML</label><textarea id="in" placeholder="&lt;html&gt;...paste page source here..."></textarea>
<div class="row"><label style="margin:0"><input type="checkbox" id="strip" checked> Strip nav / header / footer / aside</label>
<select id="mode" style="width:auto"><option value="md">Markdown</option><option value="txt">Plain text</option></select>
<button class="btn" id="run">Convert</button><button class="btn secondary" id="copy">Copy</button><button class="btn secondary" id="dl">Download</button></div>
<div class="stat" id="stat"></div><label>Output</label><div class="out" id="out"></div>""",
  js=r"""
function conv(){var src=$("in").value;var doc=new DOMParser().parseFromString(src,"text/html");
["script","style","noscript","iframe","svg","template"].forEach(function(t){doc.querySelectorAll(t).forEach(function(n){n.remove()})});
if($("strip").checked)["nav","header","footer","aside","form"].forEach(function(t){doc.querySelectorAll(t).forEach(function(n){n.remove()})});
var md=$("mode").value==="md";
function walk(n){if(n.nodeType===3)return n.nodeValue.replace(/\s+/g," ");if(n.nodeType!==1)return"";
var tag=n.tagName.toLowerCase(),c=Array.from(n.childNodes).map(walk).join("");
if(!md)return /^(p|div|br|h[1-6]|li|tr|section|article|blockquote|pre)$/.test(tag)?c+"\n":c;
switch(tag){case"h1":case"h2":case"h3":case"h4":case"h5":case"h6":return"\n"+"#".repeat(+tag[1])+" "+c.trim()+"\n\n";
case"p":case"div":case"section":case"article":return"\n"+c.trim()+"\n\n";case"br":return"\n";case"strong":case"b":return"**"+c.trim()+"**";
case"em":case"i":return"*"+c.trim()+"*";case"code":return n.parentNode.tagName==="PRE"?c:"`"+c.trim()+"`";case"pre":return"\n```\n"+n.textContent.trim()+"\n```\n\n";
case"a":var h=n.getAttribute("href");return h?"["+c.trim()+"]("+h+")":c;case"img":return"!["+(n.getAttribute("alt")||"")+"]("+(n.getAttribute("src")||"")+")";
case"li":var d=0,p=n.parentNode;while(p&&p!==doc.body){if(/^(UL|OL)$/.test(p.tagName))d++;p=p.parentNode}
var bullet=n.parentNode.tagName==="OL"?(Array.from(n.parentNode.children).indexOf(n)+1)+". ":"- ";return"  ".repeat(Math.max(0,d-1))+bullet+c.trim()+"\n";
case"ul":case"ol":return"\n"+c+"\n";case"blockquote":return"\n> "+c.trim().replace(/\n/g,"\n> ")+"\n\n";case"hr":return"\n---\n";
case"tr":return"| "+Array.from(n.children).map(function(x){return walk(x).trim()}).join(" | ")+" |\n";
case"thead":return c+"|"+Array.from(n.querySelectorAll("th,td")).map(function(){return" --- |"}).join("")+"\n";case"table":return"\n"+c+"\n";default:return c}}
var out=walk(doc.body||doc).replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();$("out").textContent=out;
$("stat").textContent=(src.length+" chars in → "+out.length+" chars out ("+Math.round(100-out.length/Math.max(1,src.length)*100)+"% smaller)")}
$("run").onclick=conv;$("copy").onclick=function(){ST.copy($("out").textContent,this)};$("dl").onclick=function(){ST.dl($("mode").value==="md"?"page.md":"page.txt",$("out").textContent)};"""),
 dict(slug="css-selector-tester",title="CSS Selector Tester",short="Test selectors against pasted HTML and see every match instantly.",
  desc="Debug your scraper's selectors without re-running the crawl. Paste the page HTML, type a CSS selector, and see match count, matched text, and an attribute of your choice. Works with anything querySelectorAll supports.",
  aff="apify,scraperapi",afftitle="Selectors keep breaking?",
  body="""<label>HTML</label><textarea id="in" placeholder="Paste page source"></textarea>
<label>CSS selector</label><input type="text" id="sel" placeholder="div.product > h2 a" value="a">
<label>Attribute to extract (blank = text)</label><input type="text" id="attr" placeholder="href">
<div class="row"><button class="btn" id="run">Run selector</button><button class="btn secondary" id="csv">Download CSV</button></div>
<div class="stat" id="stat"></div><label>Matches</label><div class="out" id="out"></div>""",
  js=r"""var rows=[];function run(){rows=[];var doc=new DOMParser().parseFromString($("in").value,"text/html");
try{var m=doc.querySelectorAll($("sel").value);var a=$("attr").value.trim();
m.forEach(function(n,i){rows.push([i+1,a?(n.getAttribute(a)||""):n.textContent.trim().replace(/\s+/g," ").slice(0,300),n.outerHTML.slice(0,120)])});
$("stat").textContent=m.length+" match"+(m.length===1?"":"es");$("stat").className="stat";
$("out").textContent=rows.map(function(r){return r[0]+". "+r[1]}).join("\n")||"(no matches)"}catch(e){$("stat").textContent="Invalid selector: "+e.message;$("stat").className="stat err"}}
$("run").onclick=run;$("sel").addEventListener("input",run);$("csv").onclick=function(){ST.dl("matches.csv","index,value,snippet\n"+rows.map(function(r){return r.map(ST.csvCell).join(",")}).join("\n"),"text/csv")};"""),
 dict(slug="regex-extractor",title="Regex Data Extractor",short="Pull emails, prices, URLs, or any pattern out of text. Export CSV.",
  desc="Extract structured data from messy text with regular expressions. One-click presets for emails, phone numbers, URLs, prices and dates, or write your own pattern with capture groups. Export the matches as CSV or JSON.",
  aff="brightdata,oxylabs",afftitle="Extracting at scale?",
  body="""<label>Text</label><textarea id="in" placeholder="Paste text, HTML, logs, anything"></textarea>
<label>Pattern</label><input type="text" id="re" placeholder="([\\w.+-]+)@([\\w-]+\\.[\\w.]+)">
<div class="row"><span style="color:var(--muted);font-size:13px">Presets:</span>
<button class="btn secondary" data-p="[\\w.+-]+@[\\w-]+\\.[\\w.-]+">Emails</button>
<button class="btn secondary" data-p="https?://[^\\s\"'<>)]+">URLs</button>
<button class="btn secondary" data-p="[$€£]\\s?\\d[\\d,]*(?:\\.\\d{2})?">Prices</button>
<button class="btn secondary" data-p="\\+?\\d[\\d\\s().-]{7,}\\d">Phones</button>
<button class="btn secondary" data-p="\\b\\d{4}-\\d{2}-\\d{2}\\b">ISO dates</button></div>
<div class="row"><label style="margin:0"><input type="checkbox" id="uniq" checked> Unique only</label><button class="btn" id="run">Extract</button><button class="btn secondary" id="csv">CSV</button><button class="btn secondary" id="json">JSON</button></div>
<div class="stat" id="stat"></div><label>Matches</label><div class="out" id="out"></div>""",
  js=r"""var res=[];document.querySelectorAll("[data-p]").forEach(function(b){b.onclick=function(){$("re").value=b.dataset.p;run()}});
function run(){res=[];try{var r=new RegExp($("re").value,"g"),m,seen={};while((m=r.exec($("in").value))!==null){if(m[0]==="")r.lastIndex++;
var v=m.length>1?m.slice(1):[m[0]];var k=v.join("|");if($("uniq").checked&&seen[k])continue;seen[k]=1;res.push(v)}
$("stat").className="stat";$("stat").textContent=res.length+" match"+(res.length===1?"":"es");$("out").textContent=res.map(function(v){return v.join("  |  ")}).join("\n")||"(no matches)"}
catch(e){$("stat").className="stat err";$("stat").textContent="Invalid regex: "+e.message}}
$("run").onclick=run;$("csv").onclick=function(){ST.dl("matches.csv",res.map(function(r){return r.map(ST.csvCell).join(",")}).join("\n"),"text/csv")};
$("json").onclick=function(){ST.dl("matches.json",JSON.stringify(res.map(function(r){return r.length===1?r[0]:r}),null,2),"application/json")};"""),
 dict(slug="json-to-csv",title="JSON to CSV Converter",short="Flatten scraped JSON arrays into spreadsheet-ready CSV.",
  desc="Turn API responses and scraper output into CSV you can open in Excel or Google Sheets. Nested objects are flattened with dot notation, arrays are joined, and every key across all records becomes a column.",
  aff="apify,scraperapi",afftitle="Get JSON straight from any site",
  body="""<label>JSON (array of objects, or an object containing one)</label><textarea id="in" placeholder='[{"name":"Widget","price":9.99,"tags":["a","b"]}]'></textarea>
<div class="row"><select id="sep" style="width:auto"><option value=",">Comma</option><option value=";">Semicolon</option><option value="	">Tab</option></select>
<button class="btn" id="run">Convert</button><button class="btn secondary" id="copy">Copy</button><button class="btn secondary" id="dl">Download CSV</button></div>
<div class="stat" id="stat"></div><label>CSV</label><div class="out" id="out"></div>""",
  js=r"""function flat(o,p,r){r=r||{};for(var k in o){var v=o[k],key=p?p+"."+k:k;if(v&&typeof v==="object"&&!Array.isArray(v))flat(v,key,r);else if(Array.isArray(v))r[key]=v.map(function(x){return typeof x==="object"?JSON.stringify(x):x}).join("; ");else r[key]=v}return r}
function run(){try{var d=JSON.parse($("in").value);if(!Array.isArray(d)){var arr=Object.keys(d).map(function(k){return d[k]}).find(Array.isArray);d=arr||[d]}
var rows=d.map(function(x){return flat(x,"")}),cols=[];rows.forEach(function(r){Object.keys(r).forEach(function(k){if(cols.indexOf(k)<0)cols.push(k)})});
var sep=$("sep").value,csv=[cols.map(ST.csvCell).join(sep)].concat(rows.map(function(r){return cols.map(function(c){return ST.csvCell(r[c])}).join(sep)})).join("\n");
$("out").textContent=csv;$("stat").className="stat";$("stat").textContent=rows.length+" rows × "+cols.length+" columns"}catch(e){$("stat").className="stat err";$("stat").textContent="Invalid JSON: "+e.message}}
$("run").onclick=run;$("copy").onclick=function(){ST.copy($("out").textContent,this)};$("dl").onclick=function(){ST.dl("data.csv",$("out").textContent,"text/csv")};"""),
 dict(slug="user-agent-generator",title="User-Agent Generator",short="Fresh, realistic browser User-Agent strings for rotation.",
  desc="Generate current Chrome, Firefox, Safari and Edge User-Agent strings across Windows, macOS, Linux, Android and iOS. Copy one or export a list for your scraper's rotation pool. Includes your own current UA for comparison.",
  aff="brightdata,smartproxy",afftitle="Rotating UAs isn't enough. Rotate IPs too",
  body="""<div class="row"><label style="margin:0">Count <input type="number" id="n" value="20" min="1" max="500" style="width:80px"></label>
<select id="fam" style="width:auto"><option value="all">All browsers</option><option value="chrome">Chrome</option><option value="firefox">Firefox</option><option value="safari">Safari</option><option value="edge">Edge</option></select>
<select id="dev" style="width:auto"><option value="all">Desktop + mobile</option><option value="desktop">Desktop only</option><option value="mobile">Mobile only</option></select>
<button class="btn" id="run">Generate</button><button class="btn secondary" id="copy">Copy all</button><button class="btn secondary" id="dl">Download .txt</button></div>
<div class="stat" id="stat"></div><label>User-Agents</label><div class="out" id="out"></div>
<p style="color:var(--muted);font-size:13px">Your current User-Agent: <code id="mine"></code></p>""",
  js=r"""$("mine").textContent=navigator.userAgent;var rnd=function(a){return a[Math.floor(Math.random()*a.length)]};var ri=function(a,b){return a+Math.floor(Math.random()*(b-a+1))};
var cv=function(){return ri(122,140)+".0."+ri(6000,7200)+"."+ri(50,220)},ff=function(){return ri(122,142)+".0"},sf=function(){return rnd(["17.4","17.5","17.6","18.0","18.1","18.2","18.3"])},mac=function(){return"10_15_7"},andv=function(){return ri(11,15)},ios=function(){return rnd(["17_4","17_5","17_6","18_0","18_1","18_2","18_3"])};
var G={chrome:{desktop:[function(){return"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"+cv()+" Safari/537.36"},function(){return"Mozilla/5.0 (Macintosh; Intel Mac OS X "+mac()+") AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"+cv()+" Safari/537.36"},function(){return"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"+cv()+" Safari/537.36"}],
mobile:[function(){return"Mozilla/5.0 (Linux; Android "+andv()+"; "+rnd(["Pixel 8","Pixel 9","SM-S928B","SM-A556B","CPH2609"])+") AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"+cv()+" Mobile Safari/537.36"},function(){return"Mozilla/5.0 (iPhone; CPU iPhone OS "+ios()+" like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/"+cv()+" Mobile/15E148 Safari/604.1"}]},
firefox:{desktop:[function(){var v=ff();return"Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:"+v+") Gecko/20100101 Firefox/"+v},function(){var v=ff();return"Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:"+v+") Gecko/20100101 Firefox/"+v},function(){var v=ff();return"Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:"+v+") Gecko/20100101 Firefox/"+v}],mobile:[function(){var v=ff();return"Mozilla/5.0 (Android "+andv()+"; Mobile; rv:"+v+") Gecko/"+v+" Firefox/"+v}]},
safari:{desktop:[function(){return"Mozilla/5.0 (Macintosh; Intel Mac OS X "+mac()+") AppleWebKit/605.1.15 (KHTML, like Gecko) Version/"+sf()+" Safari/605.1.15"}],mobile:[function(){return"Mozilla/5.0 (iPhone; CPU iPhone OS "+ios()+" like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/"+sf()+" Mobile/15E148 Safari/604.1"},function(){return"Mozilla/5.0 (iPad; CPU OS "+ios()+" like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/"+sf()+" Mobile/15E148 Safari/604.1"}]},
edge:{desktop:[function(){var v=cv();return"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"+v+" Safari/537.36 Edg/"+v},function(){var v=cv();return"Mozilla/5.0 (Macintosh; Intel Mac OS X "+mac()+") AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"+v+" Safari/537.36 Edg/"+v}],mobile:[function(){var v=cv();return"Mozilla/5.0 (Linux; Android "+andv()+"; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"+v+" Mobile Safari/537.36 EdgA/"+v}]}};
function run(){var fam=$("fam").value,dev=$("dev").value,pool=[];Object.keys(G).forEach(function(f){if(fam!=="all"&&f!==fam)return;Object.keys(G[f]).forEach(function(d){if(dev!=="all"&&d!==dev)return;pool=pool.concat(G[f][d])})});
var out=[];for(var i=0;i<Math.min(500,+$("n").value||1);i++)out.push(rnd(pool)());$("out").textContent=out.join("\n");$("stat").textContent=out.length+" generated"}
$("run").onclick=run;$("copy").onclick=function(){ST.copy($("out").textContent,this)};$("dl").onclick=function(){ST.dl("user-agents.txt",$("out").textContent)};run();"""),
 dict(slug="robots-txt-checker",title="robots.txt Checker",short="Paste a robots.txt and see if your bot is allowed to fetch a path.",
  desc="Check whether a URL path is allowed or disallowed for a given user-agent before you crawl it. Implements the Google robots.txt matching rules: longest-match wins, Allow beats Disallow on ties, wildcards and end anchors supported. Also lists crawl-delay and sitemaps.",
  aff="scraperapi,oxylabs",afftitle="Blocked anyway? These handle it",
  body="""<label>robots.txt contents</label><textarea id="in" placeholder="User-agent: *&#10;Disallow: /private/&#10;Allow: /private/public-page"></textarea>
<label>Your User-agent token</label><input type="text" id="ua" value="*" placeholder="Googlebot, MyScraper, *">
<label>Path to test</label><input type="text" id="path" value="/" placeholder="/products/123?ref=1">
<div class="row"><button class="btn" id="run">Check</button></div><div class="stat" id="stat"></div><label>Details</label><div class="out" id="out"></div>""",
  js=r"""function parse(t){var groups=[],cur=null,sitemaps=[];t.split(/\r?\n/).forEach(function(l){l=l.replace(/#.*/,"").trim();if(!l)return;var i=l.indexOf(":");if(i<0)return;var k=l.slice(0,i).trim().toLowerCase(),v=l.slice(i+1).trim();
if(k==="user-agent"){if(!cur||cur.rules.length||cur.delay){cur={agents:[],rules:[],delay:null};groups.push(cur)}cur.agents.push(v.toLowerCase())}
else if(cur&&(k==="allow"||k==="disallow"))cur.rules.push({allow:k==="allow",path:v});else if(cur&&k==="crawl-delay")cur.delay=v;else if(k==="sitemap")sitemaps.push(v)});return{groups:groups,sitemaps:sitemaps}}
function toRe(p){return new RegExp("^"+p.replace(/[.+?^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*").replace(/\\\$$/,"$"))}
function run(){var r=parse($("in").value),ua=$("ua").value.trim().toLowerCase(),path=$("path").value||"/";
var g=r.groups.find(function(g){return g.agents.some(function(a){return a!=="*"&&(ua.indexOf(a)>=0||a.indexOf(ua)>=0)})})||r.groups.find(function(g){return g.agents.indexOf("*")>=0});
var lines=[];if(!g){$("stat").className="stat";$("stat").textContent="ALLOWED — no matching group for '"+ua+"'";$("out").textContent="No rules apply. "+(r.sitemaps.length?"Sitemaps:\n"+r.sitemaps.join("\n"):"");return}
var best=null;g.rules.forEach(function(rule){if(!rule.path){return}var m=toRe(rule.path).test(path);lines.push((m?"✔ ":"  ")+(rule.allow?"Allow: ":"Disallow: ")+rule.path);
if(m&&(!best||rule.path.length>best.path.length||(rule.path.length===best.path.length&&rule.allow)))best=rule});
var ok=!best||best.allow;$("stat").className="stat"+(ok?"":" err");$("stat").textContent=(ok?"ALLOWED":"DISALLOWED")+" for '"+ua+"' at "+path+(best?"  (matched rule: "+best.path+")":"  (no matching rule)");
$("out").textContent="Group: User-agent "+g.agents.join(", ")+(g.delay?"\nCrawl-delay: "+g.delay+"s":"")+"\n\n"+lines.join("\n")+(r.sitemaps.length?"\n\nSitemaps:\n"+r.sitemaps.join("\n"):"")}
$("run").onclick=run;"""),
 dict(slug="proxy-cost-calculator",title="Proxy Cost Calculator",short="Estimate monthly proxy spend by pages, page size, and provider rate.",
  desc="Figure out what your crawl actually costs before you sign a proxy contract. Enter pages per month and average page weight, and compare residential, datacenter, ISP and mobile pricing side by side. Typical list prices are prefilled; adjust to your quote.",
  aff="brightdata,oxylabs,smartproxy",afftitle="Compare live pricing",
  body="""<div class="row"><label>Pages / month <input type="number" id="pages" value="1000000" style="width:150px"></label>
<label>Avg page size (KB) <input type="number" id="kb" value="350" style="width:110px"></label>
<label>Retry overhead % <input type="number" id="retry" value="15" style="width:90px"></label></div>
<table style="margin-top:14px"><thead><tr><th>Proxy type</th><th>$ / GB</th><th>Monthly GB</th><th>Monthly cost</th><th>Cost per 1k pages</th></tr></thead>
<tbody id="tb"><tr><td>Datacenter</td><td><input type="number" step="0.01" value="0.60"></td><td></td><td></td><td></td></tr>
<tr><td>ISP / static residential</td><td><input type="number" step="0.01" value="3.50"></td><td></td><td></td><td></td></tr>
<tr><td>Residential (rotating)</td><td><input type="number" step="0.01" value="5.00"></td><td></td><td></td><td></td></tr>
<tr><td>Mobile</td><td><input type="number" step="0.01" value="14.00"></td><td></td><td></td><td></td></tr></tbody></table>
<div class="stat" id="stat"></div>""",
  js=r"""function run(){var gb=(+$("pages").value)*(+$("kb").value)/1048576*(1+(+$("retry").value)/100);
document.querySelectorAll("#tb tr").forEach(function(tr){var rate=+tr.querySelector("input").value,c=tr.children;c[2].textContent=gb.toFixed(1);c[3].textContent="$"+(gb*rate).toFixed(2);c[4].textContent="$"+((gb*rate)/(+$("pages").value)*1000).toFixed(3)});
$("stat").textContent="Total transfer: "+gb.toFixed(1)+" GB / month including retries. Tip: block images and fonts to cut page weight 60–80%."}
document.querySelectorAll("input").forEach(function(i){i.addEventListener("input",run)});run();"""),
]
def layout(title,desc,body,path,extra_js="",is_tool=False):
    canon=SITE+path
    nav="".join('<a href="/tools/%s">%s</a>'%(t["slug"],t["title"].split(" ")[0] if False else t["title"].replace(" Converter","").replace(" Generator","").replace(" Extractor","").replace(" Calculator","").replace(" Checker","").replace(" Tester","")) for t in TOOLS[:4])
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)} | ScrapperTools</title><meta name="description" content="{html.escape(desc)}"><link rel="canonical" href="{canon}">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:url" content="{canon}"><meta property="og:type" content="website">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🕷️</text></svg>">
<link rel="stylesheet" href="/assets/site.css">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"{'SoftwareApplication' if is_tool else 'WebSite'}","name":"{html.escape(title)}","url":"{canon}","description":"{html.escape(desc)}"{',"applicationCategory":"DeveloperApplication","operatingSystem":"Web","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}' if is_tool else ''}}}</script>
</head><body><header><div class="wrap"><a class="logo" href="/">Scrapper<b>Tools</b></a><nav>{nav}<a href="/#tools">All tools</a></nav></div></header>
<main><div class="wrap">{body}</div></main>
<footer><div class="wrap"><a href="/">Home</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="mailto:hello@scrappertools.com">Contact</a><div style="margin-top:10px">© {datetime.date.today().year} ScrapperTools. Free browser-side tools for web scraping. Nothing you paste leaves your device.</div></div></footer>
<script src="/assets/site.js"></script>{extra_js}</body></html>"""
def write(path,content):
    p=os.path.join(OUT,path.lstrip("/")); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,"w").write(content)
subscribe="""<div class="panel"><h4 style="margin:0 0 6px">New scraping tools weekly</h4><p style="margin:0 0 10px;color:var(--muted);font-size:14px">One email when a tool ships. No spam, unsubscribe anytime.</p><form class="sub"><input type="email" required placeholder="you@company.com"><button class="btn" type="submit">Join</button></form><div class="stat"></div></div>"""
# Landing
cards="".join(f'<a class="card" href="/tools/{t["slug"]}"><h3>{t["title"]}</h3><p>{t["short"]}</p></a>' for t in TOOLS)
home=f"""<div class="hero"><h1>Free web scraping tools that run in your browser.</h1><p>Convert, test, extract and calculate without uploading a byte. Built for people who scrape for a living and just need the utility to work.</p>
<a class="btn" href="#tools">Open the tools</a> <a class="btn secondary" href="/about">Why free?</a></div>
<div class="ad leader" data-slot="home-leader">Ad</div>
<h2 id="tools">Tools</h2><div class="grid">{cards}</div>
<div class="tool" style="margin-top:30px"><div class="prose"><h2>Why these tools exist</h2><p>Every scraping project needs the same boring utilities: check a selector, clean some HTML, flatten JSON, guess what proxies will cost. Most sites that offer them upload your data to a server. These don't. Every tool on ScrapperTools runs entirely in your browser, so client HTML, logs, and API responses never leave your machine.</p>
<h2>How ScrapperTools makes money</h2><p>Display ads and affiliate links to proxy and scraping API providers we'd recommend anyway. That keeps the tools free and lets us keep adding new ones. If you sign up for a provider through a link here, we may earn a commission at no cost to you.</p></div>
<aside>{subscribe}<div class="panel aff" data-aff="scraperapi,brightdata,apify" data-title="Providers we recommend"></div><div class="ad" data-slot="home-side">Ad</div></aside></div>"""
write("index.html",layout("Free Web Scraping Tools","Free browser-side tools for web scraping: HTML to Markdown, CSS selector tester, regex extractor, JSON to CSV, User-Agent generator, robots.txt checker, proxy cost calculator.",home,"/"))
for t in TOOLS:
    body=f"""<h1>{t["title"]}<span class="tag">free · runs locally</span></h1><p style="color:var(--muted);max-width:720px">{t["desc"]}</p>
<div class="tool"><div><div class="panel">{t["body"]}</div><div class="ad leader" data-slot="{t["slug"]}-bottom">Ad</div>
<div class="prose"><h2>About this tool</h2><p>{t["desc"]} Everything happens in your browser with plain JavaScript. No account, no upload, no limits.</p>
<h2>Other tools</h2><ul>{"".join(f'<li><a href="/tools/{o["slug"]}">{o["title"]}</a> — {o["short"]}</li>' for o in TOOLS if o is not t)}</ul></div></div>
<aside><div class="panel aff" data-aff="{t["aff"]}" data-title="{t["afftitle"]}"></div><div class="ad" data-slot="{t["slug"]}-side">Ad</div>{subscribe}</aside></div>"""
    js='<script>(function(){var $=function(i){return document.getElementById(i)};'+t["js"]+'})();</script>'
    write(f"tools/{t['slug']}.html",layout(t["title"],t["short"]+" "+t["desc"].split(".")[0]+".",body,f"/tools/{t['slug']}",js,True))
about="""<div class="prose"><h1>About ScrapperTools</h1><p>ScrapperTools is a collection of small, fast utilities for people who build and run web scrapers: data engineers, growth teams, researchers, and indie developers. Each tool solves one recurring chore and runs entirely in your browser.</p>
<h2>Principles</h2><ul><li><b>Nothing leaves your device.</b> Paste production HTML or customer data without worrying where it goes.</li><li><b>No sign-up.</b> Open the page, use the tool, close the tab.</li><li><b>Honest about money.</b> The site is funded by ads and affiliate commissions from proxy and scraping API providers. We only list providers we would use.</li></ul>
<h2>Roadmap</h2><p>Coming next: a hosted crawl API (URL in, clean Markdown out) powered by our fork of the open-source Crawl4AI engine, an XPath tester, a sitemap parser, and a rate-limit planner. Join the list on any tool page to hear when they ship.</p>
<h2>Contact</h2><p>Email <a href="mailto:hello@scrappertools.com">hello@scrappertools.com</a>.</p></div>"""
write("about.html",layout("About","Who builds ScrapperTools, how the tools work, and how the site makes money.",about,"/about"))
privacy="""<div class="prose"><h1>Privacy Policy</h1><p><i>Last updated: %s</i></p>
<h2>What we collect</h2><p>The tools on this site process your input entirely in your browser. We do not receive, store, or transmit the HTML, text, JSON or other data you paste into a tool.</p>
<p>If you subscribe to our email list, we store your email address with our email provider (Klaviyo) to send you product updates. You can unsubscribe from any email.</p>
<h2>Advertising and cookies</h2><p>We use Google AdSense to display ads. Google and its partners may use cookies, including the DoubleClick cookie, to serve ads based on your prior visits to this and other websites. You can opt out of personalised advertising at <a href="https://www.google.com/settings/ads" rel="noopener">Google Ads Settings</a>. Third-party vendors may also use cookies to serve ads; see <a href="https://policies.google.com/technologies/ads" rel="noopener">Google's advertising policies</a>.</p>
<h2>Affiliate links</h2><p>Some links to third-party services are affiliate links. If you sign up through them we may receive a commission. This does not affect the price you pay.</p>
<h2>Analytics</h2><p>We use privacy-respecting, cookie-free aggregate analytics provided by our hosting platform to count page views.</p>
<h2>Your rights</h2><p>Residents of the EU, UK and California may request access to or deletion of personal data we hold (which is limited to your email address if you subscribed). Contact <a href="mailto:hello@scrappertools.com">hello@scrappertools.com</a>.</p></div>""" % datetime.date.today().isoformat()
write("privacy.html",layout("Privacy Policy","How ScrapperTools handles your data, cookies, advertising and affiliate links.",privacy,"/privacy"))
terms="""<div class="prose"><h1>Terms of Use</h1><p>By using ScrapperTools you agree to these terms.</p>
<h2>Use of the tools</h2><p>The tools are provided free of charge, as-is, without warranty of any kind. You are responsible for how you use their output, including complying with the terms of service, robots.txt directives, and applicable laws of any website you scrape.</p>
<h2>No liability</h2><p>ScrapperTools is not liable for any damages arising from use of the site, including data loss, blocked IPs, or legal claims related to your scraping activity.</p>
<h2>Third-party services</h2><p>Links to third-party providers are provided for convenience. We are not responsible for their services, pricing, or policies.</p>
<h2>Changes</h2><p>We may update these terms at any time. Continued use of the site constitutes acceptance.</p></div>"""
write("terms.html",layout("Terms of Use","Terms governing use of the free tools on ScrapperTools.",terms,"/terms"))
write("robots.txt","User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n"%SITE)
write("ads.txt","# Add your AdSense line once approved, e.g.:\n# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n")
urls=["/","/about","/privacy","/terms"]+[f"/tools/{t['slug']}" for t in TOOLS]
write("sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+"".join(f"<url><loc>{SITE}{u}</loc><changefreq>weekly</changefreq></url>" for u in urls)+"</urlset>")
write("llms.txt","# ScrapperTools\n\n> Free browser-side web scraping utilities. No upload, no signup.\n\n## Tools\n"+"".join(f"- [{t['title']}]({SITE}/tools/{t['slug']}): {t['short']}\n" for t in TOOLS))
print("built",len(urls),"pages")
