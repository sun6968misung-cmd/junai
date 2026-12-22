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
- `photo.html`: 사진 배경 제거(BiRefNet lite WebGPU판 `wonfy/BiRefNet_lite-ONNX-webgpu`)·4배 업스케일(Swin2SR fp32), 브라우저 안에서만 처리. 모델은 Hugging Face에서 받음. onnx-community BiRefNet은 이 PC 그래픽카드 WebGPU 한도(버퍼 16)에 걸리고, ISNet은 배경과 색 비슷한 부분(브로콜리 줄기)을 지워서 안 씀. 한 페이지에서 WebGPU 오류가 한 번 나면 다른 모델도 실패함
- 시각표가 바뀌면 코레일 누리집 → 열차운임/시간표의 "대경선 전동열차 시각표" 엑셀을 받아
  `python -I tools/daegyeong.py <엑셀> daegyeong.json`
