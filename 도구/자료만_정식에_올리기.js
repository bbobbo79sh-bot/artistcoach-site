// 조사 봇이 만든 공고 자료만 정식 사이트(main)에 올린다. 사이트 코드·다른 파일은 절대 올리지 않는다.
//   node 도구/자료만_정식에_올리기.js          올리기
//   node 도구/자료만_정식에_올리기.js --dry    올리지 않고 무엇이 올라갈지만 본다
//
// 왜 필요한가 (2026-12-08): 조사 봇 갱신이 스테이징(redesign-blue)에만 쌓여 정식 사이트가 12일 전 자료를 쓰는 바람에
// 마감 지난 공고만 빠져 공고가 139건으로 줄어 보였다. 영감 결정 "자료만 자동으로 올리기".
//
// 안전장치
//  1) 올라가는 파일은 자료/공고.json, 자료/추천.json, 자료/추천/ 안의 파일뿐. 그 밖의 파일이 끼면 중단한다.
//  2) 올리기 전에 점검.js 를 돌린다 (빈 파일·반토막·필수 칸 누락이면 중단). 비교 기준은 지금 정식 사이트에 올라가 있는 자료다.
//  3) 사이트 작업 폴더는 건드리지 않고, 별도 작업 폴더(datapub-worktree)에서 main 을 받아 그 위에 얹는다.
//  4) 달라진 것이 없으면 아무것도 올리지 않는다.
// 결과는 도구/자료올리기.log 에 남는다.

const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const 뿌리 = path.join(__dirname, '..');                       // 사이트 폴더 (조사 봇이 자료를 내보내는 곳)
const 작업 = path.join(뿌리, '..', 'datapub-worktree');         // main 을 받아 놓는 별도 폴더
const 로그경로 = path.join(__dirname, '자료올리기.log');
const 시험 = process.argv.includes('--dry');
const 허용 = (p) => p === '자료/공고.json' || p === '자료/추천.json' || p.startsWith('자료/추천/');

const 기록 = (m) => {
  const 줄 = `[${new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' })}] ${m}`;
  console.log(줄);
  try { fs.appendFileSync(로그경로, 줄 + '\n'); } catch (e) { /* 로그 실패는 무시 */ }
};
const git = (cwd, ...a) => execFileSync('git', ['-c', 'core.quotepath=false', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const 끝 = (코드, m) => { 기록(m); process.exit(코드); };

try {
  // 1) 별도 작업 폴더 준비 → main 최신으로
  git(뿌리, 'fetch', '-q', 'origin');
  if (!fs.existsSync(path.join(작업, '.git'))) git(뿌리, 'worktree', 'add', '--detach', 작업, 'origin/main');
  git(작업, 'checkout', '-q', '--detach', '-f', 'origin/main');
  git(작업, 'clean', '-fdq');

  // 2) 조사 봇이 내보낸 자료를 얹기 (공고.json, 추천.json, 추천 이미지 폴더)
  const 원 = (p) => path.join(뿌리, '자료', p);
  const 대 = (p) => path.join(작업, '자료', p);
  if (!fs.existsSync(원('공고.json'))) 끝(1, '사이트 폴더에 자료/공고.json 이 없어 올리지 않습니다.');
  fs.copyFileSync(원('공고.json'), 대('공고.json'));
  if (fs.existsSync(원('추천.json'))) fs.copyFileSync(원('추천.json'), 대('추천.json'));
  if (fs.existsSync(원('추천'))) {
    fs.mkdirSync(대('추천'), { recursive: true });
    const 새이름 = new Set(fs.readdirSync(원('추천')));
    for (const f of fs.readdirSync(대('추천'))) if (!새이름.has(f)) fs.rmSync(path.join(대('추천'), f));
    for (const f of 새이름) fs.copyFileSync(path.join(원('추천'), f), path.join(대('추천'), f));
  }

  // 3) 점검 (기준 = 지금 정식 사이트 자료)
  const 점 = spawnSync('node', ['도구/점검.js'], { cwd: 작업, encoding: 'utf8' });
  if (점.status !== 0) 끝(1, '점검에 걸려 올리지 않았습니다.\n' + (점.stdout || '') + (점.stderr || ''));

  // 4) 올라갈 파일이 허용 목록 안인지 확인
  git(작업, 'add', '-A', '--', '자료');
  const 바뀐 = git(작업, 'diff', '--cached', '--name-only').split('\n').filter(Boolean);
  if (!바뀐.length) 끝(0, '공고 자료가 달라진 것이 없어 올리지 않습니다.');
  const 이상 = 바뀐.filter((p) => !허용(p));
  if (이상.length) { git(작업, 'reset', '-q'); 끝(1, '허용되지 않은 파일이 끼어 중단했습니다: ' + 이상.join(', ')); }

  const 건수 = JSON.parse(fs.readFileSync(대('공고.json'), 'utf8')).length;
  if (시험) { git(작업, 'reset', '-q'); 끝(0, `[시험] 올리면 바뀔 파일 ${바뀐.length}개 (${바뀐.slice(0, 4).join(', ')}${바뀐.length > 4 ? ' …' : ''}), 공고 ${건수}건. 올리지는 않았습니다.`); }

  // 5) 올리기
  git(작업, '-c', 'user.name=조사 봇 자동 올리기', '-c', 'user.email=bbobbo79sh@gmail.com', 'commit', '-q', '-m', `공고 자료 자동 갱신 (자료만, ${건수}건)`);
  git(작업, 'push', '-q', 'origin', 'HEAD:main');
  끝(0, `올렸습니다: 파일 ${바뀐.length}개, 공고 ${건수}건. 1~2분 뒤 사이트에 반영됩니다.`);
} catch (e) {
  끝(1, '실패: ' + String(e.stderr || e.message || e).slice(0, 600));
}
