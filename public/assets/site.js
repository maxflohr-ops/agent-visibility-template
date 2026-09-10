// ScrapperTools monetization + shared UI. Edit ST_CONFIG only.
window.ST_CONFIG = {
  adsenseClient: "",            // e.g. "ca-pub-1234567890123456" once AdSense approves the site
  klaviyoCompanyId: "QXb5XX",
  klaviyoListId: "VUhYxj",
  affiliates: {                 // replace hrefs with your affiliate links once approved
    brightdata: {name:"Bright Data", href:"https://brightdata.com/?ref=scrappertools", blurb:"Largest proxy network, pay-as-you-go"},
    oxylabs:    {name:"Oxylabs",     href:"https://oxylabs.io/?ref=scrappertools",    blurb:"Enterprise proxies + Web Scraper API"},
    scraperapi: {name:"ScraperAPI",  href:"https://www.scraperapi.com/?ref=scrappertools", blurb:"One API call handles proxies, browsers, CAPTCHAs"},
    apify:      {name:"Apify",       href:"https://apify.com/?ref=scrappertools",     blurb:"Ready-made scrapers for 2,000+ sites"},
    smartproxy: {name:"Decodo (Smartproxy)", href:"https://decodo.com/?ref=scrappertools", blurb:"Cheapest residential entry tier"}
  }
};
(function(){
  var c = window.ST_CONFIG;
  // AdSense: inject once a client id exists, otherwise leave labelled placeholders.
  if (c.adsenseClient) {
    var s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";
    s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+c.adsenseClient;document.head.appendChild(s);
    document.querySelectorAll(".ad").forEach(function(el){
      el.className="ad-live";el.innerHTML='<ins class="adsbygoogle" style="display:block" data-ad-client="'+c.adsenseClient+'" data-ad-slot="'+(el.dataset.slot||"")+'" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      (window.adsbygoogle=window.adsbygoogle||[]).push({});
    });
  }
  // Affiliate blocks
  document.querySelectorAll("[data-aff]").forEach(function(el){
    var keys=el.dataset.aff.split(",");var html='<h4>'+(el.dataset.title||"Recommended providers")+'</h4><ul>';
    keys.forEach(function(k){var a=c.affiliates[k.trim()];if(!a)return;html+='<li><a href="'+a.href+'" rel="sponsored nofollow noopener" target="_blank" data-track="'+k+'">'+a.name+'</a> <small>&mdash; '+a.blurb+'</small></li>';});
    el.innerHTML=html+'</ul><small>Some links are affiliate links. They cost you nothing and keep these tools free.</small>';
  });
  // Klaviyo email capture
  document.querySelectorAll("form.sub").forEach(function(f){
    f.addEventListener("submit",function(e){
      e.preventDefault();var email=f.querySelector("input[type=email]").value;var msg=f.parentNode.querySelector(".stat");
      fetch("https://a.klaviyo.com/client/subscriptions/?company_id="+c.klaviyoCompanyId,{method:"POST",headers:{"Content-Type":"application/json","revision":"2024-10-15"},
        body:JSON.stringify({data:{type:"subscription",attributes:{profile:{data:{type:"profile",attributes:{email:email,properties:{source:"scrappertools.com",page:location.pathname}}}},custom_source:"scrappertools.com"},relationships:{list:{data:{type:"list",id:c.klaviyoListId}}}}})})
      .then(function(r){msg.textContent=r.ok||r.status===202?"You're in. Watch for new tools weekly.":"Something went wrong, try again.";f.reset();})
      .catch(function(){msg.textContent="Network error, try again.";});
    });
  });
  // Shared helpers for tools
  window.ST={
    dl:function(name,text,type){var b=new Blob([text],{type:type||"text/plain"});var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;a.click();},
    copy:function(text,btn){navigator.clipboard.writeText(text).then(function(){var t=btn.textContent;btn.textContent="Copied";setTimeout(function(){btn.textContent=t;},1200);});},
    csvCell:function(v){v=v==null?"":String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
  };
})();
