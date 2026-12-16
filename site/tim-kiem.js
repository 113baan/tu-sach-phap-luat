/* Trang tìm kiếm (YC-13). Dùng Pagefind: gõ không dấu vẫn ra kết quả có dấu ("tam tru" ra "tạm trú"). */
(function () {
  "use strict";
  var meta = document.querySelector('meta[name="goc"]');
  var GOC = new URL(meta ? meta.content : "../", location.href);
  var o = document.getElementById("o-tim");
  var nut = document.getElementById("nut-tim");
  var vung = document.getElementById("ket-qua");
  var bao = document.getElementById("bao-tim");
  var pagefind = null, dangTai = null, lanTim = 0;

  function napPagefind() {
    if (dangTai) return dangTai;
    dangTai = import(new URL("pagefind/pagefind.js", GOC).href).then(function (pf) {
      // diacriticSimilarity: 0 — gõ có dấu hay không dấu đều xếp kết quả như nhau ("tạm trú" ra Luật Cư trú trước).
      // Đổi ở đây thì đổi cả TUY_CHON trong kiem-thu/tim_bang_pagefind.mjs.
      return pf.options({ baseUrl: GOC.pathname, excerptLength: 24, ranking: { diacriticSimilarity: 0 } })
        .then(function () { pagefind = pf; return pf; });
    });
    return dangTai;
  }
  function viet(chu) { var d = document.createElement("div"); d.textContent = chu; return d.innerHTML; }
  function boDau(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
  }
  // Xếp các Điều trong một trang: Điều có cả cụm từ (vd "tạm trú") đứng trước, rồi tới Điều nhắc nhiều lần.
  function xepMucCon(d, q) {
    var cum = boDau(q);
    return (d.sub_results || []).filter(function (s) { return s.url !== d.url; }).map(function (s) {
      var diem = 0;
      (s.weighted_locations || []).forEach(function (w) { diem += w.balanced_score || 1; });
      var chu = boDau((s.title || "") + " " + (s.excerpt || "").replace(/<[^>]+>/g, ""));
      if (cum.indexOf(" ") > 0 && chu.indexOf(cum) >= 0) diem += 1e6;
      if (boDau(s.title || "").indexOf(cum) >= 0) diem += 1e7;
      return { s: s, diem: diem };
    }).sort(function (a, b) { return b.diem - a.diem; }).map(function (x) { return x.s; });
  }
  function tenMuc(t) { return (t || "").replace(/\[\d+\]/g, "").trim(); }
  function layQ() {
    var m = /(?:^|[#&])q=([^&]*)/.exec(location.hash);
    return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : "";
  }

  function tim(q) {
    q = q.trim();
    var lan = ++lanTim;
    history.replaceState(null, "", q ? "#q=" + encodeURIComponent(q) : location.pathname);
    if (!q) { vung.innerHTML = ""; bao.textContent = "Gõ từ cần tìm, có dấu hay không dấu đều được."; return; }
    bao.textContent = "Đang tìm...";
    napPagefind().then(function (pf) { return pf.search(q); }).then(function (kq) {
      if (lan !== lanTim) return;
      if (!kq.results.length) { vung.innerHTML = ""; bao.textContent = "Không thấy kết quả cho “" + q + "”. Thử từ khác ngắn hơn."; return; }
      bao.textContent = "Có " + kq.results.length + " trang phù hợp với “" + q + "”.";
      return Promise.all(kq.results.slice(0, 15).map(function (r) { return r.data(); })).then(function (ds) {
        if (lan !== lanTim) return;
        vung.innerHTML = ds.map(function (d) {
          var con = xepMucCon(d, q).slice(0, 4);
          return '<li><a class="tieu-de" href="' + viet(d.url) + '">' + viet(d.meta.title || d.url) + "</a>" +
            (con.length ? "<ul>" + con.map(function (s) {
              return '<li><a href="' + viet(s.url) + '">' + viet(tenMuc(s.title)) + "</a><br><small>" + s.excerpt + "</small></li>";
            }).join("") + "</ul>" : "<p><small>" + d.excerpt + "</small></p>") + "</li>";
        }).join("");
      });
    }).catch(function () {
      if (lan !== lanTim) return;
      bao.textContent = "Chưa tìm được. Tìm kiếm cần có mạng ở lần dùng đầu tiên. Hãy kiểm tra kết nối mạng rồi thử lại.";
    });
  }

  var hen = null;
  o.addEventListener("input", function () { clearTimeout(hen); hen = setTimeout(function () { tim(o.value); }, 350); });
  o.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); clearTimeout(hen); tim(o.value); } });
  nut.addEventListener("click", function () { clearTimeout(hen); tim(o.value); });
  var q0 = layQ();
  if (q0) { o.value = q0; tim(q0); } else { bao.textContent = "Gõ từ cần tìm, có dấu hay không dấu đều được."; }
  o.focus();
})();
