#!/usr/bin/env python3
"""Live preview: local HTML/CSS/JS + real database content and images."""
from __future__ import annotations

import json
import mimetypes
import os
import socket
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PORT = int(os.environ.get("PREVIEW_PORT", "8765"))
CTX = ssl.create_default_context()

SINGLES = {
    "/api/content/clubs.php": "clubs_content",
    "/api/content/about.php": "about_content",
    "/api/content/curriculum.php": "curriculum_content",
    "/api/content/facilities-settings.php": "facilities_settings",
    "/api/content/teachers-settings.php": "teachers_settings",
    "/api/content/testimonials-settings.php": "testimonials_settings",
    "/api/content/gallery-settings.php": "gallery_settings",
    "/api/content/activities-settings.php": "activities_settings",
    "/api/content/news-settings.php": "news_settings",
    "/api/content/announcements-settings.php": "announcements_settings",
    "/api/content/admission.php": "admission_content",
    "/api/content/school-background.php": "school_background_content",
    "/api/content/sponsorship.php": "sponsorship_content",
    "/api/content/giveback.php": "giveback_content",
    "/api/content/parents.php": "parents_portal_content",
    "/api/content/people-behind-school.php": "people_behind_school_content",
    "/api/content/resources.php": "parents_content",
    "/api/content/branding.php": "branding",
    "/api/content/contact.php": "contact_content",
    "/api/content/hero-content.php": "hero_content",
    "/api/content/festive-animations.php": "festive_animations_settings",
    "/api/content/website-colors.php": "website_colors",
    "/api/content/footer.php": "footer_content",
    "/api/content/map-settings.php": "map_settings",
}

LISTS = {
    "/api/content/teachers.php": "teachers",
    "/api/content/testimonials.php": "testimonials",
    "/api/content/facilities.php": "facilities",
    "/api/content/activities.php": "activities",
    "/api/content/news.php": "news",
    "/api/content/announcements.php": "announcements",
    "/api/content/social-media.php": "social_media",
    "/api/content/footer-links.php": "footer_quick_links",
    "/api/content/footer-hours.php": "footer_hours",
}

LIST_ATTACH = {
    "teachers_settings": ("teachers", "teachers"),
    "testimonials_settings": ("testimonials", "testimonials"),
    "facilities_settings": ("facilities", "facilities"),
    "activities_settings": ("activities", "activities"),
    "news_settings": ("news", "news"),
    "announcements_settings": ("announcements", "announcements"),
}


def load_env():
    env = {}
    path = ROOT / ".env"
    if not path.exists():
        return env
    for raw in path.read_text(encoding="utf-8", errors="replace").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        value = value.strip().strip('"').strip("'")
        env[key.strip()] = value
        os.environ.setdefault(key.strip(), value)
    return env


ENV = load_env()
SUPABASE_URL = (ENV.get("SUPABASE_URL") or "").rstrip("/")
SUPABASE_KEY = (
    ENV.get("SUPABASE_SERVICE_ROLE_KEY")
    or ENV.get("SUPABASE_SECRET_KEY")
    or ENV.get("SUPABASE_PUBLISHABLE_KEY")
    or ""
)


def decode_json_fields(row):
    if not isinstance(row, dict):
        return row
    for key, value in list(row.items()):
        if isinstance(value, str):
            text = value.strip()
            if text[:1] in "[{":
                try:
                    row[key] = json.loads(text)
                except json.JSONDecodeError:
                    pass
    return row


