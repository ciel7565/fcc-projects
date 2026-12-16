# 정선나물랜드 쇼핑몰 (그누보드/영카트 베이스 미리보기)

강원도 정선 산나물 쇼핑몰입니다. AI 일러스트·그라데이션 장식을 빼고,
Wikimedia Commons 실사 사진(라이선스 확인, `CREDITS.md`)과
그누보드(영카트) 쇼핑몰의 화면 구조를 기준으로 다시 만들었습니다.

공개 주소: https://ciel7565.github.io/fcc-projects/namulland/

## 중요한 안내

- **GitHub Pages에서는 PHP가 실행되지 않습니다.** 따라서 실제 그누보드(영카트)는
  이 주소에서 동작하지 않으며, 이 페이지는 그누보드 테마 구조를 본뜬
  HTML/CSS/JS 미리보기입니다. 회원가입·로그인·주문·결제는 동작하지 않습니다.
- 표시 가격·재고는 예시입니다. 실제 주문은 문의 후 확정합니다.
- 상품 사진은 참고 사진이며 실제 판매 상품과 다를 수 있습니다.

## 화면 구조 (그누보드 대응)

| 미리보기 | 그누보드(영카트) 파일 |
|---|---|
| 상단 유틸 + 헤더 + 카테고리 메뉴 | `theme/namulland/head.php` |
| 메인 (배너·인기상품·신상품·게시판) | `theme/namulland/shop/index.php` |
| 상품목록 `#/list/카테고리` | `shop/list.php?ca_id=` |
| 상품상세 `#/item/코드` | `shop/item.php?it_id=` |
| 장바구니 `#/cart` | `shop/cart.php` |
| 주문서 `#/order` | `shop/orderform.php` |
| 공지/후기/문의 게시판 `#/board/...` | `bbs/board.php?bo_table=` |
| 로그인 안내 `#/login` | `bbs/login.php` |
| 푸터 | `theme/namulland/tail.php` |

## 파일

- `index.html` — 헤더/푸터 골격
- `style.css` — 영카트 basic 테마식 스타일 (반응형)
- `app.js` — 상품·게시판 데이터와 화면 전환, 장바구니(브라우저 저장)
- `CREDITS.md` — 실사 사진 출처·라이선스
- `gnuboard-theme/` — 실제 서버 적용용 테마 뼈대 (아래 참고)

## 실제 그누보드로 운영하려면

1. PHP + MySQL 호스팅(카페24 등)에 그누보드5(영카트 포함)를 설치합니다.
2. `gnuboard-theme/theme/namulland/` 폴더를 서버의 `theme/namulland/`로 복사합니다.
3. 관리자 > 환경설정 > 테마설정에서 `namulland` 테마를 선택합니다.
4. `style.css`를 테마의 `css/default.css` 등에 합치고, 상품은 관리자 > 쇼핑몰관리에서
   카테고리(건나물/생나물·뿌리/버섯/장아찌·가공/선물세트)와 상품을 등록합니다.
5. 실제 상품 사진·가격·사업자 정보·결제(PG) 설정을 입력한 뒤 판매를 시작합니다.

`gnuboard-theme/` 안의 PHP 파일은 적용 뼈대이며, 실제 그누보드 서버에서
테스트한 완성 테마가 아닙니다. 설치 후 화면을 확인하며 조정해야 합니다.
