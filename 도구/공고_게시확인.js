// 공고 페이지가 정식 사이트(artistcoach.kr)에 올라와 열리는지 확인한다. 인스타 카드뉴스 업로드 전에 쓴다.
//   node 도구/공고_게시확인.js <공고번호> [<공고번호> ...]        올라올 때까지 기다리며 확인 (최대 8분)
//   node 도구/공고_게시확인.js --once <공고번호> ...               한 번만 보고 바로 끝냄
// 종료코드 0 = 전부 열림, 1 = 아직 안 열린 공고가 있음(번호를 출력)
//
// 영감 규칙(2026-12-08): 홈페이지가 인스타그램 업로드보다 먼저여야 한다. 카드뉴스가 올라가기 전에
// 그 공고의 홈페이지 상세 페이지가 먼저 열려 있어야 한다.
//
// 승인 직후 홈페이지에 바로 올리는 방법 (PowerShell):
//   Start-ScheduledTask -TaskName Gonggo_Data_Publish
//   (Git Bash 에서는 /Run 이 경로로 바뀌어 안 되므로 PowerShell 로 부른다. 자료만 정식 사이트에 올리는 예약 작업을 지금 바로 한 번
//    돌린다. 올라가고 1~2분 뒤 페이지가 열린다.)

const 주소 = 'https://artistcoach.kr/notice/';
const 인자 = process.argv.slice(2);
const 한번만 = 인자.includes('--once');
const 번호들 = 인자.filter((a) => !a.startsWith('--'));
if (!번호들.length) { console.log('공고 번호를 하나 이상 알려 주세요. 예: node 도구/공고_게시확인.js 0052a4a0'); process.exit(2); }
if (번호들.some((n) => !/^[A-Za-z0-9_-]+$/.test(n))) { console.log('공고 번호 형식이 이상합니다.'); process.exit(2); }

const 열리나 = async (id) => {
  try {
    const r = await fetch(`${주소}${id}/?_=${Date.now()}`, { redirect: 'follow', headers: { 'cache-control': 'no-cache' } });
    if (r.status !== 200) return false;
    const t = await r.text();
    return t.includes('원문 보러 가기');   // 404 안내 페이지가 200으로 오는 경우를 거른다
  } catch (e) { return false; }
};

(async () => {
  const 끝시각 = Date.now() + 8 * 60 * 1000;
  let 남음 = [...번호들];
  for (;;) {
    const 결과 = await Promise.all(남음.map(async (id) => [id, await 열리나(id)]));
    남음 = 결과.filter(([, ok]) => !ok).map(([id]) => id);
    if (!남음.length) { console.log(`홈페이지에 모두 올라와 있습니다 (${번호들.length}건).`); process.exitCode = 0; return; }
    if (한번만 || Date.now() > 끝시각) break;
    console.log(`아직 안 열림 ${남음.length}건 — 15초 뒤 다시 확인...`);
    await new Promise((r) => setTimeout(r, 15000));
  }
  console.log(`홈페이지에 아직 안 올라온 공고: ${남음.join(', ')}`);
  console.log('원인 후보: 자료를 아직 안 올림 / 점검에 걸림(도구/자료올리기.log 확인) / 모음 사이트 링크라 가려짐 / 마감이 지남 / 올라간 직후라 반영 전');
  process.exitCode = 1;
})();
