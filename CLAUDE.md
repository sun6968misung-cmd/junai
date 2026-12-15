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

## 남은 일 (2026-12-15)
- 가비아 DNS 설정 확인 → 연결되면 https 켜기:
  `gh api -X PUT repos/sun6968misung-cmd/junai/pages -F https_enforced=true`
- 첫 화면은 "junai / 준비 중입니다."뿐 → 내용 정하기
