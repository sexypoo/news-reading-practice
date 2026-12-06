# 뉴스 읽기 연습

같은 사건이 매체에 따라 어떻게 다르게 보도되는지 직접 해 보며 익히는 웹앱 네 개입니다. 해외 서비스 Ground News에서 출발해, 한국 정치 뉴스와 한국 언론사에 맞게 다시 설계했습니다. 네 앱은 언론사 성향 기준과 디자인을 함께 씁니다.

| 폴더 | 앱 | 무엇을 하나 |
|---|---|---|
| [`01-framing-game`](01-framing-game) | 프레이밍 게임 | 같은 사건을 다룬 실제 헤드라인 두 개를 보고, 어느 매체의 제목인지와 어떤 단어가 결론을 바꾸는지 찾습니다. |
| [`02-coverage-compare`](02-coverage-compare) | 보도 비교 | 언론사 RSS를 모아 사건별로 묶고, 어떤 성향의 매체가 보도했고 어디가 보도하지 않았는지 보여 줍니다. |
| [`03-news-diet`](03-news-diet) | 뉴스 식단 | 내가 자주 보는 매체를 고르면 내 뉴스 소비가 어느 쪽에 몰려 있는지 진단합니다. |
| [`04-filter-bubble`](04-filter-bubble) | 필터버블 | 가상의 영상 피드에서 클릭을 이어 갈 때 추천이 한쪽으로 좁혀지는 과정을 체험합니다. |

각 앱의 문제 정의, 설계 결정, 데이터 출처, 테스트는 폴더 안의 README에 있습니다.

## 공통 기준

- [`shared/DECISIONS.md`](shared/DECISIONS.md): 네 앱이 함께 지키는 규칙. 데이터, 공정성, 언론사 성향 분류 방법.
- [`shared/outlets.json`](shared/outlets.json): 언론사 성향 분류의 단일 원본. 세 앱(01, 02, 03)이 이 파일을 복사해서 씁니다. 고칠 때는 이 파일을 고치고 세 앱에 다시 복사합니다.
- [`shared/design/DESIGN.md`](shared/design/DESIGN.md)와 [`shared/tokens.css`](shared/tokens.css): 디자인 기준과 색, 글자, 여백 값.

성향 분류는 진보, 중도, 보수의 세 단계입니다. 신문, 통신, 인터넷 매체는 빅카인즈 × 언더스코어 전문가 설문(2021–22)을, 방송은 한국갤럽 「한국인이 즐겨보는 뉴스 채널」 최신 차수의 시청자 구성을 따릅니다. 출처가 없는 매체는 분류하지 않습니다.

## 로컬에서 실행

Node.js 22가 필요합니다. 앱마다 따로 설치하고 실행합니다.

```bash
cd 01-framing-game
npm install
npm run dev
```

`npm test`, `npm run lint`, `npm run build`도 앱 폴더 안에서 실행합니다.

## 배포 (Vercel)

앱 하나에 Vercel 프로젝트 하나를 만듭니다. 네 프로젝트 모두 같은 GitHub 저장소를 연결하고, 프로젝트마다 **Root Directory**를 앱 폴더(`01-framing-game` 등)로 지정합니다. 나머지 설정은 Vite 기본값을 그대로 씁니다.

- 각 앱의 `vercel.json`에 있는 `ignoreCommand`가 그 폴더에 바뀐 것이 없는 커밋에서는 빌드를 건너뜁니다.
- `02-coverage-compare`에는 서버 함수 `api/events.ts`가 함께 배포됩니다. 환경 변수는 필요 없습니다.
- 배포 주소가 정해지면 각 앱의 시리즈 내비게이션 주소(01은 `src/apps.ts`, 02와 04는 `src/series.ts`, 03은 `src/lib/series.ts`)와 `index.html`의 `og:image`를 절대 주소로 채웁니다.

## 데이터 자동 수집

[`.github/workflows/collect.yml`](.github/workflows/collect.yml)이 하루 두 번(07:10, 19:10 KST) 보도 비교 앱의 RSS를 모으고, 바뀐 데이터가 있을 때만 커밋합니다. GitHub 저장소의 Settings > Actions > General > Workflow permissions를 "Read and write permissions"로 바꿔야 커밋할 수 있습니다.

## 라이선스

코드는 MIT 라이선스입니다. 기사 제목과 인용한 조사 수치의 권리는 각 언론사와 조사 기관에 있습니다. 자세한 내용은 [`LICENSE`](LICENSE)를 보세요.
