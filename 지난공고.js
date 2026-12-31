// 마감된 공고 찾기 (2026-12-24 영감 결정: 마감된 공고는 '마감' 표시를 달고 사이트에 남긴다)
//
// 조사 봇이 내보내는 자료/공고.json 에는 마감 지난 공고가 빠진다. 지난 판은 깃 기록에 그대로 있으므로
// 따로 보관 파일을 두지 않고, 만들 때마다 기록에서 다시 찾는다.
// 남기는 것: 마감일이 지났고, 마감 무렵(이틀 전 이후)까지 자료에 올라 있던 공고.
//            마감 전에 빠진 것은 조사 봇이 잘못·중복이라 뺀 것일 수 있어 되살리지 않는다.
const cp = require('child_process');
const fs = require('fs');

module.exports = ({ 뿌리, 자료경로, 오늘글, 처음본날 = new Map() }) => {
  const git = (args, input) => cp.execFileSync('git', args, { cwd: 뿌리, input, maxBuffer: 1 << 30, stdio: ['pipe', 'pipe', 'pipe'] });
  const 마지막 = new Map();   // 번호 → { x: 가장 최근 내용, 본날: 마지막으로 자료에 있던 날 }
  const 담기 = (글, 본날) => {
    let 목록;
    try { 목록 = JSON.parse(글.replace(/^\uFEFF/, '')); } catch (e) { return; }
    if (Array.isArray(목록)) 목록.forEach((x) => { if (x && x.id) { 마지막.set(x.id, { x, 본날 }); if (!처음본날.has(x.id)) 처음본날.set(x.id, 본날); } });
  };
  try {
    // 깃허브에서 만들 때는 최근 기록 한 개만 받아 오므로 전체 기록을 마저 받는다
    if (git(['rev-parse', '--is-shallow-repository']).toString().trim() === 'true') git(['fetch', '--unshallow', '--quiet']);
    const 판 = git(['log', '--format=%H %cd', '--date=format-local:%Y-%m-%d', '--', '자료/공고.json'])
      .toString().trim().split('\n').filter(Boolean).reverse().map((s) => s.split(' '));
    const 결과 = git(['cat-file', '--batch'], 판.map(([h]) => `${h}:자료/공고.json\n`).join(''));
    let 자리 = 0, 앞번호 = '', 앞글 = '';
    for (const [, 날] of 판) {
      const 줄끝 = 결과.indexOf(10, 자리);
      const 머리 = 결과.slice(자리, 줄끝).toString();
      자리 = 줄끝 + 1;
      const m = /^([0-9a-f]+) blob (\d+)$/.exec(머리);
      if (!m) continue;   // 그 판에 파일이 없음
      const 크기 = Number(m[2]);
      if (m[1] !== 앞번호) { 앞번호 = m[1]; 앞글 = 결과.slice(자리, 자리 + 크기).toString('utf8'); }
      담기(앞글, 날);
      자리 += 크기 + 1;
    }
  } catch (e) {
    console.log('  ⚠ 깃 기록을 읽지 못해 마감된 공고 페이지를 만들지 못했습니다: ' + String(e.message).split('\n')[0]);
    return [];
  }
  담기(fs.readFileSync(자료경로, 'utf8'), 오늘글);
  const 며칠 = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
  return [...마지막.values()]
    .filter(({ x, 본날 }) => /^\d{4}-\d\d-\d\d$/.test(x.deadline) && x.deadline < 오늘글 && 며칠(본날, x.deadline) <= 2
      && /^[A-Za-z0-9_-]+$/.test(x.id) && /^https?:\/\//.test(x.link || '') && x.title && x.org)
    .map(({ x }) => x);
};
