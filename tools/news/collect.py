"""Collect HAGL story candidates. No Render credentials or publication calls."""
import hashlib
import json
import os
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup

VN = timezone(timedelta(hours=7))
START = datetime(2026, 12, 29, 20, 59, tzinfo=VN)
ROOT = Path(__file__).resolve().parent
SITES = {
    "HAGL FC": "https://haglfc.vn/vi/vn/news",
    "Báo Gia Lai • CLB": "https://baogialai.com.vn/tu-khoa/hoang-anh-gia-lai-tag1910.html",
    "Báo Gia Lai • HAGL": "https://baogialai.com.vn/tu-khoa/hagl-tag553.html",
    "VPF": "https://vpf.vn/wp-json/wp/v2/posts?search=Ho%C3%A0ng%20Anh%20Gia%20Lai&per_page=50&_fields=title,link,date,excerpt",
}
HOSTS = {urlsplit(url).hostname for url in SITES.values()}
IMAGES = HOSTS | {"cdn.haglfc.vn", "hagl-cdn.khc.app", "cdn.baogialai.com.vn", "image.baogialai.com.vn"}
TOPIC = re.compile(r"\bhagl\b|hoàng anh gia lai|hàm rồng|sân pleiku|đội bóng phố núi", re.I)
SKIP = re.compile(r"agrico|cổ phiếu|chứng khoán|bất động sản|trái phiếu|thông báo mất điện|lịch ngừng|danh sách đăng ký thi đấu|báo cáo trận đấu", re.I)


def checked(url, allowed):
    u = urlsplit(url)
    if u.scheme != "https" or u.hostname not in allowed or u.username or u.port:
        raise ValueError("Unexpected URL")
    return "https://" + u.hostname + u.path


def get(url, stream=False):
    checked(url, IMAGES if stream else HOSTS)
    r = requests.get(url, timeout=(6, 14), stream=stream, allow_redirects=False)
    if r.status_code != 200:
        r.close()
        raise ValueError(f"HTTP {r.status_code}")
    return r


def clean(text):
    return unicodedata.normalize("NFC", " ".join(text.split()))


def fingerprint(text):
    return hashlib.sha256(text.encode()).hexdigest()


def title_key(title):
    return fingerprint(re.sub(r"\W", "", clean(title).casefold()))


def links(site, url):
    response = get(url)
    if site == "VPF":
        for post in response.json():
            title = post["title"]["rendered"]
            if TOPIC.search(title) and not SKIP.search(title):
                yield post["link"], title, post["date"]
        return
    page = BeautifulSoup(response.content, "html.parser", from_encoding="utf-8")
    if site == "HAGL FC":
        for a in page.select('a[href*="/news/"]'):
            if a.img and a.p:
                day = datetime.strptime(a.p.get_text(strip=True), "%m/%d/%Y")
                yield urljoin(url, a["href"]), a.img.get("alt", ""), day.date().isoformat()
    else:
        for row in page.select(".timeline article"):
            if not row.a or not row.time:
                continue
            title = row.a.get("title", "")
            if TOPIC.search(row.get_text(" ", strip=True)) and not SKIP.search(title):
                yield urljoin(url, row.a["href"]), title, row.time["datetime"][:10]


def draft(site, url, title, day):
    page = BeautifulSoup(get(url).content, "html.parser", from_encoding="utf-8")
    image = checked(page.select_one('meta[property="og:image"]')["content"], IMAGES)
    date = page.select_one('meta[property="article:published_time"]')
    published = datetime.fromisoformat(date["content"].replace("Z", "+00:00")).astimezone(VN) if date else datetime.fromisoformat(day).replace(tzinfo=VN)
    if published < START:
        return None
    intro = page.select_one('.article__sapo, .td-post-content p, meta[name="description"]')
    text = clean(intro.get("content") or intro.get_text(" ", strip=True)) if intro else ""
    if not TOPIC.search(title + " " + text) or SKIP.search(title):
        return None
    with get(image, stream=True) as r:
        if not r.headers.get("Content-Type", "").startswith("image/") or not next(r.iter_content(16)):
            raise ValueError("No image")
    return dict(status="DRAFT", title=clean(title), thumbnail=image,
                sourcePublishedAt=published.isoformat(), sourcePreview=" ".join(text.split()[:20]),
                sources=[dict(sourceName=site.split(" •")[0], sourceUrl=url)])


def main():
    output = Path("out")
    output.mkdir(exist_ok=True)
    last = Path("previous/queue.json")
    queue = json.loads(last.read_text(encoding="utf8")) if last.exists() else []
    seen = set((ROOT / "baseline.txt").read_text().splitlines())
    for item in queue:
        seen.update([fingerprint(item["sources"][0]["sourceUrl"]), title_key(item["title"])])
    count = len(queue)
    reports = []
    ok = 0
    retry = []
    for site, url in SITES.items():
        try:
            batch = list(links(site, url))
            if not batch:
                raise ValueError("No matching links")
            ok += 1
        except Exception as exc:
            reports.append(f"{site}: unavailable ({type(exc).__name__})")
            print("::warning::" + reports[-1])
            continue
        added = 0
        for link, title, day in batch:
            if day[:10] < START.date().isoformat():
                continue
            try:
                link = checked(link, HOSTS)
                keys = {fingerprint(link), title_key(title)}
                if keys & seen:
                    continue
                item = draft(site, link, title, day)
                if item:
                    queue.append(item)
                    seen.update(keys)
                    added += 1
            except Exception as exc:
                retry.append([site, link, type(exc).__name__])
        reports.append(f"{site}: {len(batch)} links, {added} new")
    if not ok:
        raise RuntimeError("All sources unavailable. Keep the last successful queue.")
    # Use the last successful delivery as the checkpoint. Retrying a batch is safe.
    (output / "new.json").write_text(json.dumps(queue[count:], ensure_ascii=False), encoding="utf8")
    queue.sort(key=lambda item: item["sourcePublishedAt"], reverse=True)
    for name, content in [("queue", queue), ("retry", retry)]:
        (output / (name + ".json")).write_text(json.dumps(content, ensure_ascii=False, indent=2), encoding="utf8")
    report = "\n".join(["# HAGL • Drafts only", datetime.now(VN).isoformat(), *reports,
                        f"New: {len(queue)-count} | Pending: {len(queue)} | Unresolved: {len(retry)}"])
    print(report)
    (output / "report.txt").write_text(report, encoding="utf8")
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        Path(os.environ["GITHUB_STEP_SUMMARY"]).write_text(report.replace("\n", "\n\n"), encoding="utf8")


if __name__ == "__main__":
    main()
