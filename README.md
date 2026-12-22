# 학마을 소극장

연극동아리 학마을이 무대, 도구, 조명을 3D로 미리 꾸며 보는 사이트예요. 설치할 것 없이 주소만 열면 휴대폰과 컴퓨터에서 돌아가요.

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

길이는 미터예요. 120cm는 `1.2`로 적어요. 색은 `'#8a5a35'`처럼 적어요.

1. GitHub에서 `public/settings.js`를 열고 연필 모양을 눌러요.
2. 숫자나 색만 바꿔요. 쉼표, 따옴표, 괄호는 그대로 두세요.
3. **Commit changes**를 눌러요. 이 저장소에 직접 저장할 권한이 없으면 GitHub가 고친 내용을 제안(Pull request)으로 보내게 해 줘요.
4. `main`에 합쳐지면 1~2분 뒤 사이트에 반영돼요.

사이트가 이상해지면 GitHub의 **Commits**에서 방금 바꾼 것을 되돌리면(Revert) 돼요.

이미 사이트를 쓰던 기기에는 전에 저장한 값이 남아 있어요. 새 치수를 보려면 설정에서 **초기화하기**를 눌러요.

## 파일 안내

- `public/settings.js`: 치수, 색 같은 값
- `public/app.js`: 3D 화면과 메뉴
- `public/style.css`, `public/index.html`: 화면 모양
- `public/people.js`: 배우 모델(직접 고치지 않아요)
- `public/brand/`: 로고
- `src/worker.js`: 의견과 배치 목록을 저장하는 작은 서버
- `wrangler.jsonc`: Cloudflare 설정

## Cloudflare에 연결하기 (처음 한 번)

1. [Cloudflare](https://dash.cloudflare.com)에 로그인하고 **Workers & Pages**를 열어요.
2. **Create application**을 누르고 **GitHub**를 골라 이 저장소를 선택해요.
3. 이름은 `hakmaeul` 그대로 둬요. `wrangler.jsonc`의 `name`과 다르면 배포가 안 돼요. Deploy command는 `npx wrangler deploy`, Build command는 비워 둬요.
4. **Save and Deploy**를 눌러요. 의견을 저장할 곳은 저절로 만들어져요.

그다음부터는 `main`이 바뀔 때마다 저절로 다시 배포돼요. 비밀번호 같은 비밀 값은 필요 없어요. 앞으로 생기더라도 이 저장소에는 절대 적지 마세요. 누구나 볼 수 있어요.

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
