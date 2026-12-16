<?php
include_once('./_common.php');
// 쇼핑몰 메인 뼈대: 배너 + 인기상품/신상품 진열
// 진열 상품은 관리자 > 쇼핑몰관리 > 상품관리에서 유형(히트/신상품 등)을 지정합니다.
define('_INDEX_', true);
include_once(G5_THEME_SHOP_PATH.'/shop.head.php');
?>
<div class="main-banner">
  <!-- 메인 배너: 정선 시장 말린 산나물 실사 사진 (출처 CREDITS.md) -->
  <img src="<?php echo G5_THEME_SHOP_IMG_URL ?>/main_banner.jpg" alt="정선 산나물">
  <div class="banner-txt">
    <span class="kicker">강원도 정선 산나물</span>
    <h1>정선 장터의<br>건나물을 집으로</h1>
    <p>곤드레, 취나물, 고사리까지. 말려서 오래 두고 먹는 정선 산나물을 소개합니다.</p>
  </div>
</div>
<?php
// 히트상품 진열 (display type 1)
echo display_banner('메인', 'mainbanner');
$list = new item_list();
$list->set_type(1);
$list->set_view('it_img', true);
$list->set_view('it_name', true);
$list->set_view('it_price', true);
echo $list->run();
include_once(G5_THEME_SHOP_PATH.'/shop.tail.php');
