<?php
if (!defined('_GNUBOARD_')) exit;
// 정선나물랜드 테마 head.php 뼈대
// 미리보기 index.html의 상단 유틸/헤더/카테고리 메뉴 구조를 옮긴 것입니다.
// 실제 적용 시 그누보드 basic 테마 head.php와 비교하며 조정하세요.
include_once(G5_THEME_PATH.'/head.sub.php');
?>
<div class="topbar"><div class="wrap">
  <span class="topbar-note">강원도 정선 산나물 전문</span>
  <nav class="util">
    <?php if ($is_member) { ?>
    <a href="<?php echo G5_BBS_URL ?>/logout.php">로그아웃</a>
    <a href="<?php echo G5_SHOP_URL ?>/mypage.php">마이페이지</a>
    <?php } else { ?>
    <a href="<?php echo G5_BBS_URL ?>/login.php">로그인</a>
    <a href="<?php echo G5_BBS_URL ?>/register.php">회원가입</a>
    <?php } ?>
    <a href="<?php echo G5_SHOP_URL ?>/cart.php">장바구니</a>
    <a href="<?php echo G5_SHOP_URL ?>/orderinquiry.php">주문조회</a>
  </nav>
</div></div>
<header id="hd">
  <div class="wrap hd-in">
    <a class="logo" href="<?php echo G5_SHOP_URL ?>/">
      <img class="logo-photo" src="<?php echo G5_THEME_IMG_URL ?>/logo.jpg" alt="정선 시장 말린 산나물 실사 사진">
      <span class="logo-text">나물랜드<small>JEONGSEON NAMULLAND</small></span>
    </a>
    <form class="search" action="<?php echo G5_SHOP_URL ?>/search.php" method="get">
      <input type="search" name="q" placeholder="곤드레, 취나물, 표고버섯 검색">
      <button type="submit">검색</button>
    </form>
  </div>
  <nav id="gnb"><div class="wrap gnb-in">
    <?php
    // 카테고리 메뉴: g5_shop_category에서 1차 분류를 불러옵니다.
    $sql = " select ca_id, ca_name from {$g5['g5_shop_category_table']}
              where ca_use = '1' and length(ca_id) = '2' order by ca_order, ca_id ";
    $result = sql_query($sql);
    while ($row = sql_fetch_array($result)) {
        echo '<a href="'.G5_SHOP_URL.'/list.php?ca_id='.$row['ca_id'].'">'.get_text($row['ca_name']).'</a>';
    }
    ?>
    <span class="gnb-sep"></span>
    <a href="<?php echo G5_BBS_URL ?>/board.php?bo_table=notice">공지사항</a>
    <a href="<?php echo G5_BBS_URL ?>/board.php?bo_table=qna">상품문의</a>
  </div></nav>
</header>
<main id="app" class="wrap">
