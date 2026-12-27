// /sign/ 화면 동작. 받은 제목·본문·칸 이름은 전부 textContent 로만 넣는다(HTML 로 해석하지 않는다).
(function () {
  'use strict';
  var app = document.getElementById('app');
  var API = app.getAttribute('data-api');
  var id = new URLSearchParams(location.search).get('id') || '';
  var key = location.hash.slice(1);
  var dirty = false;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (a) {
      if (a === 'text') n.textContent = attrs[a];
      else if (a === 'class') n.className = attrs[a];
      else n.setAttribute(a, attrs[a]);
    });
    (kids || []).forEach(function (k) { if (k) n.appendChild(k); });
    return n;
  }
  function show() {
    app.textContent = '';
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) app.appendChild(arguments[i]);
    window.scrollTo(0, 0);
  }
  function card() { return el('div', { class: 'card' }, Array.prototype.slice.call(arguments)); }
  function message(title, text, retry) {
    var b = null;
    if (retry) { b = el('button', { type: 'button', text: '다시 불러오기' }); b.onclick = load; }
    show(card(el('h1', { text: title }), el('p', { text: text }), b));
  }
  function when(s) {
    var t = String(s || '');
    if (!t) return '';
    var d = new Date(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(t) ? t.replace(' ', 'T') + '+09:00' : t);
    return isNaN(d.getTime()) ? t : d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function call(url, options) {
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 40000);
    var o = { credentials: 'omit', redirect: 'follow', cache: 'no-store', signal: stop.signal };
    Object.keys(options || {}).forEach(function (k) { o[k] = options[k]; });
    return fetch(url, o).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).finally(function () { clearTimeout(timer); });
  }
  function getDoc() {
    return call(API + '?a=doc&id=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(key));
  }

  function done(title, time) {
    show(card(el('h1', { text: '이미 서명이 끝난 문서예요' }),
      el('p', { text: title || '' }),
      el('p', { class: 'note', text: time ? '서명 시각: ' + when(time) : '' }),
      el('p', { class: 'note', text: '내용이 다시 필요하면 문서를 보낸 분께 요청해 주세요.' })));
  }

  function load() {
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(id) || !/^[A-Za-z0-9_-]{24,80}$/.test(key)) {
      message('링크가 올바르지 않아요', '받은 링크를 처음부터 끝까지 그대로 열어 주세요.');
      return;
    }
    show(card(el('p', { text: '문서를 불러오는 중이에요…' })));
    getDoc().then(function (d) {
      if (d && d['상태'] === '대기') form(d);
      else if (d && d['상태'] === '서명완료') done(d['제목'], d['서명시각']);
      else message('문서를 열 수 없어요', (d && d['오류']) || '링크를 다시 확인해 주세요.', true);
    }).catch(function () {
      message('연결이 되지 않았어요', '인터넷 연결을 확인하고 다시 불러와 주세요.', true);
    });
  }

  // ───── 서명 칸: 안쪽 크기를 고정해 두면 화면 크기가 바뀌어도 그린 것이 남는다 ─────
  function pad() {
    var c = el('canvas', { width: '900', height: '300', 'aria-label': '서명하는 칸' });
    var g = c.getContext('2d');
    var drawing = null, ink = 0;
    function clear() {
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = '#111'; g.fillStyle = '#111'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
      ink = 0;
    }
    function at(e) {
      var r = c.getBoundingClientRect();
      return { x: (e.clientX - r.left - c.clientLeft) * c.width / c.clientWidth, y: (e.clientY - r.top - c.clientTop) * c.height / c.clientHeight };
    }
    c.addEventListener('pointerdown', function (e) {
      if (drawing) return;
      e.preventDefault();
      try { c.setPointerCapture(e.pointerId); } catch (x) { /* 없으면 그냥 그린다 */ }
      drawing = { pid: e.pointerId, p: at(e) };
      g.beginPath(); g.arc(drawing.p.x, drawing.p.y, 3, 0, Math.PI * 2); g.fill();
      dirty = true;
    });
    c.addEventListener('pointermove', function (e) {
      if (!drawing || e.pointerId !== drawing.pid) return;
      e.preventDefault();
      var p = at(e);
      g.beginPath(); g.moveTo(drawing.p.x, drawing.p.y); g.lineTo(p.x, p.y); g.stroke();
      ink += Math.hypot(p.x - drawing.p.x, p.y - drawing.p.y);
      drawing.p = p;
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
      c.addEventListener(n, function (e) { if (drawing && e.pointerId === drawing.pid) drawing = null; });
    });
    clear();
    return {
      canvas: c,
      clear: clear,
      signed: function () { return ink > 120; },   // 점 하나·짧은 선은 서명으로 보지 않는다
      // 시트 한 칸에 들어가도록 45,000자 이하로 줄인다
      png: function () {
        var widths = [600, 480, 360, 270];
        for (var i = 0; i < widths.length; i++) {
          var s = document.createElement('canvas');
          s.width = widths[i]; s.height = widths[i] / 3;
          var h = s.getContext('2d');
          h.fillStyle = '#fff'; h.fillRect(0, 0, s.width, s.height);
          h.drawImage(c, 0, 0, s.width, s.height);
          var url = s.toDataURL('image/png');
          if (url.length <= 45000) return url;
        }
        return '';
      }
    };
  }

  function fieldRow(f) {
    var type = ['text', 'date', 'tel', 'textarea', 'check'].indexOf(f.type) >= 0 ? f.type : 'text';
    var label = String(f.label || f.k) + (f.required ? ' *' : '');
    var input;
    if (type === 'check') {
      input = el('input', { type: 'checkbox' });
      return { k: String(f.k), label: String(f.label || f.k), required: !!f.required, type: type, input: input, node: el('label', { class: 'c' }, [input, el('span', { text: label })]) };
    }
    input = type === 'textarea' ? el('textarea', { maxlength: '2000' }) : el('input', { type: type, maxlength: '200' });
    return { k: String(f.k), label: String(f.label || f.k), required: !!f.required, type: type, input: input, node: el('label', { class: 'f' }, [el('span', { text: label }), input]) };
  }

  function form(d) {
    var list = Array.isArray(d['칸']) ? d['칸'] : [];
    var rows = list.filter(function (f) { return f && f.k; }).map(fieldRow);
    var sign = pad();
    var clearBtn = el('button', { type: 'button', text: '서명 지우기' });
    clearBtn.onclick = sign.clear;
    var agree = el('input', { type: 'checkbox' });
    var warn = el('p', { class: 'warn', role: 'alert' });
    var send = el('button', { type: 'button', class: 'main', text: '서명하고 제출' });
    var kakao = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp/i.test(navigator.userAgent);

    send.onclick = function () {
      var values = {}, filled = [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var v = r.type === 'check' ? r.input.checked : r.input.value.trim();
        if (r.required && !v) { warn.textContent = '‘' + r.label + '’ 칸을 ' + (r.type === 'check' ? '확인해' : '채워') + ' 주세요.'; r.input.focus(); return; }
        Object.defineProperty(values, r.k, { value: v, enumerable: true, configurable: true, writable: true });
        filled.push({ label: r.label, value: r.type === 'check' ? (v ? '확인함' : '확인 안 함') : v });
      }
      if (!sign.signed()) { warn.textContent = '서명 칸에 손가락이나 마우스로 서명해 주세요.'; return; }
      if (!agree.checked) { warn.textContent = '맨 아래 동의에 체크해 주세요.'; agree.focus(); return; }
      var png = sign.png();
      if (!png) { warn.textContent = '서명을 지우고 조금 더 간단하게 해 주세요.'; return; }
      if (JSON.stringify(values).length > 20000) { warn.textContent = '적은 내용이 너무 길어요. 줄여 주세요.'; return; }
      warn.textContent = '';
      send.disabled = true; send.textContent = '제출하는 중이에요…';
      var fail = function (text) { send.disabled = false; send.textContent = '서명하고 제출'; warn.textContent = text; };
      var finish = function (time) { dirty = false; receipt(d, filled, png, time); };
      var body = JSON.stringify({ a: 'sign', id: id, t: key, '값': values, '서명': png, '기기': navigator.userAgent.slice(0, 300) });
      // 답을 못 받았어도 저장은 됐을 수 있어, 상태를 한 번 더 확인한다
      var recheck = function (text) {
        return getDoc().then(function (now) {
          if (now && now['상태'] === '서명완료') finish(now['서명시각']);
          else fail(text);
        }).catch(function () { fail(text); });
      };
      var tried = send.getAttribute('data-unsure') === '1';
      call(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }).then(function (a) {
        if (a && a['완료']) finish(a['서명시각']);
        else if (tried) recheck((a && a['오류']) || '저장하지 못했어요. 다시 눌러 주세요.');
        else fail((a && a['오류']) || '저장하지 못했어요. 다시 눌러 주세요.');
      }).catch(function () {
        send.setAttribute('data-unsure', '1');
        recheck('연결이 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요.');
      });
    };

    app.oninput = function () { dirty = true; };
    show(
      card(el('h1', { text: d['제목'] || '문서' }), el('div', { class: 'body', text: d['본문'] || '' })),
      rows.length ? card.apply(null, [el('h2', { text: '채워 주세요 (* 는 꼭 적는 칸)' })].concat(rows.map(function (r) { return r.node; }))) : null,
      card(el('h2', { text: '서명' }), sign.canvas,
        el('div', { class: 'row' }, [el('span', { text: '칸 안에 손가락이나 마우스로 서명해 주세요.' }), clearBtn])),
      card(el('label', { class: 'c' }, [agree, el('span', { text: '위 문서를 확인했고, 적은 내용과 서명, 서명 시각, 기기 정보가 이 문서를 보낸 곳에 저장되는 것에 동의합니다.' })]),
        warn, send,
        el('p', { class: 'note', text: '제출하면 고칠 수 없고 링크로 다시 볼 수 없어요. 제출 다음 화면에서 바로 저장해 두세요.' + (kakao ? ' 지금처럼 앱 안에서 열면 저장이 안 될 수 있어, 크롬이나 사파리에서 여는 것이 좋아요.' : '') }))
    );
  }

  function receipt(d, filled, png, time) {
    var dl = el('dl', {});
    filled.forEach(function (f) { dl.appendChild(el('dt', { text: f.label })); dl.appendChild(el('dd', { text: f.value || '-' })); });
    var print = el('button', { type: 'button', class: 'main', text: '인쇄 · PDF로 저장' });
    print.onclick = function () { window.print(); };
    app.oninput = null;
    show(
      el('div', { class: 'card noprint' }, [el('h1', { text: '서명이 제출됐어요' }), print,
        el('p', { class: 'note', text: '이 화면을 닫으면 다시 볼 수 없어요. 지금 저장해 주세요. 단추가 안 되면 화면을 캡처해 주세요.' })]),
      card(el('h1', { text: d['제목'] || '문서' }), el('div', { class: 'body', text: d['본문'] || '' })),
      card(el('h2', { text: '적은 내용' }), filled.length ? dl : el('p', { text: '-' })),
      card(el('h2', { text: '서명' }), el('img', { class: 'sig', src: png, alt: '내 서명' }), el('p', { class: 'note', text: '서명 시각: ' + when(time) }))
    );
  }

  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('hashchange', function () { location.reload(); });
  load();
})();
