/* 원본 그대로 서명 — 올린 계약서(쪽 그림) 위에 칸을 얹어 보여 준다.
   문화공장 앱과 artistcoach.kr/sign 이 이 파일을 똑같이 쓴다. (글 양식은 render.js)

   시트 D칸(본문) 모양:  @원본1\n{ "set":"묶음 id", "r":[첫 줄,끝 줄], "pages":[{"r":세로/가로}], "boxes":[칸…] }
   칸 하나: { p:쪽(0부터), x,y,w,h: 쪽 크기에 대한 비율(0~1), t:'sig'|'in'|'val', k, label, v, a:'c'(가운데) }
     sig = 서명 자리 / in = 서명자가 채우는 칸(k 가 값 이름) / val = 직원이 미리 채운 글(v)            */
(function (g) {
  var 표시 = '@원본1';
  var U = 2400; // 쪽 가로를 2400 으로 보고 칸 그림을 그린다 (인쇄해도 또렷하게)
  var 글꼴 = '"Batang","바탕","함초롬바탕","HCR Batang","AppleMyungjo","Noto Serif KR","Nanum Myeongjo",serif';

  function 인가(t) { return String(t || '').slice(0, 표시.length) === 표시; }
  function 읽기(t) {
    try {
      var o = JSON.parse(String(t).slice(표시.length));
      if (o && Array.isArray(o.pages) && Array.isArray(o.boxes)) return o;
    } catch (e) { /* 아래에서 null */ }
    return null;
  }
  function 쓰기(o) { return 표시 + '\n' + JSON.stringify(o); }

  // 날짜 칸(2026-12-28)은 계약서에 쓰는 모양으로 바꿔 보여 준다
  function 보기(v) {
    v = String(v == null ? '' : v).trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    return m ? m[1] + '년 ' + (+m[2]) + '월 ' + (+m[3]) + '일' : v;
  }
  function 칸글(o, b, 값) { return b.t === 'val' ? 보기(b.v) : b.t === 'in' ? 보기((값 || {})[b.k]) : ''; }

  // 서명자가 채울 칸 목록 (같은 k 는 한 번만)
  function 칸목록(o) {
    var seen = {}, out = [];
    o.boxes.forEach(function (b) {
      if (b.t !== 'in' || seen[b.k]) return;
      seen[b.k] = 1;
      out.push({ k: b.k, label: b.label || b.k, type: b.k === 'birth' || b.k === 'date' ? 'date' : b.k === 'tel' ? 'tel' : 'text', required: true });
    });
    return out;
  }

  // 칸 하나를 그림으로: 글은 칸 높이에 맞추고, 길면 줄을 바꾸고, 그래도 넘치면 글자를 줄인다
  function 칸그림(b, ratio, text) {
    var c = document.createElement('canvas');
    c.width = Math.max(8, Math.round(b.w * U));
    c.height = Math.max(8, Math.round(b.h * ratio * U));
    if (!text) return c;
    var x = c.getContext('2d'), pad = Math.round(U * 0.003);
    var size = Math.min(c.height * 0.72, U * 0.0195), lines, lh;
    for (var i = 0; i < 12; i++) {
      x.font = Math.round(size) + 'px ' + 글꼴; lh = size * 1.25; lines = [];
      var cur = '';
      for (var j = 0; j < text.length; j++) {
        var ch = text[j];
        if (ch === '\n') { lines.push(cur); cur = ''; continue; }
        if (cur && x.measureText(cur + ch).width > c.width - pad * 2) { lines.push(cur); cur = ch.trim() ? ch : ''; } else cur += ch;
      }
      lines.push(cur);
      if (lines.length * lh <= c.height + 1 || size < U * 0.008) break;
      size *= 0.9;
    }
    x.fillStyle = '#111'; x.textBaseline = 'middle';
    var top = Math.max(0, (c.height - lines.length * lh) / 2);
    lines.forEach(function (s, n) {
      var w = x.measureText(s).width;
      x.fillText(s, b.a === 'c' ? Math.max(pad, (c.width - w) / 2) : pad, top + lh * (n + 0.5));
    });
    return c;
  }

  var CSS = '.og-doc{max-width:210mm;margin:0 auto}'
    + '.og-pg{position:relative;background:#fff;margin:0 0 10px;box-shadow:0 1px 4px rgba(0,0,0,.25);overflow:hidden}'
    + '.og-im{display:block;width:100%;height:100%;position:absolute;inset:0;user-select:none;-webkit-user-drag:none}'
    + '.og-b{position:absolute;box-sizing:border-box}'
    + '.og-b canvas,.og-b img{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none!important;aspect-ratio:auto!important;border:0!important;border-radius:0!important;background:none!important;pointer-events:none}.og-b img{object-fit:contain}'
    + '.og-e{border:1.5px dashed #c0392b;background:rgba(255,235,59,.28);color:#c0392b;font:600 11px/1.1 sans-serif;display:flex;align-items:center;justify-content:center;overflow:hidden;text-align:center}'
    + '@media print{.og-pg{box-shadow:none;margin:0;page-break-after:always;break-after:page}.og-e{border:0;background:none;color:transparent}}';

  /* o: 읽기() 결과, 옵션 { 그림:[쪽 그림 주소…], 값:{k:글}, 서명:'data:image/png…', 빈칸표시:true }
     돌려주는 것 { el, 다시(값, 서명) } — 다시() 는 쪽 그림은 두고 칸만 새로 그린다 */
  function 그리기(o, 옵션) {
    옵션 = 옵션 || {};
    var el = document.createElement('div'); el.className = 'og-doc';
    var 층 = o.pages.map(function (pg, i) {
      var d = document.createElement('div'); d.className = 'og-pg';
      d.style.aspectRatio = '1 / ' + (pg.r || 1.414);
      var src = (옵션.그림 || [])[i];
      if (src) { var im = document.createElement('img'); im.className = 'og-im'; im.alt = (i + 1) + '쪽'; im.src = src; d.appendChild(im); }
      var l = document.createElement('div'); d.appendChild(l); el.appendChild(d);
      return l;
    });
    function 다시(값, 서명) {
      층.forEach(function (l) { l.textContent = ''; });
      o.boxes.forEach(function (b) {
        var l = 층[b.p]; if (!l) return;
        var d = document.createElement('div'); d.className = 'og-b';
        d.style.cssText = 'left:' + b.x * 100 + '%;top:' + b.y * 100 + '%;width:' + b.w * 100 + '%;height:' + b.h * 100 + '%';
        var ratio = (o.pages[b.p] || {}).r || 1.414, text = 칸글(o, b, 값);
        if (b.t === 'sig' && 서명) { var im = document.createElement('img'); im.alt = '서명'; im.src = 서명; d.appendChild(im); }
        else if (text) d.appendChild(칸그림(b, ratio, text));
        else if (b.t !== 'val' && 옵션.빈칸표시 !== false) { d.className += ' og-e'; d.textContent = b.t === 'sig' ? '서명' : (b.label || b.k); }
        l.appendChild(d);
      });
    }
    다시(옵션.값, 옵션.서명);
    return { el: el, 다시: 다시 };
  }

  /* 파일(PDF)에 찍을 도장 목록: [{p,x,y,w,h, png:'data:image/png…'}] — 글 칸은 그림으로, 서명은 서명 그림 그대로 */
  function 도장(o, 값, 서명) {
    var out = [];
    o.boxes.forEach(function (b) {
      var ratio = (o.pages[b.p] || {}).r || 1.414, text = 칸글(o, b, 값);
      if (b.t === 'sig') { if (서명) out.push({ p: b.p, x: b.x, y: b.y, w: b.w, h: b.h, png: 서명, 맞춤: true }); }
      else if (text) out.push({ p: b.p, x: b.x, y: b.y, w: b.w, h: b.h, png: 칸그림(b, ratio, text).toDataURL('image/png') });
    });
    return out;
  }

  /* 도장·서명 그림 파일을 서명 그림으로 바꾼다: 흰 바탕은 투명하게, 장부 한 칸(45,000자)에 들어가게 줄인다.
     돌려주는 것: Promise<'data:image/png;base64,…'>  (너무 크거나 못 읽으면 거절) */
  function 그림서명(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\/(png|jpeg|gif|webp|bmp)$/.test(file.type)) { no(new Error('type')); return; }
      var im = new Image(), u = URL.createObjectURL(file);
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error('read')); };
      im.onload = function () {
        URL.revokeObjectURL(u);
        var sizes = [420, 340, 280, 220, 170, 130];
        for (var n = 0; n < sizes.length; n++) {
          var W = sizes[n], H = Math.round(W * 154 / 420), c = document.createElement('canvas');
          c.width = W; c.height = H;
          var x = c.getContext('2d'), k = Math.min(W / im.naturalWidth, H / im.naturalHeight);
          var w = im.naturalWidth * k, h = im.naturalHeight * k;
          x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
          var d = x.getImageData(0, 0, W, H), a = d.data;
          // 종이 밝기를 그림 가장자리에서 잰다 (누런 종이·그늘진 사진도 바탕이 지워지게)
          var x0 = Math.max(0, Math.floor((W - w) / 2)), x1 = Math.min(W - 1, Math.ceil((W + w) / 2) - 1);
          var y0 = Math.max(0, Math.floor((H - h) / 2)), y1 = Math.min(H - 1, Math.ceil((H + h) / 2) - 1), edge = [];
          var 재기 = function (px, py) { var q = (py * W + px) * 4; if (a[q + 3] > 200) edge.push(Math.min(a[q], a[q + 1], a[q + 2])); };
          for (var ex = x0; ex <= x1; ex++) { 재기(ex, y0); 재기(ex, y1); }
          for (var ey = y0; ey <= y1; ey++) { 재기(x0, ey); 재기(x1, ey); }
          edge.sort(function (p1, p2) { return p1 - p2; });
          var paper = edge.length ? edge[Math.floor(edge.length * 0.25)] : 255;
          var hi = paper > 140 ? Math.min(225, paper - 20) : 225;
          for (var i = 0; i < a.length; i += 4) {
            var lo = Math.min(a[i], a[i + 1], a[i + 2]);
            if (lo > hi) a[i + 3] = 0;                                          // 종이 바탕 → 투명
            else if (lo > hi - 40) a[i + 3] = Math.round(a[i + 3] * (hi - lo) / 40); // 가장자리는 부드럽게
          }
          x.putImageData(d, 0, 0);
          var url = c.toDataURL('image/png');
          if (url.length <= 45000) { ok(url); return; }
        }
        no(new Error('big'));
      };
      im.src = u;
    });
  }

  g.원본그림서명 = 그림서명;
  g.원본표시 = 표시; g.원본CSS = CSS; g.원본인가 = 인가; g.원본읽기 = 읽기; g.원본쓰기 = 쓰기;
  g.원본칸목록 = 칸목록; g.원본그리기 = 그리기; g.원본도장 = 도장;
})(typeof window !== 'undefined' ? window : this);
