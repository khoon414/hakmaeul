# 학마을 소극장

연극동아리 학마을이 무대, 도구, 조명을 3D로 미리 꾸며 보는 사이트예요. 설치할 것 없이 주소만 열면 휴대폰과 컴퓨터에서 돌아가요.

**사이트: https://hakmaeul.pages.dev**

> 화면 속 밝기와 색은 실제와 다를 수 있어요. 벽 고정과 조명 설치는 선생님이나 극장 담당자와 꼭 확인하세요.

## 치수나 색을 고치고 싶을 때

고칠 만한 값은 모두 **[`public/settings.js`](public/settings.js)** 한 파일에 있어요.

| 고치고 싶은 것 | 찾을 이름 |
| --- | --- |
| 물건 이름, 크기, 색 | `KINDS` |
| 배우 옷 색 조합, 키, 최대 인원 | `WEAR`, `TALL`, `MAXCAST` |
| 무대와 벽 치수, 벽과 바닥 색 | `PLAN` |
| 객석 의자 색, 조명 바튼 위치 | `SEATS`, `BARS` |
| 조명 기기, 젤라틴 색, 처음 장면 | `GEAR`, `GELS`, `SCENES` |
| 화면을 끌어서 돌리는 빠르기 | `TURN` |

길이는 미터예요. 120cm는 `1.2`로 적어요. 색은 `'#8a5a35'`처럼 적어요.

1. GitHub에서 `public/settings.js`를 열고 연필 모양을 눌러요.
2. 숫자나 색만 바꿔요. 쉼표, 따옴표, 괄호는 그대로 두세요.
3. **Commit changes**를 눌러요. 이 저장소에 직접 저장할 권한이 없으면 GitHub가 고친 내용을 제안(Pull request)으로 보내게 해 줘요.
4. `main`에 합쳐지면 1~2분 뒤 사이트에 반영돼요.

사이트가 이상해지면 GitHub의 **Commits**에서 방금 바꾼 것을 되돌리면(Revert) 돼요.

이미 사이트를 쓰던 기기에는 전에 저장한 값이 남아 있어요. 새 치수를 보려면 설정에서 **초기화하기**를 눌러요.

## 파일 안내

- `public/settings.js`: 치수, 색 같은 값
- 기능을 고칠 때 볼 파일(`public/` 안)
  - `lights.js`, `lamppanel.js`: 조명과 디머
  - `things.js`, `cast.js`: 물건과 배우, 대형
  - `theater.js`: 극장 모형
  - `view.js`: 화면, 시점, 캡처
  - `panels.js`, `ui.js`, `app.js`: 메뉴와 버튼
  - `share.js`: 의견, 배치 나누기
  - `core.js`, `kit.js`: 여러 파일이 함께 쓰는 것
- `public/style.css`, `public/index.html`: 화면 모양
- `public/people.js`: 배우 모델(직접 고치지 않아요)
- `public/brand/`: 로고
- `src/worker.js`: 의견과 배치 목록을 저장하는 작은 서버
- `functions/`: 사이트에서 그 서버로 이어 주는 코드
- `wrangler.jsonc`: Cloudflare 설정

## Cloudflare에 연결하기 (처음 한 번)

저장을 맡는 **Worker**와 화면을 보여 주는 **Pages**, 두 가지를 만들어요. 이름은 둘 다 `hakmaeul`이에요.

1. [Cloudflare](https://dash.cloudflare.com)의 **Workers & Pages**에서 **Create application** → **GitHub** → 이 저장소를 고르고 **Save and Deploy**를 눌러요. 의견을 저장할 곳은 저절로 만들어져요.
2. 다시 **Create application**을 누르고, 맨 아래 Pages로 가는 링크 → **Import an existing Git repository** → 이 저장소를 골라요. Build output directory에 `public`만 적고 **Save and Deploy**를 눌러요.
3. Pages 프로젝트의 **Settings → Bindings → Add → Service binding**에서 이름은 `SERVER`, 서비스는 `hakmaeul`로 저장해요. **Deployments**에서 맨 위 배포를 **Retry deployment**로 다시 돌려요.

그다음부터는 `main`이 바뀔 때마다 저절로 다시 배포돼요. **Worker를 지우면 의견과 배치 목록도 사라져요.** 비밀번호 같은 비밀 값은 필요 없어요. 앞으로 생기더라도 이 저장소에는 절대 적지 마세요. 누구나 볼 수 있어요.

## 부적절한 의견이나 배치를 지우기

의견은 누구나 남기고 모두가 볼 수 있어요. 사이트에서는 글을 남긴 기기에서만 지울 수 있고, 관리하는 사람은 Cloudflare에서 직접 지워요.

1. Cloudflare의 **Durable Objects**에서 `hakmaeul`의 `Store`를 열고 **Data Studio**를 눌러요.
2. 이름(name) 칸에 `main`을 적고 열어요.
3. **Query**에서 아래처럼 글을 찾고, 지울 글의 `i` 값을 넣어 지워요.

```sql
SELECT i, n, m FROM notes ORDER BY t DESC LIMIT 50;
DELETE FROM notes WHERE i = '여기에 i 값';
```

공유한 배치는 `notes` 대신 `plans`를 쓰고, 목록은 `SELECT i, n FROM plans;`로 봐요.

도배를 막으려고 한 인터넷 주소에서 10분에 의견 20개, 배치 15개까지만 받아요. 인터넷 주소는 그대로 저장하지 않고 알아볼 수 없게 바꾼 값만 하루쯤 둬요. 제한은 `src/worker.js`의 `LIMIT`에서 바꿔요.

## 내 컴퓨터에서 열어 보기

[Node.js](https://nodejs.org)를 설치한 뒤:

```
npm install
npm run dev
```

## 가져다 쓴 것

[THIRD_PARTY.md](THIRD_PARTY.md)에 적어 두었어요. 학마을 로고는 학마을의 것이에요.
