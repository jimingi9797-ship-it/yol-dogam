# yol 도감

실제 글로벌 생물·화석 데이터베이스(**GBIF Backbone Taxonomy · Paleobiology Database · 한국어/영문 위키백과 · Wikidata · Wikimedia Commons**)를 실시간으로 연결한 박물관 톤 도감 웹사이트입니다.

- **실시간 DB**: GBIF Backbone Taxonomy 승인 종 2,614,593종(로드 시 실시간 API `count` 표시)과 Paleobiology Database의 고생물 기록을 브라우저에서 바로 조회합니다.
- **큐레이션 대표 종 106종**: 6대 대분류(고생물·현생 동물·무척추동물·식물·균류·미생물 및 비세포성 존재)와 세부 분류 83개를 모두 포괄합니다. (현생 인류 *Homo sapiens* 포함)
- **실제 사진 통일**: 모든 종의 이미지는 위키백과 / Wikimedia Commons / Wikidata의 실제 사진만 사용하며, 사진이 없는 종은 `사진 없음`으로 표시합니다. 지어낸 그림·이름·설명은 없습니다.
- **도트로 변환**: 사진 아래 `도트로 변환` 버튼을 누르면 네트워크 요청 없이 실제 사진을 브라우저 캔버스에서 즉시 픽셀화(48/64/96px)합니다. `원본 사진 보기`로 바로 되돌릴 수 있고, `<` `>`로 다른 종을 넘겨도 상태가 유지됩니다.
- **검색·필터**: 한국어 일반명 검색(티라노, 사람, 사자, 물곰, 대장균, 바이러스 등), 시기별(선캄브리아~홀로세), 세부 분류 단독 필터, 멸종/현존/확인중 필터, `전체 보기`.

## 파일 구성

- `index.html` — 페이지 구조
- `styles.css` — 박물관 아이보리/딥 포레스트 스타일
- `data.js` — 6대 대분류·83개 세부 분류, 지질시대, 분류 한국어 표기
- `curated.js` — 큐레이션 대표 종 106종 (위키백과/GBIF/PBDB 실조회로 생성)
- `app.js` — 검색·필터·뷰어·도트 변환·실시간 API 연동
- `assets/img/` — 큐레이션 종 실제 사진 (Wikimedia Commons, 라이선스·출처는 상세 화면에 표기)

## 데이터 출처

- GBIF Backbone Taxonomy — https://www.gbif.org/
- Paleobiology Database — https://paleobiodb.org/
- 한국어 위키백과 — https://ko.wikipedia.org/
- Wikimedia Commons — https://commons.wikimedia.org/
- Wikidata — https://www.wikidata.org/
