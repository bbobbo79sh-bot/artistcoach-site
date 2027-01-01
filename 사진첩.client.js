// /album/ 화면 동작. 받은 제목·안내·파일 이름은 전부 textContent 로만 넣는다(HTML 로 해석하지 않는다).
(function () {
  'use strict';
  var app = document.getElementById('app');
  var API = app.getAttribute('data-api');
  var PIC = app.getAttribute('data-pic');   // 시험할 때만 있다
  var id = new URLSearchParams(location.search).get('id') || '';
  var ua = navigator.userAgent;
  var 카톡 = /KAKAOTALK/i.test(ua);
  var 아이폰 = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var 나눔됨 = false;   // 공유 창으로 사진 파일을 넘길 수 있는가 (아이폰에서 '이미지 저장'이 나온다)
  try { 나눔됨 = 아이폰 && !!navigator.canShare && navigator.canShare({ files: [new File(['a'], 'a.jpg', { type: 'image/jpeg' })] }); } catch (e) { 나눔됨 = false; }
  var 사진 = [], 제목 = '';   // 사진 = 폴더의 사진과 영상
  var 그림들 = [];           // 그중 사진의 번호 (전체 받기는 사진만)
  function 영상인가(p) { return p['종류'] === '영상'; }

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
  function button(text, cls, fn) {
    var b = el('button', { type: 'button', class: cls, text: text });
    b.onclick = fn;
    return b;
  }
  function show() {
    app.textContent = '';
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) app.appendChild(arguments[i]);
  }
  function card() { return el('div', { class: 'card' }, Array.prototype.slice.call(arguments)); }
  function message(title, text, retry) {
    show(card(el('h1', { text: title }), text ? el('p', { text: text }) : null, retry ? button('다시 불러오기', 'btn line', load) : null));
  }

  function 작은(p) { return (PIC || 'https://drive.google.com') + '/thumbnail?id=' + p.id + '&sz=w600'; }
  function 큰(p) { return (PIC || 'https://drive.google.com') + '/thumbnail?id=' + p.id + '&sz=w1600'; }
  function 원본(p) { return (PIC || 'https://drive.google.com') + '/uc?export=download&id=' + p.id; }
  function 영상틀(p) { return (PIC || 'https://drive.google.com') + '/file/d/' + p.id + '/preview'; }
  function 영상보기(p) { return (PIC || 'https://drive.google.com') + '/file/d/' + p.id + '/view'; }
  function 파일주소(p) { return (PIC || 'https://lh3.googleusercontent.com') + '/d/' + p.id + '=s0'; }   // 화면에서 직접 가져올 수 있는 원본

  function 파일이름(p, n, type) {
    var 끝 = /png/.test(type) ? '.png' : /gif/.test(type) ? '.gif' : /webp/.test(type) ? '.webp' : /svg/.test(type) ? '.svg' : '.jpg';
    var 앞 = (제목 || '사진').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 40);
    return 앞 + '_' + ('00' + (n + 1)).slice(-3) + 끝;
  }
  function 가져오기(n) {
    var p = 사진[n];
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 60000);
    return fetch(파일주소(p), { credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.blob();
    }).then(function (b) {
      if (!/^image\//.test(b.type)) throw new Error('not image');
      return new File([b], 파일이름(p, n, b.type), { type: b.type });
    }).finally(function () { clearTimeout(timer); });
  }
  function 내려받기(file) {
    var url = URL.createObjectURL(file);
    var a = el('a', { href: url, download: file.name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  // ───── 위에 덮는 안내 창 ─────
  function sheet() {
    var box = el('div', { class: 'card' });
    var back = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, [box]);
    var s = { box: box, closed: false, close: function () { s.closed = true; back.remove(); } };
    s.set = function () {
      box.textContent = '';
      for (var i = 0; i < arguments.length; i++) if (arguments[i]) box.appendChild(arguments[i]);
      box.appendChild(button('닫기', 'btn line', s.close));
    };
    document.body.appendChild(back);
    return s;
  }
  function 바깥열기() {
    return el('a', { class: 'btn', href: 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href), text: '인터넷 앱에서 열기' });
  }
  function 카톡안내() {
    var s = sheet();
    s.set(el('h1', { text: '카카오톡 안에서 저장하기' }),
      el('p', { text: "사진을 길게 누른 뒤\n'이미지 저장'을 눌러 주세요." }),
      el('p', { class: 'sub', text: '단추로 편하게 저장하려면 아래를 눌러 주세요.' }),
      바깥열기());
  }

  // ───── 고르기와 보내기 (2027-01-01 영감) ─────
  var 고른 = {}, 단추들 = [], 보낸것 = null, 보낸이름 = '', 저장칸 = 'album_pick_' + id;
  function 고른목록() { return 사진.filter(function (p) { return 고른[p.id]; }); }
  function 표시값() { return 고른목록().map(function (p) { return p.id; }).join(','); }
  function 기억하기() { try { localStorage.setItem(저장칸, JSON.stringify(고른목록().map(function (p) { return p.id; }))); } catch (e) { /* 기억 못 해도 고르기는 된다 */ } }
  function 기억읽기() {
    var 옛 = [];
    try { 옛 = JSON.parse(localStorage.getItem(저장칸) || '[]'); } catch (e) { 옛 = []; }
    고른 = {};
    if (Array.isArray(옛)) 옛.forEach(function (x) { if (사진.some(function (p) { return p.id === x; })) 고른[x] = true; });
  }
  function 단추칠(b, on) {
    b.className = 'pick' + (on ? ' on' : '');
    b.textContent = on ? '♥ 골랐어요' : '♡ 고르기';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function 개수말(list) {
    return list.some(영상인가) ? '고른 사진·영상 ' + list.length + '개' : '고른 사진 ' + list.length + '장';
  }
  var 아래 = el('div', { class: 'pickbar' });
  var 보내기단추 = button('', 'btn', 보내기창);
  아래.appendChild(보내기단추);
  아래.hidden = true;
  document.body.appendChild(아래);
  function 아래칠() {
    var list = 고른목록();
    아래.hidden = !list.length;
    document.body.classList.toggle('picked', !!list.length);
    if (!list.length) return;
    보내기단추.textContent = 보낸것 === 표시값() ? '✓ 보냈어요 · 다시 보내기' : 개수말(list) + ' 보내기';
  }
  function 고르기바꿈(n) {
    var p = 사진[n];
    if (고른[p.id]) delete 고른[p.id]; else 고른[p.id] = true;
    기억하기();
    if (단추들[n]) 단추칠(단추들[n], !!고른[p.id]);
    아래칠();
  }
  function 보내기창() {
    var s = sheet();
    var 이름칸 = el('input', { type: 'text', class: 'field', id: 'who', maxlength: '20', autocomplete: 'name', placeholder: '성함 (안 적어도 돼요)' });
    이름칸.value = 보낸이름;
    var 알림 = el('p', { role: 'alert' });
    var 보냄 = button(개수말(고른목록()) + ' 보내기', 'btn', function () { 보내기(s, 이름칸.value.trim()); });
    s.set(el('h1', { text: 개수말(고른목록()) + (고른목록().some(영상인가) ? '를 보낼게요' : '을 보낼게요') }), el('label', { for: 'who', class: 'sub', text: '성함을 적어 주시면 좋아요' }), 이름칸, 알림, 보냄);
  }
  function 보내기(s, 이름) {
    var list = 고른목록(), 값 = 표시값();
    if (!list.length) return s.close();
    보낸이름 = 이름;
    s.set(el('h1', { text: '보내는 중이에요…' }), el('p', { text: '잠시만 기다려 주세요.' }));
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 60000);
    fetch(API, {
      method: 'POST', credentials: 'omit', redirect: 'follow', signal: stop.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ a: 'albumpick', id: id, 고른: list.map(function (p) { return { id: p.id, 이름: String(p['이름'] || '') }; }), 이름: 이름, 기기: ua.slice(0, 300) })
    }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (d) {
      if (d && d['완료']) {
        보낸것 = 값; 아래칠();
        var 수 = d['고른수'] || list.length;
        s.set(el('h1', { text: (list.some(영상인가) ? '고른 사진·영상 ' + 수 + '개를' : '고른 사진 ' + 수 + '장을') + ' 보냈어요' }), el('p', { text: '고맙습니다.' }));
        return;
      }
      s.set(el('h1', { text: '보내지 못했어요' }), el('p', { text: String((d && d['오류']) || '잠시 뒤 다시 눌러 주세요.') }));
    }).catch(function () {
      s.set(el('h1', { text: '보내졌는지 확인이 안 돼요' }), el('p', { text: '인터넷 연결을 확인하고 다시 보내 주세요. 두 번 보내도 괜찮아요.' }), button('다시 보내기', 'btn', function () { 보내기(s, 이름); }));
    }).finally(function () { clearTimeout(timer); });
  }

  // ───── 크게 보기 ─────
  var view = null;
  function openView(n) {
    if (view) return;
    var count = el('b', {});
    var stage = el('div', { class: 'stage' });
    var prev = button('‹ 이전', '', function () { go(-1); });
    var next = button('다음 ›', '', function () { go(1); });
    var save = button('사진 저장', 'btn', function () { 저장(); });
    var tip = el('p', { class: 'tip' });
    var pick = button('', 'pick', function () {
      고르기바꿈(at); 단추칠(pick, !!고른[사진[at].id]);
      if (!영상인가(사진[at])) tip.textContent = 고른[사진[at].id] ? '다 고른 뒤 ‘닫기’를 누르고 ‘보내기’를 눌러 주세요' : '';
    });
    var root = el('div', { class: 'view', role: 'dialog', 'aria-modal': 'true' }, [
      el('div', { class: 'top' }, [count, button('✕ 닫기', '', function () { history.back(); })]),
      stage,
      el('div', { class: 'bottom' }, [el('div', { class: 'arrows' }, [prev, next]), pick, save, tip])]);
    var at = n, ready = null, turn = 0;

    function paint() {
      count.textContent = (at + 1) + ' / ' + 사진.length;
      var p = 사진[at];
      단추칠(pick, !!고른[p.id]);
      stage.textContent = '';   // 앞 영상은 여기서 멈춘다
      stage.appendChild(영상인가(p) ? el('iframe', { src: 영상틀(p), title: (at + 1) + '번 영상', allow: 'autoplay; fullscreen', allowfullscreen: '' }) : el('img', { src: 큰(p), alt: (at + 1) + '번 사진' }));
      prev.disabled = at === 0;
      next.disabled = at === 사진.length - 1;
      tip.textContent = 카톡 ? "사진을 길게 누르면 '이미지 저장'이 나와요" : '';
      ready = null;
      var mine = ++turn;
      if (영상인가(p)) {   // 영상은 화면에서 미리 가져올 수 없어 원본 주소로 받는다
        save.disabled = false; save.textContent = '영상 저장';
        tip.textContent = '';
        tip.appendChild(el('a', { href: 영상보기(p), target: '_blank', rel: 'noopener noreferrer', text: '영상이 안 나오면 여기를 누르세요' }));
        return;
      }
      save.textContent = '사진 저장'; save.disabled = false;
      if (카톡) return;
      save.disabled = true; save.textContent = '사진 준비 중…';
      가져오기(at).then(function (f) { if (mine === turn) ready = f; }, function () { /* 못 가져오면 원본 주소로 받는다 */ })
        .then(function () { if (mine === turn) { save.disabled = false; save.textContent = '사진 저장'; } });
    }
    function go(d) {
      var to = at + d;
      if (to < 0 || to >= 사진.length) return;
      at = to; paint();
    }
    function 저장() {
      if (영상인가(사진[at])) return 영상저장(사진[at]);
      if (카톡) return 카톡안내();
      if (!ready) { location.href = 원본(사진[at]); return; }
      if (나눔됨) {
        tip.textContent = "'이미지 저장'을 골라 주세요";
        navigator.share({ files: [ready] }).catch(function (e) { if (e && e.name !== 'AbortError') 내려받기(ready); });
        return;
      }
      내려받기(ready);
      tip.textContent = "저장했어요. 갤러리의 '다운로드'에 있어요";
    }
    function 영상저장(p) {
      if (카톡) {
        var s = sheet();
        s.set(el('h1', { text: '영상은 인터넷 앱에서 저장돼요' }), el('p', { text: '아래를 누른 뒤, 영상을 다시 눌러 ‘영상 저장’을 해 주세요.' }), 바깥열기());
        return;
      }
      tip.textContent = 아이폰 ? "‘파일’ 앱의 ‘다운로드’에 저장돼요. 구글 화면이 뜨면 ‘다운로드’를 눌러 주세요" : "갤러리의 ‘다운로드’에 저장돼요. 구글 화면이 뜨면 ‘다운로드’를 눌러 주세요";
      location.href = 원본(p);
    }
    var sx = 0, sy = 0, one = false;
    stage.addEventListener('touchstart', function (e) { one = e.touches.length === 1; if (one) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (!one || (window.visualViewport && window.visualViewport.scale > 1.05)) return;   // 확대해서 보는 중이면 넘기지 않는다
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }, { passive: true });

    view = { root: root, go: go, at: function () { return at; } };
    document.body.appendChild(root);
    document.body.style.overflow = 'hidden';
    history.pushState({ photo: true }, '');   // 폰의 '뒤로'를 누르면 사진만 닫힌다
    paint();
  }
  function closeView() {
    if (!view) return;
    var n = view.at();
    view.root.remove(); view = null;
    document.body.style.overflow = '';
    var tile = app.querySelectorAll('.grid .photo')[n];
    if (tile) tile.scrollIntoView({ block: 'nearest' });
  }
  window.addEventListener('popstate', closeView);
  window.addEventListener('keydown', function (e) {
    if (!view) return;
    if (e.key === 'Escape') history.back();
    else if (e.key === 'ArrowLeft') view.go(-1);
    else if (e.key === 'ArrowRight') view.go(1);
  });

  // ───── 전체 받기: 20장씩 ─────
  var 묶음 = 20, 받은 = {};
  function 전체받기() {
    if (카톡) {
      var k = sheet();
      k.set(el('h1', { text: '전체 받기는 인터넷 앱에서 돼요' }), el('p', { text: '아래 단추를 누른 뒤, 다시 ‘전체 사진 받기’를 눌러 주세요.' }), 바깥열기(),
        el('p', { class: 'sub', text: "한 장씩은 사진을 길게 눌러 '이미지 저장'을 하면 돼요." }));
      return;
    }
    var s = sheet();
    if (그림들.length <= 묶음) return 준비(s, 0);
    고르기(s);
  }
  function 고르기(s) {
    var list = [el('h1', { text: 묶음 + '장씩 나눠 받기' }), el('p', { class: 'sub', text: '위에서부터 차례로 눌러 주세요.' })];
    for (var i = 0; i < 그림들.length; i += 묶음) {
      (function (from) {
        var to = Math.min(from + 묶음, 그림들.length);
        list.push(button('사진 ' + (from + 1) + ' ~ ' + to + '번째 받기' + (받은[from] ? '  ✓ 받음' : ''), 'btn' + (받은[from] ? ' line' : ''), function () { 준비(s, from); }));
      })(i);
    }
    s.set.apply(s, list);
  }
  function 준비(s, from) {
    var to = Math.min(from + 묶음, 그림들.length), files = [], fail = 0, n = from;
    var line = el('p', {});
    s.set(el('h1', { text: '사진을 준비하고 있어요' }), line);
    function 끝() {
      if (s.closed) return;
      if (!files.length) {
        s.set(el('h1', { text: '전체 받기가 안 돼요' }), el('p', { text: "사진을 하나씩 눌러서 '사진 저장'을 해 주세요." }));
        return;
      }
      var 못 = fail ? el('p', { class: 'sub', text: fail + '장은 가져오지 못했어요. 그 사진은 하나씩 눌러 저장해 주세요.' }) : null;
      if (나눔됨) {   // 아이폰: 준비가 끝난 뒤 한 번 더 눌러야 공유 창이 열린다
        var go = button('사진 ' + files.length + '장 저장하기', 'btn', function () {
          navigator.share({ files: files }).then(function () {
            받은[from] = true;
            if (그림들.length > 묶음) 고르기(s); else s.close();
          }, function (e) {
            if (e && e.name !== 'AbortError') s.set(el('h1', { text: '한꺼번에 저장이 안 돼요' }), el('p', { text: "사진을 하나씩 눌러서 '사진 저장'을 해 주세요." }));
          });
        });
        s.set(el('h1', { text: '준비됐어요' }), el('p', { text: "아래를 누른 뒤 '이미지 " + files.length + "개 저장'을 골라 주세요." }), go, 못);
        return;
      }
      var i = 0;
      var 진행 = el('p', {});
      s.set(el('h1', { text: '저장하고 있어요' }), 진행, el('p', { class: 'sub', text: "‘여러 파일 받기’를 묻는 창이 뜨면 ‘허용’을 눌러 주세요." }));
      (function 하나() {
        if (s.closed) return;
        if (i >= files.length) {
          받은[from] = true;
          s.set(el('h1', { text: files.length + '장을 저장했어요' }), el('p', { text: "갤러리(사진)의 ‘다운로드’에서 볼 수 있어요." }), 못,
            그림들.length > 묶음 ? button('다음 사진 받기', 'btn', function () { 고르기(s); }) : null);
          return;
        }
        내려받기(files[i]); i++;
        진행.textContent = i + ' / ' + files.length + '장';
        setTimeout(하나, 700);
      })();
    }
    (function 다음() {
      if (s.closed) return;
      if (n >= to) return 끝();
      line.textContent = (n - from + 1) + ' / ' + (to - from) + '장';
      가져오기(그림들[n]).then(function (f) { files.push(f); }, function () { fail++; }).then(function () {
        n++;
        if (!files.length && fail >= 3) return 끝();   // 계속 안 되면 그만
        다음();
      });
    })();
  }

  function album(d) {
    제목 = String(d['제목'] || '사진첩');
    사진 = (Array.isArray(d['사진']) ? d['사진'] : []).filter(function (p) { return p && /^[A-Za-z0-9_-]{10,100}$/.test(p.id); });
    그림들 = [];
    사진.forEach(function (p, i) { if (!영상인가(p)) 그림들.push(i); });
    var 영상수 = 사진.length - 그림들.length;
    document.title = 제목 + ' · 사진첩';
    var head = card(el('h1', { text: 제목 }), d['안내'] ? el('p', { text: String(d['안내']) }) : null);
    if (!사진.length) {
      head.appendChild(el('p', { class: 'sub', text: '아직 올라온 사진이 없어요. 조금 뒤에 다시 열어 주세요.' }));
      head.appendChild(button('다시 불러오기', 'btn line', load));
      return show(head);
    }
    var 몇 = [];
    if (그림들.length) 몇.push('사진 ' + 그림들.length + '장');
    if (영상수) 몇.push('영상 ' + 영상수 + '개');
    head.appendChild(el('p', { class: 'sub', text: 몇.join(' · ') + ' · 누르면 크게 보여요' }));
    head.appendChild(el('p', { text: '마음에 드는 것은 ‘♡ 고르기’를 누르고, 맨 아래 ‘보내기’를 눌러 주세요.' }));
    if (d['더있음']) head.appendChild(el('p', { class: 'sub', text: '처음 ' + 사진.length + '개만 보여요.' }));
    var kakao = null;
    if (카톡) kakao = el('div', { class: 'card kakao' }, [el('b', { text: "저장하려면 사진을 길게 누르고 ‘이미지 저장’" }), el('p', { class: 'sub', text: '단추로 저장하고 싶으면 아래를 눌러 주세요.' }), 바깥열기()]);
    if (그림들.length) head.appendChild(button('전체 사진 받기', 'btn', 전체받기));
    if (영상수) head.appendChild(el('p', { class: 'sub', text: '▶ 표시는 영상이에요. 영상은 하나씩 눌러서 저장해 주세요.' }));
    var grid = el('div', { class: 'grid' });
    var 못본 = 0, 알림 = null;
    기억읽기();
    단추들 = [];
    사진.forEach(function (p, n) {
      var img = el('img', { src: 작은(p), alt: (n + 1) + (영상인가(p) ? '번 영상' : '번 사진'), loading: 'lazy' });
      var tile = button('', 'photo', function () { openView(n); });
      tile.appendChild(img);
      if (영상인가(p)) tile.appendChild(el('span', { class: 'play', 'aria-hidden': 'true', text: '▶' }));
      img.onerror = function () {
        if (영상인가(p)) { img.remove(); return; }   // 영상은 그림이 늦게 생길 수 있다
        tile.textContent = '사진을 못 불러왔어요';
        if (++못본 >= 4 && !알림) { 알림 = card(el('p', { text: '사진이 안 보이면 링크를 보낸 분께 알려 주세요.' })); app.insertBefore(알림, grid); }
      };
      var pick = button('', 'pick', function () { 고르기바꿈(n); });
      단추칠(pick, !!고른[p.id]);
      단추들[n] = pick;
      grid.appendChild(el('div', { class: 'cell' }, [tile, pick]));
    });
    show(kakao, head, grid);
    아래칠();
  }

  function load() {
    아래.hidden = true;
    if (!/^[A-Za-z0-9]{6,24}$/.test(id)) return message('사진첩을 찾을 수 없어요', '받은 링크를 처음부터 끝까지 그대로 열어 주세요.');
    show(card(el('p', { text: '사진을 불러오는 중이에요…' })));
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 60000);
    fetch(API + '?a=album&id=' + encodeURIComponent(id) + '&_=' + Date.now(), { credentials: 'omit', redirect: 'follow', cache: 'no-store', signal: stop.signal }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (d) {
      if (d && d['상태'] === '여는 중') album(d);
      else if (d && d['상태'] === '닫음') message('사진첩 보기 기간이 끝났어요', String(d['제목'] || ''));
      else if (d && d['살아있음']) message('준비 중이에요', '사진첩을 준비하고 있어요. 조금 뒤에 다시 열어 주세요.', true);
      else if (d && /찾을 수 없/.test(d['오류'] || '')) message('사진첩을 찾을 수 없어요', '받은 링크를 다시 확인해 주세요.', true);
      else message('사진을 볼 수 없어요', (d && d['오류']) || '잠시 뒤 다시 시도해 주세요.', true);
    }).catch(function () {
      message('연결이 되지 않았어요', '인터넷 연결을 확인하고 다시 불러와 주세요.', true);
    }).finally(function () { clearTimeout(timer); });
  }

  load();
})();
