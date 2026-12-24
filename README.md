# 학마을

연극동아리 학마을의 홈페이지예요. 공연 연보와 카페 바로가기가 있고, 무대, 도구, 조명을 3D로 미리 꾸며 보는 시뮬레이션이 들어 있어요. 설치할 것 없이 주소만 열면 휴대폰과 컴퓨터에서 돌아가요.

**사이트: https://hakmaeul.pages.dev**

| 주소 | 화면 |
| --- | --- |
| `/` | 메인 홈페이지 |
| `/shows` | 공연 연보 |
| `/library` | 연극 자료(연극 관련 학마을 자료 모음) |
| `/stage` | 무대 시뮬레이션 |

> 화면 속 밝기와 색은 실제와 다를 수 있어요. 벽 고정과 조명 설치는 선생님이나 극장 담당자와 꼭 확인하세요.

## 공연 연보에 공연을 더하고 싶을 때

[`public/shows.js`](public/shows.js)에서 정기공연, 총동문회 정기공연, 총동문회 기획공연 중 맞는 묶음의 맨 아래에 한 줄을 더해요.

```js
['2026.06', '89회', '제목', '아무개 작, 아무개 연출'],
```

사이트에서는 최신순으로 보이고, 메인 홈페이지에는 가장 최근 공연이 저절로 나와요.

## 연극 자료에 자료를 더하고 싶을 때

[`public/library.html`](public/library.html)에서 두 곳에 더해요.

1. `<nav id="items">` 안에 `<a href="#sound">자료 이름</a>`처럼 항목을 하나 더해요.
2. `<section class="lib wrap" id="light">` 한 묶음을 복사해 그 아래에 붙이고, `id`를 1번에서 적은 이름(`sound`)으로 바꾼 뒤 카드 그림을 바꿔요.

항목이 둘이 되면 위쪽에서 골라 볼 수 있게 저절로 바뀌어요.

## 치수나 색을 고치고 싶을 때

고칠 만한 값은 모두 **[`public/settings.js`](public/settings.js)** 한 파일에 있어요.

| 고치고 싶은 것 | 찾을 이름 |
| --- | --- |
| 물건 이름, 크기, 색 | `KINDS` |
| 배우 옷 색 조합, 키, 최대 인원 | `WEAR`, `TALL`, `MAXCAST` |
| 무대와 벽 치수, 벽과 바닥 색 | `PLAN` |
| 객석 의자 색, 조명 바튼 위치 | `SEATS`, `BARS` |
| 조명 기기, 젤라틴 색, 처음 장면 | `GEAR`, `GELS`, `SCENES` |
| 렌즈 번짐과 빛줄기 세기, 빛줄기가 보이는 조명 종류 | `HAZE` |
| 그림자가 흐려지는 정도(렌즈 크기) | `LENS` |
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
  - `haze.js`: 렌즈 번짐, 엘립과 소파의 빛줄기
  - `shadow.js`: 실제 같은 그림자
  - `things.js`, `cast.js`: 물건과 배우, 대형
  - `theater.js`: 극장 모형
  - `view.js`: 화면, 시점, 캡처
  - `panels.js`, `ui.js`, `app.js`: 메뉴와 버튼
  - `share.js`: 의견, 배치 코드와 공유 목록
  - `files.js`: 맨 위의 저장 버튼과 공유 버튼이 여는 창
  - `core.js`, `kit.js`: 여러 파일이 함께 쓰는 것
- `public/stage.html`, `public/style.css`: 시뮬레이션 화면 모양
- `public/index.html`, `public/home.js`: 메인 홈페이지
- `public/shows.html`, `public/showlist.js`, `public/shows.js`: 공연 연보(목록은 `shows.js`)
- `public/library.html`, `public/library.js`: 연극 자료. 카드 그림은 `public/cards/`에 있고 `-s`가 붙은 것은 목록용 작은 그림
- `public/home.css`: 메인 홈페이지와 공연 연보의 화면 모양
- `public/people.js`: 배우 모델(직접 고치지 않아요)
- `public/brand/`: 로고
- `src/worker.js`: 의견과 배치 목록을 저장하는 작은 서버
- `src/removed.js`: 방명록에서 지울 글 번호
- `functions/`: 사이트에서 그 서버로 이어 주는 코드
- `wrangler.jsonc`: Cloudflare 설정

## Cloudflare에 연결하기 (처음 한 번)

저장을 맡는 **Worker**와 화면을 보여 주는 **Pages**, 두 가지를 만들어요. 이름은 둘 다 `hakmaeul`이에요.

1. [Cloudflare](https://dash.cloudflare.com)의 **Workers & Pages**에서 **Create application** → **GitHub** → 이 저장소를 고르고 **Save and Deploy**를 눌러요. 의견을 저장할 곳은 저절로 만들어져요.
2. 다시 **Create application**을 누르고, 맨 아래 Pages로 가는 링크 → **Import an existing Git repository** → 이 저장소를 골라요. Build output directory에 `public`만 적고 **Save and Deploy**를 눌러요.
3. Pages 프로젝트의 **Settings → Bindings → Add → Service binding**에서 이름은 `SERVER`, 서비스는 `hakmaeul`로 저장해요. **Deployments**에서 맨 위 배포를 **Retry deployment**로 다시 돌려요.

그다음부터는 `main`이 바뀔 때마다 저절로 다시 배포돼요. **Worker를 지우면 의견과 배치 목록도 사라져요.** 비밀번호 같은 비밀 값은 필요 없어요. 앞으로 생기더라도 이 저장소에는 절대 적지 마세요. 누구나 볼 수 있어요.

## 방명록 글이나 배치를 지우기

방명록 글은 누구나 남기고 모두가 볼 수 있지만, 사이트에서는 아무도 지울 수 없어요. 이 저장소에서만 지워요.

1. https://hakmaeul.pages.dev/api/notes 를 열어 지울 글의 번호(`i` 뒤의 긴 값)를 복사해요.
2. `src/removed.js`의 대괄호 안에 `'번호',`처럼 한 줄로 적고 `main`에 올려요. 저장소는 누구나 볼 수 있으니 이름이나 글 내용은 적지 마세요.
3. 1~2분 뒤 배포되면 저장 공간에서 지워져요. **되살릴 수 없어요.** 지워진 다음에는 적은 줄을 빼도 돼요.

공유한 배치는 올린 기기에서 지울 수 있어요. 다른 사람이 올린 배치를 지워야 하면 Cloudflare의 **Durable Objects**에서 `hakmaeul`의 `Store` → **Data Studio**를 열고, 이름(name)에 `main`을 적은 뒤 **Query**에서 지워요.

```sql
SELECT i, n FROM plans;
DELETE FROM plans WHERE i = '여기에 i 값';
```

도배를 막으려고 한 인터넷 주소에서 10분에 의견 20개, 배치 15개까지만 받아요. 인터넷 주소는 그대로 저장하지 않고 알아볼 수 없게 바꾼 값만 하루쯤 둬요. 제한은 `src/worker.js`의 `LIMIT`에서 바꿔요.

## 내 컴퓨터에서 열어 보기

[Node.js](https://nodejs.org)를 설치한 뒤:

```
npm install
npm run dev
```

## 가져다 쓴 것

[THIRD_PARTY.md](THIRD_PARTY.md)에 적어 두었어요. 학마을 로고는 학마을의 것이에요.