def supabase(table, limit=None, order="created_at.desc"):
    if not SUPABASE_URL or not SUPABASE_KEY:
        return []
    query = [("select", "*")]
    if order:
        query.append(("order", order))
    if limit:
        query.append(("limit", str(limit)))
    query.append(("is_active", "eq.true"))
    url = SUPABASE_URL + "/rest/v1/" + table + "?" + urllib.parse.urlencode(query)
    req = urllib.request.Request(
        url,
        headers={
            "apikey": SUPABASE_KEY,
            "Authorization": "Bearer " + SUPABASE_KEY,
            "Accept": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, context=CTX, timeout=20) as resp:
            rows = json.loads(resp.read().decode("utf-8"))
    except Exception:
        query[-1] = ("is_active", "eq.1")
        url = SUPABASE_URL + "/rest/v1/" + table + "?" + urllib.parse.urlencode(query)
        req = urllib.request.Request(
            url,
            headers={
                "apikey": SUPABASE_KEY,
                "Authorization": "Bearer " + SUPABASE_KEY,
                "Accept": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, context=CTX, timeout=20) as resp:
                rows = json.loads(resp.read().decode("utf-8"))
        except Exception as exc:
            print("preview api miss", table, exc)
            return []
    if not isinstance(rows, list):
        return []
    return [decode_json_fields(row) if isinstance(row, dict) else row for row in rows]


def one(table):
    rows = supabase(table, limit=1)
    return rows[0] if rows else {}


def many(table, limit=80):
    return supabase(table, limit=limit)


def header_payload():
    branding = one("branding")
    contact = one("contact_content")
    items = supabase("navigation_items", limit=80, order="order_index.asc")
    parents = []
    children = {}
    for item in items:
        if item.get("parent_id") in (None, "", 0, "0"):
            parents.append(item)
        else:
            key = str(item.get("parent_id"))
            children.setdefault(key, []).append(item)
    return {
        "success": True,
        "data": {
            "branding": branding or None,
            "contactInfo": contact or None,
            "navigation": parents,
            "navigationChildren": children,
        },
    }


def footer_payload():
    branding = one("branding")
    contact = one("contact_content")
    footer = one("footer_content")
    social = many("social_media")
    links = many("footer_quick_links")
    hours = many("footer_hours")
    return {
        "success": True,
        "data": {
            "branding": branding or None,
            "contactInfo": contact or None,
            "footerContent": footer or None,
            "socialMedia": social,
            "socialLinks": [],
            "quickLinks": links,
            "hours": hours,
        },
    }


def homepage_payload():
    data = {
        "branding": one("branding") or None,
        "heroContent": one("hero_content") or None,
        "aboutContent": one("about_content") or None,
        "contactInfo": one("contact_content") or None,
        "teachers": many("teachers", 6),
        "testimonials": many("testimonials", 6),
        "activities": many("activities", 6),
        "facilities": many("facilities", 6),
        "schoolLifeItems": supabase("school_life_items", limit=20, order="order_index.asc"),
        "academicsContent": one("academics_content") or None,
        "sportsItems": supabase("sports_items", limit=20, order="order_index.asc"),
        "sportsContent": one("sports_content") or None,
        "customSectionContent": one("custom_section_content") or None,
        "threeColumnSections": supabase("three_column_sections", limit=20, order="order_index.asc"),
        "galleryImages": [],
        "whyChooseContent": one("why_choose_content") or None,
        "whyChoosePoints": supabase("why_choose_points", limit=20, order="order_index.asc"),
        "visionMissionContent": one("vision_mission_content") or None,
        "coreValues": supabase("core_values_items", limit=20, order="order_index.asc"),
        "joinSectionContent": one("join_section_content") or None,
    }
    return {"success": True, "data": data}


def attach_lists(table, row):
    if table in LIST_ATTACH:
        key, list_table = LIST_ATTACH[table]
        if not isinstance(row.get(key), list):
            row[key] = many(list_table)
    return row


def gallery_images_payload():
    sections = supabase("media_sections", limit=50, order="id.asc")
    gallery_ids = [
        section.get("id")
        for section in sections
        if str(section.get("name") or "").strip().lower() == "gallery"
    ]
    rows = supabase("media", limit=200, order="id.desc")
    images = []
    for row in rows:
        if gallery_ids and row.get("section_id") not in gallery_ids:
            continue
        path = row.get("file_path") or row.get("file_url") or row.get("filename") or ""
        if not path:
            continue
        images.append({
            "id": row.get("id"),
            "file_path": path,
            "file_url": path,
            "filename": row.get("filename") or "",
            "original_name": row.get("original_name") or row.get("filename") or "Gallery Image",
            "category": row.get("category") or "",
        })
    return {"success": True, "images": images}


def api_response(path):
    if path in ("/api/content/gallery-images.php", "/api/content/gallery-images"):
        return gallery_images_payload()
    if path in ("/api/public/header-data.php", "/api/public/header-data"):
        return header_payload()
    if path in ("/api/public/footer-data.php", "/api/public/footer-data"):
        return footer_payload()
    if path in ("/api/public/homepage-data.php", "/api/public/homepage-data"):
        return homepage_payload()
    if path in ("/api/public/site-guard.php", "/api/public/site-guard"):
        row = one("site_settings") or {}
        flag = row.get("block_inspection")
        enabled = 1 if flag in (1, "1", True, "true") else 0
        return {"success": True, "block_inspection": enabled}
    if path in SINGLES:
        table = SINGLES[path]
        row = attach_lists(table, one(table) or {})
        if table == "festive_animations_settings":
            row = dict(row)
            row["success"] = True
            row["festive"] = dict(row)
        if table == "website_colors":
            return {"success": True, "colors": many("website_colors")}
        return row
    if path in LISTS:
        rows = many(LISTS[path])
        key = LISTS[path]
        return {"success": True, "data": rows, key: rows}
    if path.endswith(".php"):
        return {"success": True, "data": {}}
    return None


MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
}


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        sys.stdout.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))

    def do_POST(self):
        self.send_json({"error": "Saving needs the live admin on Vercel. This preview is for viewing content."}, 405)

    def do_PUT(self):
        self.do_POST()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path == "/":
            path = "/index.html"
        if path.startswith("/api/"):
            payload = api_response(path)
            if payload is None:
                self.send_json({"error": "Unknown preview endpoint"}, 404)
                return
            self.send_json(payload)
            return
        file_path = (ROOT / path.lstrip("/")).resolve()
        if not str(file_path).startswith(str(ROOT)) or not file_path.is_file():
            self.send_error(404)
            return
        data = file_path.read_bytes()
        ctype = MIME.get(file_path.suffix.lower()) or mimetypes.guess_type(str(file_path))[0] or "application/octet-stream"
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def send_json(self, payload, status=200):
        body = json.dumps(payload, default=str).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def port_free(port):
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.bind(("127.0.0.1", port))
        return True
    except OSError:
        return False
    finally:
        sock.close()


def main():
    os.chdir(ROOT)
    if not SUPABASE_URL or not SUPABASE_KEY:
        print("Missing SUPABASE_URL or service role key in .env")
        sys.exit(1)
    port = PORT
    if not port_free(port):
        print("Port %s is busy. Stop the old preview, then run this again." % port)
        print("Or set PREVIEW_PORT to another number.")
        sys.exit(1)
    server = ThreadingHTTPServer(("127.0.0.1", port), PreviewHandler)
    print("Live preview: http://127.0.0.1:%s" % port, flush=True)
    print("Clubs:        http://127.0.0.1:%s/clubs.html" % port, flush=True)
    print("This loads real images and content from your database.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nPreview stopped.")


if __name__ == "__main__":
    main()
