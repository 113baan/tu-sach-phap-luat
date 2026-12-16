/* Service worker (YC-17): đọc được khi mất sóng với các trang đã mở.
   - Trang (HTML): lấy mạng trước để luôn mới; mất mạng thì lấy bản đã lưu.
   - CSS, JS, biểu tượng, chỉ mục tìm kiếm: lấy bản đã lưu trước cho nhanh.
   dung_trang.py thay 25523b7537 và ["", "can-bo/", "van-ban/", "gioi-thieu/", "tim-kiem/", "ngoai-tuyen/", "manifest.webmanifest", "trang.css?v=e1eaaa5d42", "trang.js?v=e1eaaa5d42", "tim-kiem.js?v=e1eaaa5d42", "icon.svg", "icon-192.png", "van-ban-moi/", "bia.webp", "canbo.webp", "chan.webp", "co.webp", "hoso.webp", "huy.webp", "nha.webp", "sach.webp", "trong.webp", "pagefind/pagefind.js", "pagefind/pagefind-entry.json", "pagefind/pagefind-worker.js", "pagefind/pagefind.vi_64cec7569a.pf_meta", "pagefind/wasm.unknown.pagefind"] mỗi lần dựng trang. */
"use strict";
var PHIEN_BAN = "25523b7537";
var KHUNG = "tu-sach-khung-" + PHIEN_BAN;   // bộ khung, thay mới mỗi phiên bản
var TRANG = "tu-sach-trang";                // các trang đã mở, giữ qua các phiên bản
var CAI_SAN = ["", "can-bo/", "van-ban/", "gioi-thieu/", "tim-kiem/", "ngoai-tuyen/", "manifest.webmanifest", "trang.css?v=e1eaaa5d42", "trang.js?v=e1eaaa5d42", "tim-kiem.js?v=e1eaaa5d42", "icon.svg", "icon-192.png", "van-ban-moi/", "bia.webp", "canbo.webp", "chan.webp", "co.webp", "hoso.webp", "huy.webp", "nha.webp", "sach.webp", "trong.webp", "pagefind/pagefind.js", "pagefind/pagefind-entry.json", "pagefind/pagefind-worker.js", "pagefind/pagefind.vi_64cec7569a.pf_meta", "pagefind/wasm.unknown.pagefind"];
var GOC = new URL("./", self.location.href).href;

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(KHUNG).then(function (c) {
    return c.addAll(CAI_SAN.map(function (u) { return new Request(GOC + u, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ds) {
    return Promise.all(ds.filter(function (k) { return k.indexOf("tu-sach-khung-") === 0 && k !== KHUNG; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function luu(req, res) {
  if (res && res.ok && res.type === "basic") {
    var ban = res.clone();
    caches.open(TRANG).then(function (c) { c.put(req, ban); });
  }
  return res;
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin || u.href.indexOf(GOC) !== 0) return;
  var laTrang = req.mode === "navigate" || /\/$|\.html$|pagefind-entry\.json$|pagefind\.js$|\.webmanifest$/.test(u.pathname);
  if (laTrang) {
    e.respondWith(fetch(req).then(function (res) { return luu(req, res); }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (m) {
        return m || caches.match(GOC + "ngoai-tuyen/");
      });
    }));
  } else {
    e.respondWith(caches.match(req).then(function (m) {
      return m || fetch(req).then(function (res) { return luu(req, res); });
    }));
  }
});
