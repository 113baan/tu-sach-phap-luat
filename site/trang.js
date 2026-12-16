/* Tủ sách pháp luật điện tử: mã dùng chung mọi trang. Không cookie, không gửi dữ liệu đi đâu (YC-26). */
(function () {
  "use strict";
  var meta = document.querySelector('meta[name="goc"]');
  var GOC = new URL(meta ? meta.content : "./", location.href).href;

  // Ô tìm kiếm đầu trang (YC-13): chuyển sang trang tìm kiếm. Từ khóa để sau dấu # nên không gửi lên máy chủ.
  function moTim(q) {
    location.href = GOC + "tim-kiem/#q=" + encodeURIComponent(q.trim());
  }
  var o = document.getElementById("o-tim");
  var nut = document.getElementById("nut-tim");
  if (o && !document.getElementById("trang-tim-kiem")) {
    o.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && o.value.trim()) { e.preventDefault(); moTim(o.value); }
    });
    if (nut) nut.addEventListener("click", function () { if (o.value.trim()) moTim(o.value); else o.focus(); });
  }

  // Văn bản dài chia nhiều trang: link #dieu-N mở đúng trang có Điều đó (YC-14).
  var bd = document.getElementById("ban-do-trang");
  var banDo = bd ? JSON.parse(bd.textContent) : null;
  function khoaDieu(s) {
    var m = /^dieu-(\d+)([a-z]*)/.exec(s);
    return m ? [parseInt(m[1], 10), m[2] || ""] : null;
  }
  function soSanh(a, b) { return a[0] !== b[0] ? a[0] - b[0] : (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0); }
  function trangChua(id) {
    if (!banDo) return null;
    if (banDo.ids && banDo.ids[id] !== undefined) return banDo.trang[banDo.ids[id]].url;
    var k = khoaDieu(id);
    if (!k) return null;
    for (var i = 0; i < banDo.trang.length; i++) {
      var t = banDo.trang[i];
      if (t.tu && soSanh(k, t.tu) >= 0 && soSanh(k, t.den) <= 0) return t.url;
    }
    return null;
  }
  function theoNeo() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id || document.getElementById(id)) return;
    var url = trangChua(id);
    if (url) {
      var dich = new URL(url, location.href);
      if (dich.pathname !== location.pathname) location.replace(dich.href + "#" + id);
    }
  }
  theoNeo();
  window.addEventListener("hashchange", theoNeo);

  // Nút "Sao chép link Điều này" cạnh mỗi Điều (YC-15).
  function chep(chu, nutBam) {
    function xong() {
      var cu = nutBam.dataset.nhan || nutBam.textContent;
      nutBam.dataset.nhan = cu;
      nutBam.textContent = "Đã chép link";
      nutBam.classList.add("da-chep");
      clearTimeout(nutBam._hen);
      nutBam._hen = setTimeout(function () {
        nutBam.textContent = cu;
        nutBam.classList.remove("da-chep");
      }, 2000);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(chu).then(xong, function () { chepCu(chu); xong(); });
    } else { chepCu(chu); xong(); }
  }
  function chepCu(chu) {
    var t = document.createElement("textarea");
    t.value = chu; t.setAttribute("readonly", ""); t.style.position = "absolute"; t.style.left = "-9999px";
    document.body.appendChild(t); t.select();
    try { document.execCommand("copy"); } catch (e) { window.prompt("Chép link này:", chu); }
    document.body.removeChild(t);
  }
  // Link luôn trỏ về đầu văn bản (…/van-ban/68-2020-qh14/#dieu-8), kể cả khi văn bản dài chia nhiều trang.
  var dauVB = document.querySelector('meta[name="dau-van-ban"]');
  var duongChinh = new URL(dauVB ? dauVB.content : "./", location.href).href.split("#")[0];
  var dieu = document.querySelectorAll("h4.dieu[id]");
  for (var i = 0; i < dieu.length; i++) {
    (function (h) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "nut-chep"; b.textContent = "Sao chép link Điều này";
      b.setAttribute("aria-label", "Sao chép link " + h.textContent.split(".")[0]);
      b.addEventListener("click", function () { chep(duongChinh + "#" + h.id, b); });
      h.insertAdjacentElement("afterend", b);
    })(dieu[i]);
  }

  // Nút quay lại đầu trang khi cuộn sâu (tiện khi đọc văn bản dài trên điện thoại).
  var len = document.createElement("button");
  len.type = "button"; len.className = "len-dau"; len.textContent = "↑ Đầu trang";
  len.setAttribute("aria-label", "Quay về đầu trang");
  len.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.body.appendChild(len);
  function hienLenDau() {
    if (window.scrollY > 500) len.classList.add("hien");
    else len.classList.remove("hien");
  }
  window.addEventListener("scroll", hienLenDau, { passive: true });
  hienLenDau();

  // Đọc được khi mất sóng với các trang đã mở (YC-17).
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", function () { navigator.serviceWorker.register(GOC + "sw.js").catch(function () {}); });
  }
})();
