// Firestore 보안 규칙 배포 스크립트
//
// 이 프로젝트에서는 `firebase deploy --only firestore:rules` 가 업로드 단계에서
// HTTP 400 으로 실패해서, Firebase Rules API 를 직접 호출해 배포한다.
// (요청에 X-Goog-User-Project 헤더를 붙이면 정상 동작한다.)
//
// 준비: `firebase login` 으로 Firebase CLI 에 로그인 (토큰을 그대로 빌려 씀)
//       토큰이 만료돼 있으면 `firebase projects:list` 를 실행해 자동으로 새로 받는다.
// 사용: node scripts/deploy-rules.js [rules 파일 경로]
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");

const root = path.join(__dirname, "..");
const rulesFile = process.argv[2] || path.join(root, "firestore.rules");
const project = JSON.parse(fs.readFileSync(path.join(root, ".firebaserc"), "utf8")).projects.default;

const cfgPath = path.join(os.homedir(), ".config", "configstore", "firebase-tools.json");
if (!fs.existsSync(cfgPath)) {
  console.error("Firebase CLI 로그인 정보가 없어요. 먼저 `firebase login` 을 실행해 주세요.");
  process.exit(1);
}
const readToken = () => JSON.parse(fs.readFileSync(cfgPath, "utf8")).tokens.access_token;

const P = `projects/${project}`;
const B = "https://firebaserules.googleapis.com/v1/";
const headers = {
  Authorization: "Bearer " + readToken(),
  "Content-Type": "application/json",
  "X-Goog-User-Project": project,
};
const source = { files: [{ name: "firestore.rules", content: fs.readFileSync(rulesFile, "utf8").replace(/\r\n/g, "\n") }] };

(async () => {
  // 1) 문법 검사
  let r = await fetch(B + P + ":test", { method: "POST", headers, body: JSON.stringify({ source }) });
  let test = await r.json();
  if (test.error && test.error.code === 401) {
    // 만료된 토큰: Firebase CLI 명령을 한 번 실행하면 CLI 가 토큰을 갱신해 저장한다.
    console.log("토큰을 새로 받는 중...");
    execSync("firebase projects:list", { stdio: "ignore", shell: true });
    headers.Authorization = "Bearer " + readToken();
    r = await fetch(B + P + ":test", { method: "POST", headers, body: JSON.stringify({ source }) });
    test = await r.json();
  }
  if (test.error) { console.error("검사 실패:", JSON.stringify(test.error)); process.exit(1); }
  if (test.issues && test.issues.length) { console.error("규칙 오류:", JSON.stringify(test.issues, null, 2)); process.exit(1); }

  // 2) 규칙 세트 업로드
  r = await fetch(B + P + "/rulesets", { method: "POST", headers, body: JSON.stringify({ source }) });
  const ruleset = await r.json();
  if (!ruleset.name) {
    console.error("업로드 실패:", JSON.stringify(ruleset));
    process.exit(1);
  }

  // 3) Firestore 에 적용 (기본 데이터베이스)
  r = await fetch(B + P + "/releases/cloud.firestore", {
    method: "PATCH", headers,
    body: JSON.stringify({ release: { name: P + "/releases/cloud.firestore", rulesetName: ruleset.name } }),
  });
  const release = await r.json();
  if (!release.rulesetName) { console.error("적용 실패:", JSON.stringify(release)); process.exit(1); }
  console.log("규칙을 적용했어요:", release.rulesetName);
})();
