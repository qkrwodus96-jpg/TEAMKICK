# 팀킥 App Store 등록 자료 (2026-12-15 초안)

아이폰 앱은 팀킥 웹(https://teamkick.co.kr)을 띄우고, 아래 탭·공유·오프라인 화면 등은 아이폰 기본 기능으로 만든 앱이다(`ios/`).
웹을 고치면 앱을 다시 올리지 않아도 바뀐다. 앱 자체(탭·아이콘·권한 문구 등)를 바꿀 때만 **iOS TestFlight** 를 다시 돌린다.

맥은 필요 없다. 빌드·서명·업로드는 GitHub 의 맥 기계가 한다(`.github/workflows/ios-build.yml`, `ios-release.yml`).

## 1. 앱 기본 정보

| 항목 | 값 |
|---|---|
| 번들 ID | `kr.co.teamkick` (안드로이드 패키지와 같게) |
| 앱 이름 | 팀킥 |
| 부제(30자) | 우리 팀 일정·투표·기록을 한 곳에서 |
| 기본 언어 | 한국어 |
| 카테고리 | 스포츠(기본) · 소셜 네트워킹(보조, 선택) |
| 가격 | 무료 · 앱 내 구입 없음 |
| 개인정보처리방침 URL | https://teamkick.co.kr/privacy |
| 지원 URL | https://teamkick.co.kr (앱 안 고객센터·help@teamkick.co.kr 안내) |
| 마케팅 URL | https://teamkick.co.kr |
| 저작권 | 2026 팀킥 |
| 최소 iOS | 16.0 · 아이폰 전용(세로) |

## 2. 애플 가입 승인 뒤 사장님이 할 일 (순서대로)

1. **팀 ID 알려주기** — https://developer.apple.com/account → 멤버십 세부 정보 → 팀 ID(10자리). 공개값이라 Claude 에게 보내도 된다.
2. **앱 만들기** — https://appstoreconnect.apple.com → 앱 → ＋ → 신규 앱
   - 플랫폼 iOS · 이름 `팀킥` · 기본 언어 한국어 · 번들 ID `kr.co.teamkick` · SKU `teamkick-ios` · 사용자 액세스 전체
   - 번들 ID 목록에 없으면: https://developer.apple.com/account/resources/identifiers → ＋ → App IDs → App → 설명 `TeamKick`, Bundle ID(명시적) `kr.co.teamkick` → 등록 후 다시.
3. **API 키 만들기** — App Store Connect → 사용자 및 액세스 → 통합(Integrations) → App Store Connect API → 팀 키 → ＋
   - 이름 `GitHub TestFlight` · 액세스 **관리자(Admin)** — 자동 서명이 배포 인증서를 만들려면 관리자 권한이 필요하다.
   - **AuthKey_XXXX.p8 은 한 번만 내려받을 수 있다.** 잘 보관하고 Claude 에게 보내지 않는다.
   - 같은 화면의 **키 ID** 와 맨 위 **Issuer ID** 를 적어 둔다.
4. **GitHub 에 넣기** — https://github.com/qkrwodus96-jpg/TEAMKICK/settings/secrets/actions → New repository secret 을 4번
   | Name | Secret |
   |---|---|
   | `APPLE_TEAM_ID` | 팀 ID |
   | `APP_STORE_CONNECT_KEY_ID` | 키 ID |
   | `APP_STORE_CONNECT_ISSUER_ID` | Issuer ID |
   | `APP_STORE_CONNECT_KEY` | .p8 파일을 메모장으로 열어 **전체**(BEGIN 줄부터 END 줄까지) |
5. **Claude 가 Actions → iOS TestFlight 실행** → 10~30분 뒤 App Store Connect → TestFlight 에 빌드가 보인다.
6. **TestFlight 테스터** — TestFlight → 내부 테스트(본인) 또는 외부 테스트(팀원 이메일, 최대 10,000명). 외부는 첫 빌드만 간단한 베타 심사가 있다.
   - 아이폰이 없으면 아이폰 쓰는 팀원에게 TestFlight 초대를 보내 확인을 부탁한다.
7. 아래 3~6장을 채우고 **심사 제출**.

Apple 로그인 켜기(별도): `APPLE_SERVICE_ID`·`APPLE_TEAM_ID`·`APPLE_KEY_ID`·`APPLE_PRIVATE_KEY` 를 Cloudflare 에 넣는다(HANDOFF 65 참고).
카카오·네이버 등 소셜 로그인이 있는 앱은 **Apple 로그인도 함께** 있어야 심사를 통과한다(가이드라인 4.8).

## 3. 스토어 문구

**프로모션 텍스트(170자, 심사 없이 수정 가능)**

> 단톡방에 흩어지던 경기 일정·참석 투표·기록을 한 곳에. 우리 팀 매치데이를 팀킥으로 시작하세요.

**설명**

> 팀킥은 동네 축구·풋살팀을 위한 팀 관리 앱이에요. 단톡방에 흩어지던 일정·투표·기록을 한 곳에 모아요.
>
> ■ 경기 일정과 참여 투표
> - 경기를 만들면 팀원에게 알림이 가고, 참석·불참을 바로 투표해요.
> - 투표 마감, 경기 날씨까지 한 화면에서 확인해요.
>
> ■ 팀 매칭과 용병 모집
> - 상대 팀을 찾는 모집글을 올리거나 다른 팀 모집에 매칭을 신청해요.
> - 부족한 인원은 포지션별로 용병을 모집하고, 팀킥 대화로만 연락해요(연락처 비공개).
>
> ■ 선수 기록과 랭킹
> - 골·어시스트·출석·MVP 투표가 쌓여 시즌 기록과 팀 내 순위가 돼요.
>
> ■ 팀 운영 도구
> - 공지, 회비 장부, 라인업(포메이션), 자체전 팀 나누기, 선수 명단·경기 포스터 공유 이미지.
> - 팀 채팅과 경기 상대와의 대화방.
>
> ■ 안전하게
> - 사람·팀 차단과 신고, 운영자 확인과 조치.
> - 만 14세 이상만 가입할 수 있어요.
>
> 문의: 앱 안 MY → 고객센터 → 1:1 문의 / help@teamkick.co.kr

**키워드(100바이트 이내, 쉼표로, 띄어쓰기 없이)** — 앱 이름·카테고리에 이미 있는 단어는 뺀다.

> 축구,풋살,조기축구,동호회,팀관리,경기일정,참석투표,용병,매칭,기록,회비,라인업

**스크린샷**: 6.9형(1320×2868) 또는 6.5형(1284×2778) 아이폰 화면 3~10장. iOS 빌드의 시뮬레이터에서 샘플 팀 화면으로 찍어 만든다(Claude). 실제 이용자 정보는 넣지 않는다.

## 3-1. 화면 사진(6.9형, 1320×2868)

`docs/store/ios-screens/1-home.jpg` ~ `5-team.jpg` (홈·일정·매칭·기록·MY, 샘플 팀 화면, 2026-12-15).
App Store Connect → 앱 → iOS 앱 1.0 → **iPhone 6.9형 디스플레이** 칸에 5장을 순서대로 끌어 넣는다.
다시 찍기: GitHub → Actions → **iOS screenshots** → Run workflow (원본 PNG 는 그 실행의 Artifacts).

## 4. 앱 개인정보(App Store Connect → 앱 개인정보)

처리방침(https://teamkick.co.kr/privacy)과 Play 데이터 보안(README 3장)과 같은 내용으로 고른다. **추적(Tracking): 아니요.** 광고 없음.

| 애플 항목 | 수집 | 사용자에 연결 | 추적 | 목적 |
|---|---|---|---|---|
| 연락처 정보 → 이름 | 예 | 예 | 아니요 | 앱 기능 |
| 연락처 정보 → 이메일 주소 | 예(이메일 가입·문의) | 예 | 아니요 | 앱 기능 |
| 사용자 콘텐츠 → 사진 또는 비디오 | 예(선택) | 예 | 아니요 | 앱 기능 |
| 사용자 콘텐츠 → 기타 사용자 콘텐츠(경기·기록·공지·문의·신고 등) | 예 | 예 | 아니요 | 앱 기능 |
| 사용자 콘텐츠 → 이메일 또는 문자 메시지 아님 / **기타**: 팀·경기 대화 | 예(선택) | 예 | 아니요 | 앱 기능 |
| 식별자 → 사용자 ID | 예 | 예 | 아니요 | 앱 기능 |
| 금융 정보 → 기타 금융 정보(팀 회비 계좌·송금 아이디) | 예(선택, 운영진) | 예 | 아니요 | 앱 기능 |
| 사용 데이터 → 제품 상호작용(마지막 접속 날짜 등) | 예 | 예 | 아니요 | 분석 |
| 위치 | 아니요 | — | — | 기기 위치를 읽지 않는다 |
| 진단 | 아니요 | — | — | 충돌 수집 도구 없음 |

## 5. 연령 등급 설문

- 사용자 생성 콘텐츠·이용자 간 소통: **예**(팀·경기 대화) — 차단·신고·운영자 조치 있음
- 무제한 웹 접근: **아니요** (팀킥만 열고, 바깥 링크는 사파리 창으로 따로 연다)
- 폭력·성적·도박·약물·공포 등: 모두 **없음**
- 예상 결과: 12+ 또는 13+ 근처(애플 새 등급 기준). 가입은 만 14세 이상.

## 6. 심사 메모(App Review Information → 메모)

```
TeamKick is a team management app for amateur football/futsal teams in Korea
(match schedule, attendance voting, match records, opponent matching, team chat).

Native iOS features in this build:
- Native UITabBar navigation (Home / Schedule / Matching / Records / MY) with badge counts
- Native share sheet for match posters and roster images (UIActivityViewController)
- Pull-to-refresh, offline screen with retry, external links in SFSafariViewController
- Social login (Kakao / Naver / Google / Apple) runs in ASWebAuthenticationSession, not inside the web view
- Sign in with Apple is offered alongside Kakao / Naver / Google / email login (Guideline 4.8)

Demo account (full access, member of a sample team):
  Email: <심사용 계정 이메일>
  Password: <App Store Connect 의 비밀번호 칸에만 입력>
Without logging in, tap "샘플 팀 둘러보기" to see the main screens with sample data.

Account deletion: profile icon (top right) → 회원 탈퇴 (also https://teamkick.co.kr/delete-account)
User-generated content: users can block and report users/teams; reports are reviewed by the operator.
Contact: help@teamkick.co.kr
```

심사용 계정은 안드로이드와 같은 방법으로 만든다(README 5장: Email signup switch on → 가입 → **off**).
**비밀번호는 App Store Connect 의 "로그인 정보" 칸에만 넣고, 채팅·저장소에 쓰지 않는다.**

## 7. 아직 남은 것(T113 2단계)

- 유니버설 링크(팀킥 주소를 누르면 앱으로 열기): 팀 ID 를 받으면 `apple-app-site-association` 추가
- 소셜 로그인 실제 확인: 코드는 있음(2026-12-15). 앱이 로그인 버튼을 가로채 애플 시스템 로그인 창으로 열고,
  서버가 2분짜리 일회용 넘김 코드를 `teamkick://auth` 로 돌려주면 앱 화면이 `/api/handoff` 로 이어받는다
  (`lib/handoff.ts`, `ios/TeamKick/WebViewController.swift`). 서버 쪽은 테스트로 확인, **기기에서의 실제 로그인은 미검증**
  (TestFlight 첫 빌드에서 카카오·네이버·구글·Apple 을 한 번씩 눌러 확인).
- 구글로 가입한 사람의 **앱 안 탈퇴**: 탈퇴 확인을 위해 구글에 다시 다녀오는 단계가 앱 속 화면에서는 막힌다.
  그 사람은 https://teamkick.co.kr/delete-account 에서 탈퇴한다(카카오·네이버·Apple·이메일은 앱 안에서 된다).
  심사용 계정은 이메일 계정이라 영향 없음.
- 아이폰 푸시 알림(APNs), 홈 화면 위젯
