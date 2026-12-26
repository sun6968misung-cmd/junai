# junai 개인 홈페이지 (junai.kr)

사용자에게는 항상 한국어로 답한다.

## 구조
- GitHub 저장소: `sun6968misung-cmd/junai` (공개), 브랜치 `main`, GitHub Pages가 저장소 루트를 그대로 보여 줌
- 도메인 `junai.kr`은 가비아에서 삼. `CNAME` 파일에 `junai.kr` (지우지 않는다)
- 가비아 DNS: A @ 185.199.108~111.153 4줄, CNAME www → sun6968misung-cmd.github.io
- 고친 뒤 commit·push하면 몇 분 안에 반영된다

## 규칙
- 저장소가 공개라서 회사 자료(필마트 매출·원가·거래선·고객 정보, POS 자료)는 올리지 않는다.
- 이름·전화번호 같은 개인 정보는 사용자가 넣으라고 할 때만 넣는다.

- https 켜짐 (2026-12-22, 인증서 만료 2027-03-22, GitHub이 자동 갱신)
- 저장소는 공개 유지 (사용자 결정: 비공개로 하면 무료 계정에선 Pages가 꺼짐)

## 페이지
- `index.html`: 첫 화면. 프로젝트를 늘리면 `#apps`의 `.grid`에 카드 추가
- `daegyeong.html` + `daegyeong.json`: 대경선 시간표 (정차역 8곳, 타는 역 출발·내리는 역 도착)
- `start.html`: 나만의 시작 페이지(즐겨찾기·할 일·일정·메모). 내용은 저장소가 아니라 Cloudflare Worker `junai-start`(`worker/`, KV `junai-start`)에 저장, 비밀번호는 Worker secret `PASSWORD` (사본: 사용자 PC `C:\Users\jueun\junai-start-password.txt`). Worker 고치면 `node worker/test.mjs`로 확인 후 `cd worker && npx wrangler deploy`. 로컬 시험은 `worker/.dev.vars`에 PASSWORD 두고 `npx wrangler dev` (`.dev.vars`는 커밋 안 함)
- `files.html`: 자료실(이미지·PDF·엑셀 올리기·보기·지우기, 한 파일 20MB). 같은 Worker `junai-start`의 `/files`, 파일마다 KV `f:<id>`(메타데이터에 이름·종류·크기). 비밀번호는 Worker secret `FILES_PASSWORD`(시작 페이지와 따로, 사본: `C:\Users\jueun\junai-files-password.txt`). 바꾸려면 `cd worker && npx wrangler secret put FILES_PASSWORD`. 받는 확장자는 `worker/index.js`의 `TYPES`
- (뺌) 사진 업스케일·배경 제거 페이지는 사용자 요청으로 삭제(2026-12-22). 다시 만들 땐: 업스케일 `Xenova/swin2SR-realworld-sr-x4-64-bsrgan-psnr` fp32, 배경 제거 `wonfy/BiRefNet_lite-ONNX-webgpu` (onnx-community BiRefNet은 이 PC WebGPU 한도에 걸리고, ISNet은 배경과 색 비슷한 부분을 지움)
- 시각표가 바뀌면 코레일 누리집 → 열차운임/시간표의 "대경선 전동열차 시각표" 엑셀을 받아
  `python -I tools/daegyeong.py <엑셀> daegyeong.json`
