"""Tell IndexNow (Bing, Yandex and others) which pages of openseforim.org changed: the sitemap URLs whose <lastmod> is
today or yesterday (UTC), or all of them with --all. Run by .github/workflows/indexnow.yml (the laptop's network policy
blocks the call). The key file <KEY>.txt is in the site root."""
import json, re, sys, urllib.request
from datetime import date, timedelta
from pathlib import Path

KEY = "2f2813c4d9225671f8342f838d6f12e3"
HOST = "openseforim.org"
sm = (Path(__file__).resolve().parents[1] / "sitemap.xml").read_text(encoding="utf-8")
pairs = re.findall(r"<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>", sm)
since = (date.today() - timedelta(days=1)).isoformat()
urls = [u for u, d in pairs if "--all" in sys.argv or d >= since]
print(f"{len(urls)} of {len(pairs)} URLs to submit")
for i in range(0, len(urls), 10000):
    body = json.dumps({"host": HOST, "key": KEY, "keyLocation": f"https://{HOST}/{KEY}.txt",
                       "urlList": urls[i:i + 10000]}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body,
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=60) as r:
        print("IndexNow:", r.status)
