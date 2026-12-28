// /sign/ 화면 동작. 받은 제목·본문·칸 이름은 전부 textContent 로만 넣는다(HTML 로 해석하지 않는다).
// 본문이 '@양식2' 로 시작하면 서명.render.js(콘텐츠 공장 봇의 양식 공용 코드, 앱과 같은 것)로 A4 문서를 그린다.
// '@원본1' 로 시작하면 직원이 올린 계약서 쪽 그림 위에 칸을 얹는다(서명.orig.js, 역시 앱과 같은 것).
// 만들 때 서명.render.js · 서명.orig.js 와 이 파일을 이어 붙여 sign/sign.js 하나로 내보낸다.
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
  var watching = null;        // 지금 화면의 떠 있는 단추를 다시 맞추는 함수
  function refreshBar() { if (watching) watching(); }
  function show() {
    watching = null;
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
      if (d && d['상태'] === '대기') { if (원본인가(d['본문'])) loadPages(d); else form(d); }
      else if (d && d['상태'] === '서명완료') done(d['제목'], d['서명시각']);
      else message('문서를 열 수 없어요', (d && d['오류']) || '링크를 다시 확인해 주세요.', true);
    }).catch(function () {
      message('연결이 되지 않았어요', '인터넷 연결을 확인하고 다시 불러와 주세요.', true);
    });
  }

  // ───── 올린 계약서: 쪽 그림을 모두 받은 뒤에 화면을 만든다 (한 번에 세 쪽씩, 실패하면 한 번 더) ─────
  function loadPages(d) {
    var o = 원본읽기(d['본문']);
    if (!o || !o.pages.length || o.pages.length > 120) { message('문서를 열 수 없어요', '문서를 읽지 못했어요. 링크를 보낸 분께 알려 주세요.'); return; }
    var images = [], nextPage = 0, got = 0, stopped = false;
    var status = el('p', {});
    show(card(status));
    function tell() { status.textContent = '문서를 불러오는 중이에요… (' + got + '/' + o.pages.length + '쪽)'; }
    function one(i, again) {
      return call(API + '?a=img&id=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(key) + '&p=' + i).then(function (r) {
        var src = String((r && r['그림']) || '');
        if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(src)) throw { say: r && r['오류'] };
        images[i] = src; got++; tell();
      }).catch(function (e) {
        if (again) return one(i, false);
        throw e;
      });
    }
    function worker() {
      if (stopped || nextPage >= o.pages.length) return Promise.resolve();
      return one(nextPage++, true).then(worker);
    }
    tell();
    Promise.all([worker(), worker(), worker()]).then(function () {
      d.orig = o; d.images = images;
      form(d);
    }).catch(function (e) {
      stopped = true;
      message('문서를 불러오지 못했어요', (e && e.say) || '인터넷 연결을 확인하고 다시 불러와 주세요.', true);
    });
  }

  // ───── 어디에 적는지 바로 찾아가게: 누르면 그 자리로 가고 잠깐 테두리를 보여 준다 ─────
  function goTo(node, input) {
    if (input) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
    node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    node.classList.add('flash');
    setTimeout(function () { node.classList.remove('flash'); }, 1600);
  }
  // 화면 아래에 떠 있는 단추. step() → { text, node(갈 곳), input, act } . 갈 곳이 이미 보이면 숨는다.
  function jumpBar(step, canvas) {
    var b = el('button', { type: 'button', class: 'main' });
    var bar = el('div', { class: 'jump noprint' }, [b]);
    var now = null;
    b.onclick = function () { if (now.act) now.act(); else goTo(now.node, now.input); };
    function update() {
      now = step();
      b.textContent = now.text;
      var on = document.activeElement;         // 휴대폰에서 글을 적는 동안에는 자판을 가리지 않게 숨긴다
      var typing = window.matchMedia('(pointer: coarse)').matches && on && /^(INPUT|TEXTAREA)$/.test(on.tagName) && on.type !== 'checkbox' && on.type !== 'file';
      var r = now.node.getBoundingClientRect();
      var c = canvas && canvas.getBoundingClientRect();   // 서명 칸 아래쪽이 단추 자리에 걸치면 가리지 않게
      var covering = c && c.top < window.innerHeight && c.bottom > window.innerHeight - 90;
      bar.hidden = !!typing || !!covering || (r.top < window.innerHeight - 110 && r.bottom > 60);
    }
    return { node: bar, update: update };
  }
  window.addEventListener('scroll', refreshBar, { passive: true });
  window.addEventListener('resize', refreshBar);
  app.addEventListener('focusin', function () { setTimeout(refreshBar, 0); });
  app.addEventListener('focusout', function () { setTimeout(refreshBar, 0); });

  // ───── 서명 칸: 안쪽 크기를 고정해 두면 화면 크기가 바뀌어도 그린 것이 남는다 ─────
  // clearBack: 올린 계약서 위에 얹을 때는 바탕을 비워 둔다(흰 네모가 밑의 글자를 가리지 않게)
  // 도장·서명 그림 파일을 넣으면 그 그림이 서명이 된다. 칸에 다시 그리거나 지우면 빠진다.
  function pad(clearBack, changed) {
    var c = el('canvas', { width: '900', height: '300', 'aria-label': '서명하는 칸' });
    var g = c.getContext('2d');
    var drawing = null, ink = 0;
    var stamp = '';   // 파일로 넣은 도장·서명 그림 (data:image/png…)
    var turn = 0;     // 그림을 바꾸는 동안 다시 그리거나 지우면, 늦게 온 그림은 버린다
    function clear() {
      g.clearRect(0, 0, c.width, c.height);
      if (!clearBack) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
      g.strokeStyle = '#111'; g.fillStyle = '#111'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
      ink = 0;
      stamp = '';
    }
    function at(e) {
      var r = c.getBoundingClientRect();
      return { x: (e.clientX - r.left - c.clientLeft) * c.width / c.clientWidth, y: (e.clientY - r.top - c.clientTop) * c.height / c.clientHeight };
    }
    c.addEventListener('pointerdown', function (e) {
      if (drawing) return;
      e.preventDefault();
      turn++;
      if (stamp) clear();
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
      c.addEventListener(n, function (e) { if (drawing && e.pointerId === drawing.pid) { drawing = null; if (changed) changed(); } });
    });
    clear();
    return {
      canvas: c,
      clear: function () { turn++; clear(); if (changed) changed(); },
      signed: function () { return !!stamp || ink > 120; },   // 점 하나·짧은 선은 서명으로 보지 않는다
      // 파일 → 흰 바탕을 뺀 서명 그림(변환은 앱과 같은 공용 코드). 못 읽으면 거절
      useStamp: function (file) {
        var mine = ++turn;
        return 원본그림서명(file).then(function (url) {
          return new Promise(function (ok, no) {
            var im = new Image();
            im.onerror = function () { no(new Error('read')); };
            im.onload = function () {
              if (mine !== turn) return ok();
              clear();
              var k = Math.min(c.width / im.naturalWidth, c.height / im.naturalHeight);
              var w = im.naturalWidth * k, h = im.naturalHeight * k;
              g.drawImage(im, (c.width - w) / 2, (c.height - h) / 2, w, h);
              stamp = url; dirty = true;
              if (changed) changed();
              ok();
            };
            im.src = url;
          });
        });
      },
      // 시트 한 칸에 들어가도록 45,000자 이하로 줄인다
      png: function () {
        if (stamp) return stamp;
        var widths = [600, 480, 360, 270];
        for (var i = 0; i < widths.length; i++) {
          var s = document.createElement('canvas');
          s.width = widths[i]; s.height = widths[i] / 3;
          var h = s.getContext('2d');
          if (!clearBack) { h.fillStyle = '#fff'; h.fillRect(0, 0, s.width, s.height); }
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

  // 물어볼 칸: 장부의 '칸' 그대로. A4 문서에 [[k]] 가 있는데 목록에 없으면 빈 채로 서명되지 않게 함께 묻는다.
  function fieldList(d, drawn) {
    var list = (Array.isArray(d['칸']) ? d['칸'] : []).filter(function (f) { return f && f.k && f.k !== '서명'; });
    if (d.orig) { var own = 원본칸목록(d.orig); return own.length ? own : list; }   // 올린 계약서는 문서에 놓인 칸이 기준
    (drawn ? drawn['칸'] : []).forEach(function (k) {
      if (list.some(function (f) { return String(f.k) === k; })) return;
      list.push({ k: k, label: 양식기본라벨[k] || k, type: k === 'birth' ? 'date' : k === 'tel' ? 'tel' : 'text', required: true });
    });
    return list;
  }
  function docView(d, values, png) {
    if (d.orig) {
      var view = 원본그리기(d.orig, { '그림': d.images, '값': values, '서명': png, '빈칸표시': !values });
      Array.prototype.forEach.call(view.el.children, function (page, i) { page.style.setProperty('--r', String(Number(d.orig.pages[i].r) || 1.414)); });
      return view;
    }
    var labels = Object.create(null);
    fieldList(d).forEach(function (f) { if (f.label) labels[f.k] = String(f.label); });
    return 양식그리기(d['본문'], { '값': values, '서명': png, '라벨': labels });
  }

  function form(d) {
    var orig = !!d.orig;
    var a4 = orig || 양식인가(d['본문']);       // A4 문서 흐름: ① 작성란 → ② 채워지는 문서 → ③ 동의·제출
    var blank = a4 ? docView(d, null, '') : null;
    if (a4) {
      app.parentNode.classList.add('wide');
      if (d['제목']) document.title = d['제목'];          // PDF 로 저장할 때 파일 이름이 된다
    }
    if (orig && !document.getElementById('og-page')) {   // 올린 계약서는 종이 여백 없이 한 쪽에 한 장
      var ps = el('style', { id: 'og-page', text: '@page{size:A4;margin:0}' });
      document.head.appendChild(ps);
    }
    if (a4 && !orig && blank['남은값'].length) {
      show(card(el('h1', { text: '아직 서명할 수 없어요' }), el('p', { text: '문서에 채워지지 않은 곳(노란 표시)이 있어요. 링크를 보낸 분께 알려 주세요.' })), blank.el);
      return;
    }
    var rows = fieldList(d, blank).map(fieldRow);
    if (orig) rows.forEach(function (r) {       // 날짜 칸은 앱처럼 오늘로 채워 둔다
      if (r.k === 'date' && r.type === 'date') r.input.value = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
    });
    var sign = pad(orig, function () { changed(); });
    function typed() {
      var v = Object.create(null);
      rows.forEach(function (r) { v[r.k] = r.type === 'check' ? r.input.checked : r.input.value.trim(); });
      return v;
    }

    // 문서: 적거나 서명할 때마다 바로 보여 준다
    var docBox = el('div', { class: 'tap' });
    function markSlots(box) {     // 글 양식: 빈칸은 본문에 나온 [[k]] 순서대로 그려진다
      var keys = (String(d['본문']).match(/\[\[[^\]\n]{1,30}\]\]/g) || []).map(function (m) { return m.slice(2, -2).trim(); }).filter(function (k) { return k !== '서명'; });
      var slots = box.querySelectorAll('.yg-slot');
      if (slots.length === keys.length) Array.prototype.forEach.call(slots, function (slot, i) { slot.setAttribute('data-k', keys[i]); });
    }
    function paint() {
      if (!a4) return;
      var png = sign.signed() ? sign.png() : '';
      if (orig) { blank['다시'](typed(), png); return; }
      var now = docView(d, typed(), png).el;
      markSlots(now);
      docBox.textContent = '';
      docBox.appendChild(now);
    }

    var clearBtn = el('button', { type: 'button', text: '서명 지우기' });
    clearBtn.onclick = sign.clear;
    var stampWarn = el('p', { class: 'warn', role: 'alert' });
    var stampFile = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp' });
    stampFile.onchange = function () {
      var file = stampFile.files && stampFile.files[0];
      if (!file) return;
      stampWarn.textContent = '';
      sign.useStamp(file).catch(function (e) {
        stampWarn.textContent = e && e.message === 'big'
          ? '그림이 너무 복잡해요. 도장 부분만 잘라서 다시 넣어 주세요.'
          : '이 파일은 읽지 못했어요. PNG나 JPG 그림으로 넣어 주세요.';
      });
      stampFile.value = '';     // 지운 뒤 같은 파일을 다시 고를 수 있게
    };
    var agree = el('input', { type: 'checkbox' });
    var warn = el('p', { class: 'warn', role: 'alert' });
    var sendText = a4 ? '제출하기' : '서명하고 제출';
    var send = el('button', { type: 'button', class: 'main', text: sendText });
    var kakao = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp/i.test(navigator.userAgent);
    var unsure = false;          // 앞선 제출이 저장됐는지 알 수 없는 상태
    var armed = false;           // A4 문서는 두 번 눌러야 제출된다 (제출하면 고칠 수 없다)
    function disarm() { if (armed) { armed = false; send.textContent = sendText; warn.textContent = ''; } }

    // 적은 값과 서명을 모은다. 빠진 것이 있으면 box 에 알리고 그 자리로 간 뒤 null
    function collect(box) {
      var values = Object.create(null), filled = [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var v = r.type === 'check' ? r.input.checked : r.input.value.trim();
        if (r.required && !v) { box.textContent = '‘' + r.label + '’ 칸을 ' + (r.type === 'check' ? '확인해' : '채워') + ' 주세요.'; goTo(r.node, r.input); return null; }
        values[r.k] = v;
        filled.push({ label: r.label, value: r.type === 'check' ? (v ? '확인함' : '확인 안 함') : v });
      }
      if (!sign.signed()) { box.textContent = '서명 칸에 손가락이나 마우스로 서명하거나, 도장 그림을 넣어 주세요.'; goTo(signCard); return null; }
      var png = sign.png();
      if (!png) { box.textContent = '서명을 지우고 조금 더 간단하게 해 주세요.'; goTo(signCard); return null; }
      if (JSON.stringify(values).length > 20000) { box.textContent = '적은 내용이 너무 길어요. 줄여 주세요.'; return null; }
      box.textContent = '';
      return { values: values, filled: filled, png: png };
    }

    send.onclick = function () {
      var data = collect(warn);
      if (!data) { armed = false; send.textContent = sendText; return; }
      if (!agree.checked) { warn.textContent = '동의에 체크해 주세요.'; agree.focus(); return; }
      warn.textContent = '';
      if (a4 && !armed) {
        armed = true;
        send.textContent = '한 번 더 누르면 제출돼요';
        warn.textContent = '제출하면 고칠 수 없어요. 문서에 들어간 내용을 확인한 뒤 한 번 더 눌러 주세요.';
        return;
      }
      armed = false;
      send.disabled = true; send.textContent = '제출하는 중이에요…';
      var fail = function (text) { send.disabled = false; send.textContent = sendText; warn.textContent = text; };
      var finish = function (time) { dirty = false; receipt(d, data, time); };
      var body = JSON.stringify({ a: 'sign', id: id, t: key, '값': data.values, '서명': data.png, '기기': navigator.userAgent.slice(0, 300) });
      // 답을 못 받았어도 저장은 됐을 수 있어, 상태를 한 번 더 확인한다
      var recheck = function (text) {
        return getDoc().then(function (now) {
          if (now && now['상태'] === '서명완료') finish(now['서명시각']);
          else fail(text);
        }).catch(function () { fail(text); });
      };
      var tried = unsure;
      call(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }).then(function (a) {
        if (a && a['완료']) finish(a['서명시각']);
        else if (tried) recheck((a && a['오류']) || '저장하지 못했어요. 다시 눌러 주세요.');
        else fail((a && a['오류']) || '저장하지 못했어요. 다시 눌러 주세요.');
      }).catch(function () {
        unsure = true;
        recheck('연결이 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요.');
      });
    };

    var fields = rows.length ? card.apply(null, [el('h2', { text: a4 ? '먼저 여기를 채워 주세요' : '채워 주세요 (* 는 꼭 적는 칸)' })].concat(rows.map(function (r) { return r.node; }))) : null;
    var signCard = card(el('h2', { text: '서명' }), sign.canvas,
      el('div', { class: 'row' }, [el('span', { text: '칸 안에 손가락이나 마우스로 서명해 주세요.' }), clearBtn]),
      el('label', { class: 'stamp' }, [el('span', { text: '도장으로 하실 분은 도장·서명 그림 파일을 넣어 주세요 (흰 바탕에 찍은 사진도 돼요)' }), stampFile]),
      stampWarn);
    var submitCard = card(el('label', { class: 'c' }, [agree, el('span', { text: '위 문서를 확인했고, 적은 내용과 서명, 서명 시각, 기기 정보가 이 문서를 보낸 곳에 저장되는 것에 동의합니다.' })]),
      warn, send,
      el('p', { class: 'note', text: '제출하면 고칠 수 없고 링크로 다시 볼 수 없어요. 제출 다음 화면에서 바로 저장해 두세요.' + (kakao ? ' 지금처럼 앱 안에서 열면 저장이 안 될 수 있어, 크롬이나 사파리에서 여는 것이 좋아요.' : '') }));

    function changed() { disarm(); paint(); refreshBar(); }
    app.oninput = function (e) { dirty = true; if (e.target !== agree) changed(); };

    if (!a4) {
      show(card(el('h1', { text: d['제목'] || '문서' }), el('div', { class: 'body', text: d['본문'] || '' })), fields, signCard, submitCard);
      return;
    }

    var pages = blank.el.children.length;
    var names = orig && Array.isArray(d.orig.docs) ? d.orig.docs.map(String).filter(Boolean) : [];
    var docHead = el('p', { class: 'note dochead', text: '▼ 아래는 채워지는 문서예요. 읽어 보시고 맨 아래에서 제출해 주세요.' + (orig ? ' 글씨가 작으면 두 손가락으로 벌려 크게 보세요.' : '') });

    // 지금 해야 할 일: 빈 칸 → 서명 → 문서 확인 → 제출
    function arrow(node) { return node.getBoundingClientRect().top < 0 ? ' ↑' : ' ↓'; }
    function step() {
      var empty = rows.filter(function (r) { return r.required && !(r.type === 'check' ? r.input.checked : r.input.value.trim()); });
      if (empty.length) return { text: '작성하러 가기' + arrow(empty[0].node) + ' (남은 칸 ' + empty.length + '개)', node: empty[0].node, input: empty[0].input };
      if (!sign.signed()) return { text: '서명하러 가기' + arrow(signCard), node: signCard };
      if (docHead.getBoundingClientRect().top > window.innerHeight - 110)
        return { text: '다 채웠어요 · 문서 확인하러 가기 ↓', node: docHead, act: function () { docHead.scrollIntoView({ block: 'start', behavior: 'smooth' }); } };
      return { text: '동의하고 제출하러 가기 ↓', node: send, act: function () { goTo(submitCard); } };
    }
    var bar = jumpBar(step, sign.canvas);

    // 문서 위의 빈칸을 누르면 적는 곳으로 간다
    function jumpToKey(k) {
      for (var i = 0; i < rows.length; i++) if (rows[i].k === String(k)) return goTo(rows[i].node, rows[i].input);
    }
    docBox.addEventListener('click', function (e) {
      if (!orig) {
        var slot = e.target.closest('.yg-slot[data-k]');
        if (slot) jumpToKey(slot.getAttribute('data-k'));
        else if (e.target.closest('.yg-signwait, .yg-sign')) goTo(signCard);
        return;
      }
      var spot = e.target.closest('.og-b');
      if (!spot) return;
      var page = Array.prototype.indexOf.call(blank.el.children, spot.closest('.og-pg'));
      var box = d.orig.boxes.filter(function (x) { return Number(x.p) === page; })[Array.prototype.indexOf.call(spot.parentNode.children, spot)];
      if (!box) return;
      if (box.t === 'sig') goTo(signCard);
      else if (box.t === 'in') jumpToKey(box.k);
    });
    if (!orig) markSlots(blank.el);
    docBox.appendChild(blank.el);

    var intro = card(el('h1', { text: d['제목'] || '문서' }),
      names.length > 1 ? el('p', { text: '서류 ' + names.length + '개: ' + names.join(', ') }) : null,
      el('p', { class: 'note', text: '아래 칸을 채우고 서명하면 그 밑의 문서(' + pages + (orig ? '쪽' : '건') + ')에 바로 들어갑니다. 서명은 한 번만 하면 돼요.' }));
    show(intro, fields, signCard, docHead, docBox, submitCard, bar.node);
    watching = bar.update;
    paint();
    refreshBar();
  }

  function receipt(d, data, time) {
    var print = el('button', { type: 'button', class: 'main', text: '인쇄 · PDF로 저장' });
    print.onclick = function () { window.print(); };
    app.oninput = null;
    var top = el('div', { class: 'card noprint' }, [el('h1', { text: '서명이 제출됐어요' }), print,
      el('p', { class: 'note', text: '이 화면을 닫으면 다시 볼 수 없어요. 지금 저장해 주세요. 단추가 안 되면 화면을 캡처해 주세요.' }),
      el('p', { class: 'note', text: '서명 시각: ' + when(time) })]);
    if (d.orig || 양식인가(d['본문'])) { show(top, docView(d, data.values, data.png).el); return; }
    var dl = el('dl', {});
    data.filled.forEach(function (f) { dl.appendChild(el('dt', { text: f.label })); dl.appendChild(el('dd', { text: f.value || '-' })); });
    show(top,
      card(el('h1', { text: d['제목'] || '문서' }), el('div', { class: 'body', text: d['본문'] || '' })),
      card(el('h2', { text: '적은 내용' }), data.filled.length ? dl : el('p', { text: '-' })),
      card(el('h2', { text: '서명' }), el('img', { class: 'sig', src: data.png, alt: '내 서명' }), el('p', { class: 'note', text: '서명 시각: ' + when(time) }))
    );
  }

  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('hashchange', function () { location.reload(); });
  load();
})();
