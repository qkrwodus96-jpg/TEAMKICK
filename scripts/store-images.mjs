// 스토어용 "깔끔한" 이미지 만들기 (2026-12-15)
// 원본 스크린샷(docs/store/screenshots)은 그대로 두고, 제목 문구 + 휴대폰 틀을 씌운 새 이미지를
// docs/store/clean/ 에 만든다. 글꼴은 저장소에 있는 Pretendard(SIL OFL 1.1)만 쓴다.
// 실행: node scripts/store-images.mjs   (Playwright Chromium 필요)
// 문구는 구글 메타데이터 정책에 맞춰 "최고·1위·무료 이벤트" 같은 표현을 쓰지 않는다.
import { createRequire } from "node:module";
import { readFileSync, mkdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
// playwright 는 이 컨테이너에 전역으로 깔려 있다(프로젝트 의존성 아님).
const { chromium } = createRequire(import.meta.url)("playwright");
const out = resolve(root, "docs/store/clean");
mkdirSync(out, { recursive: true });

const fontCss = readFileSync(resolve(root, "public/fonts/pretendard/pretendard.css"), "utf8")
  .replaceAll("url(/fonts/", `url(file://${root}/public/fonts/`);
const file = (p) => `file://${resolve(root, p)}`;

const shots = [
  ["1-home.png", "다음 경기와 투표를\n한눈에", "우리 팀 매치데이 홈"],
  ["2-schedule.png", "경기 만들고\n참석 투표까지", "월간 달력으로 팀 일정을 확인해요"],
  ["3-matching.png", "함께 뛸 상대 팀을\n찾아요", "시간·구장·지도로 모집글을 찾아요"],
  ["4-records.png", "경기가 쌓이면\n우리 팀 기록이 돼요", "승률·득점·출석을 기간별로"],
  ["5-my.png", "팀 초대부터\n내 선수 정보까지", "MY에서 팀과 내 기록을 관리해요"],
  ["6-chem.png", "누구와 뛸 때\n잘 맞을까요", "골·도움·승률로 보는 마이 케미", 130],
];

const base = `
${fontCss}
*{box-sizing:border-box;margin:0}
html,body{width:100%;height:100%}
body{font-family:'Pretendard Variable',sans-serif;letter-spacing:-.03em;-webkit-font-smoothing:antialiased}
`;

// skip: 원본 위쪽에서 잘라낼 픽셀(원본 1080 기준). 6-chem 은 위에 잘린 문장이 있어 130px 를 넘긴다.
function shotHtml(img, title, sub, skip = 0) {
  return `<style>${base}
body{width:1080px;height:1920px;overflow:hidden;position:relative;
  background:#123d2a;
  background-image:radial-gradient(ellipse 90% 55% at 85% 0%,#2a7a4ccc,transparent 70%),
    radial-gradient(ellipse 70% 40% at 0% 100%,#0b2a1c,transparent 70%)}
.stripes{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#ffffff06 0 90px,transparent 90px 180px)}
.text{position:absolute;left:96px;right:96px;top:150px}
h1{color:#fff;font-size:88px;font-weight:820;line-height:1.16;white-space:pre-line;letter-spacing:-.045em}
p{margin-top:30px;color:#c4ef75;font-size:40px;font-weight:600}
.phone{position:absolute;left:50%;top:660px;width:820px;transform:translateX(-50%);
  background:#050807;border-radius:84px;padding:22px;
  box-shadow:0 40px 90px #00000070,0 0 0 2px #ffffff1a inset}
.screen{border-radius:64px;overflow:hidden;height:1420px;background:#fff}
.screen img{display:block;width:100%}
</style>
<div class="stripes"></div>
<div class="text"><h1>${title}</h1><p>${sub}</p></div>
<div class="phone"><div class="screen"><img style="margin-top:${-skip * 776 / 1080}px" src="${file("docs/store/screenshots/" + img)}"></div></div>`;
}

const featureHtml = `<style>${base}
body{width:1024px;height:500px;overflow:hidden;position:relative;background:#123d2a;
  background-image:radial-gradient(ellipse 70% 90% at 90% 10%,#2a7a4ccc,transparent 70%)}
.stripes{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#ffffff07 0 64px,transparent 64px 128px)}
.left{position:absolute;left:72px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:22px;width:560px}
.brand{display:flex;align-items:center;gap:22px}
.brand img{width:104px;height:104px;border-radius:24px;box-shadow:0 12px 30px #00000055}
.brand strong{color:#fff;font-size:76px;font-weight:850;letter-spacing:-.05em}
.tag{color:#fff;font-size:34px;font-weight:700;line-height:1.3}
.chips{display:flex;gap:10px}
.chips span{background:#c4ef75;color:#173f2a;font-size:21px;font-weight:750;padding:9px 18px;border-radius:999px}
.phone{position:absolute;right:70px;top:58px;width:290px;background:#050807;border-radius:38px;padding:9px;
  transform:rotate(-6deg);box-shadow:0 30px 60px #00000070}
.screen{border-radius:30px;overflow:hidden;height:560px;background:#fff}
.screen img{display:block;width:100%}
</style>
<div class="stripes"></div>
<div class="left">
  <div class="brand"><img src="${file("docs/store/icon-512.png")}"><strong>팀킥</strong></div>
  <div class="tag">우리 팀 경기 일정·투표·기록을<br>한 곳에서</div>
  <div class="chips"><span>일정·투표</span><span>팀 매칭</span><span>선수 기록</span></div>
</div>
<div class="phone"><div class="screen"><img src="${file("docs/store/screenshots/1-home.png")}"></div></div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
async function render(html, w, h, name) {
  await page.setViewportSize({ width: w, height: h });
  // about:blank 에서는 file:// 이미지가 막히므로 임시 파일로 열어야 한다.
  const tmp = resolve(mkdtempSync(resolve(tmpdir(), "teamkick-store-")), "page.html");
  writeFileSync(tmp, `<!doctype html><meta charset="utf-8">${html}`);
  await page.goto(`file://${tmp}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(out, name), type: "png" });
  console.log("wrote", name);
}
for (const [img, title, sub, skip] of shots) await render(shotHtml(img, title, sub, skip), 1080, 1920, img);
await render(featureHtml, 1024, 500, "feature-graphic.png");
await browser.close();
