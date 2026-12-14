# 사유일기

읽고, 기록하고, 사유하는 개인 공간. 아이폰 우선 웹앱(PWA).

## 처음 실행하기 (맥 터미널)

```bash
cd ~/Developer/sayu-ilgi
npm install
npm run dev -- --host
```

- 맥에서 보기: 터미널에 나온 `Local:` 주소(보통 http://localhost:5173)를 Safari에서 열기
- 아이폰에서 보기: 맥과 같은 와이파이에 연결한 뒤, 터미널의 `Network:` 주소를 아이폰 Safari에서 열기
- 끄기: 터미널에서 `Ctrl + C`

## 폴더 안내

| 폴더 | 들어 있는 것 |
|---|---|
| `src/design/tokens.css` | 색·글꼴·여백 값 (디자인 바꿀 때 여기만 수정) |
| `src/design/components/` | 버튼·카드·태그·주석·탭바·시트 등 공통 부품 |
| `src/screens/` | 화면별 코드 (today, write, archive, library, settings) |
| `src/data/types.ts` | 저장할 정보의 모양 (기록·질문·책·문장·AI 주석·연결) |
| `src/ai/` | AI 연결 (나중 단계) |

## 원칙
- 기록은 기기 안에만 저장. 혼자 쓰기 모드에서는 AI로 보내지 않음
- API 키·비밀번호는 코드에 넣지 않음
