/* 정선나물랜드 미리보기 스크립트
   그누보드(영카트) 대응: shop/index.php, shop/list.php?ca_id=, shop/item.php?it_id=,
   shop/cart.php, shop/orderform.php, bbs/board.php?bo_table=
   실제 그누보드에서는 이 데이터가 DB(g5_shop_item 등)에서 옵니다. */
"use strict";

var CATS = {
  dried: "건나물", fresh: "생나물·뿌리", mushroom: "버섯",
  pickle: "장아찌·가공", gift: "선물세트"
};

/* 사진은 Wikimedia Commons 실사 이미지 (출처·라이선스: CREDITS.md) */
var ITEMS = [
  {id:"1001", cat:"dried", name:"정선 건곤드레 100g", desc:"말려서 보관하기 좋은 곤드레. 물에 불려 곤드레밥·나물무침으로 드세요.", price:12000, strike:15000, icon:"hit", ship:"배송비 별도 · 문의 후 확정",
   img:window.NAMUL_IMGS["1001"], credit:"사진: 산삼이, CC BY 2.0 kr (Wikimedia Commons)",
   detail:"건곤드레는 충분히 불린 뒤 삶아서 사용합니다.\n\n- 보관: 직사광선을 피해 서늘하고 건조한 곳\n- 먹는 법: 곤드레밥, 들기름 나물무침, 된장국\n- 중량·가격은 예시이며 실제 상품 정보는 문의 후 확정합니다."},
  {id:"1002", cat:"dried", name:"정선 건취나물 100g", desc:"향이 진한 참취를 말린 건취나물. 불려서 무치면 밥반찬으로 좋습니다.", price:11000, strike:0, icon:"hit", ship:"배송비 별도 · 문의 후 확정",
   img:window.NAMUL_IMGS["1002"], credit:"사진: 산삼이, CC BY 2.0 kr (Wikimedia Commons)",
   detail:"건취나물은 물에 불려 삶은 뒤 양념에 무쳐 드세요.\n\n- 보관: 밀봉하여 건조한 곳\n- 먹는 법: 취나물무침, 취나물밥, 국거리\n- 중량·가격은 예시입니다."},
  {id:"1003", cat:"fresh", name:"곰취 (생잎, 계절상품)", desc:"넓은 잎에 향이 좋은 곰취. 쌈과 장아찌로 즐기는 봄 산나물입니다.", price:9000, strike:0, icon:"new", ship:"계절·재고 문의 필요",
   img:window.NAMUL_IMGS["1003"], credit:"사진: Alpsdake, CC0 (Wikimedia Commons) · 생육 참고 사진",
   detail:"곰취는 계절에 따라 출하 시기가 달라집니다. 주문 전 재고를 문의해 주세요.\n\n- 먹는 법: 쌈, 곰취장아찌, 데쳐서 무침\n- 사진은 생육 참고 사진입니다."},
  {id:"1004", cat:"fresh", name:"참나물 (생, 계절상품)", desc:"은은한 향의 참나물. 살짝 데쳐 무치거나 샐러드로 드세요.", price:8000, strike:0, icon:"", ship:"계절·재고 문의 필요",
   img:window.NAMUL_IMGS["1004"], credit:"사진: parkyang1021, CC BY 2.5 (Wikimedia Commons) · 조리 예시 사진",
   detail:"참나물은 향이 연해 오래 익히지 않는 것이 좋습니다.\n\n- 먹는 법: 참나물무침, 겉절이, 파스타\n- 사진은 조리 예시입니다."},
  {id:"1005", cat:"fresh", name:"더덕 (생더덕)", desc:"향이 진한 더덕. 껍질을 벗겨 구이·무침으로 드세요.", price:18000, strike:22000, icon:"best", ship:"배송비 별도 · 문의 후 확정",
   img:window.NAMUL_IMGS["1005"], credit:"사진: Alpsdake, CC BY-SA 4.0 (Wikimedia Commons) · 생육 참고 사진",
   detail:"더덕은 껍질을 벗기고 방망이로 두드려 양념구이로 드시면 향이 좋습니다.\n\n- 보관: 냉장 보관, 빠른 섭취 권장\n- 사진은 생육 참고 사진입니다."},
  {id:"1006", cat:"fresh", name:"도라지 뿌리", desc:"쓴맛을 빼고 무치거나 볶아 먹는 도라지 뿌리입니다.", price:10000, strike:0, icon:"", ship:"배송비 별도 · 문의 후 확정",
   img:window.NAMUL_IMGS["1006"], credit:"사진: Asfreeas, CC BY 3.0 (Wikimedia Commons)",
   detail:"도라지는 소금물에 주물러 쓴맛을 뺀 뒤 사용하세요.\n\n- 먹는 법: 도라지무침, 도라지볶음, 정과"},
  {id:"1007", cat:"mushroom", name:"표고버섯", desc:"향과 식감이 좋은 표고버섯. 볶음·국·전골에 두루 쓰입니다.", price:15000, strike:0, icon:"hit", ship:"배송비 별도 · 문의 후 확정",
   img:window.NAMUL_IMGS["1007"], credit:"사진: Edruska, CC BY-SA 3.0 (Wikimedia Commons)",
   detail:"표고버섯은 기둥을 떼고 결대로 찢어 사용하세요.\n\n- 보관: 냉장 보관 또는 말려서 보관\n- 먹는 법: 버섯볶음, 전골, 장조림"},
  {id:"1008", cat:"mushroom", name:"능이버섯 (계절상품)", desc:"향이 강한 가을 버섯 능이. 재고는 문의 후 확인해 주세요.", price:45000, strike:0, icon:"best", ship:"계절·재고 문의 필요",
   img:window.NAMUL_IMGS["1008"], credit:"사진: Holger Krisp, CC BY 3.0 (Wikimedia Commons)",
   detail:"능이버섯은 채취 시기에 따라 재고가 크게 달라집니다. 주문 전 반드시 문의해 주세요.\n\n- 먹는 법: 능이백숙, 능이볶음, 능이전골"},
  {id:"1009", cat:"dried", name:"건고사리 100g", desc:"불려서 볶아 먹는 건고사리. 비빔밥 재료로도 좋습니다.", price:13000, strike:0, icon:"", ship:"배송비 별도 · 문의 후 확정",
   img:window.NAMUL_IMGS["1009"], credit:"사진: Joe Mabel, CC BY-SA 3.0 (Wikimedia Commons) · 조리 예시 사진",
   detail:"건고사리는 충분히 불리고 삶은 뒤 볶아 드세요.\n\n- 먹는 법: 고사리볶음, 비빔밥, 육개장\n- 사진은 조리 예시입니다."},
  {id:"1010", cat:"gift", name:"정선 산채 모둠 선물세트", desc:"건나물을 골고루 담은 선물용 모둠 구성입니다. 구성은 문의 후 확정합니다.", price:39000, strike:49000, icon:"best", ship:"선물 포장 문의 가능",
   img:window.NAMUL_IMGS["1010"], credit:"사진: Downtowngal, CC BY-SA 4.0 (Wikimedia Commons)",
   detail:"선물세트 구성품과 포장 방식은 문의 후 확정합니다.\n\n- 명절·감사 선물용\n- 대량 주문은 별도 문의"},
  {id:"1011", cat:"pickle", name:"깻잎장아찌", desc:"간장 양념에 절인 깻잎장아찌. 밥반찬으로 바로 드실 수 있습니다.", price:9000, strike:0, icon:"new", ship:"배송비 별도 · 문의 후 확정",
   img:window.NAMUL_IMGS["1011"], credit:"사진: 굿바이 조미료, CC BY 2.0 kr (Wikimedia Commons)",
   detail:"개봉 후에는 냉장 보관해 주세요.\n\n- 먹는 법: 밥반찬, 쌈 곁들임"},
  {id:"1012", cat:"pickle", name:"곤드레밥 재료 세트", desc:"집에서 곤드레밥을 지을 수 있는 재료 구성입니다.", price:16000, strike:0, icon:"", ship:"배송비 별도 · 문의 후 확정",
   img:window.NAMUL_IMGS["1012"], credit:"사진: 방신애, CC BY 4.0 (Wikimedia Commons) · 조리 예시 사진",
   detail:"불린 곤드레를 쌀과 함께 지으면 곤드레밥이 됩니다. 양념장은 취향껏 준비해 주세요.\n\n- 사진은 조리 예시입니다."}
];

var BOARDS = {
  notice: {title:"공지사항", posts:[
    {no:3, title:"주문·배송 안내 (미리보기 페이지 안내)", date:"2026-12-16", body:"본 페이지는 정선나물랜드 쇼핑몰 미리보기입니다.\n\n표시된 상품 가격과 재고는 예시이며, 실제 주문은 상품문의 게시판 또는 전화 문의 후 확정합니다.\n온라인 결제는 연동되어 있지 않습니다.\n\n실제 판매 개시 시 그누보드(영카트)를 설치한 서버에서 회원·주문·결제 기능을 사용합니다."},
    {no:2, title:"계절 상품 재고 안내", date:"2026-12-16", body:"곰취, 참나물, 능이버섯 등 계절 상품은 채취 시기에 따라 재고가 달라집니다.\n주문 전 상품문의로 재고를 확인해 주세요."},
    {no:1, title:"정선나물랜드 쇼핑몰을 준비 중입니다", date:"2026-12-16", body:"강원도 정선 산나물을 소개하는 쇼핑몰을 준비하고 있습니다.\n상품 사진은 Wikimedia Commons의 실사 이미지를 사용한 참고 사진이며, 실제 판매 상품 사진으로 교체 예정입니다."}
  ]},
  review: {title:"구매후기", posts:[
    {no:1, title:"후기 게시판은 판매 개시 후 운영됩니다", date:"2026-12-16", body:"실제 구매 후기는 그누보드(영카트) 설치 후 회원 후기로 등록됩니다.\n미리보기 페이지에서는 후기를 작성할 수 없습니다."}
  ]},
  qna: {title:"상품문의", posts:[
    {no:1, title:"상품·재고·배송 문의 안내", date:"2026-12-16", body:"상품 재고, 대량 주문, 선물 포장은 문의 후 안내합니다.\n\n장바구니에 상품을 담고 주문서를 작성하면 문의 내용이 복사되니, 그대로 보내 주시면 확인이 빠릅니다."}
  ]}
};


ITEMS.forEach(function(it,i){ it.stock=[30,25,10,12,15,20,18,5,22,8,20,15][i]||10; });
function lsGet(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function lsSet(k,v){localStorage.setItem(k,JSON.stringify(v))}
(function applyLocalData(){
  var ov=lsGet("namulland_item_overrides",{}), del=lsGet("namulland_item_deleted",[]), custom=lsGet("namulland_custom_items",[]);
  ITEMS=ITEMS.filter(function(it){return del.indexOf(it.id)<0});
  ITEMS.forEach(function(it){if(ov[it.id])Object.assign(it,ov[it.id])});
  custom.forEach(function(it){if(del.indexOf(it.id)<0)ITEMS.push(it)});
  var bp=lsGet("namulland_board_posts",null); if(bp)BOARDS=bp;
})();
function saveBoards(){lsSet("namulland_board_posts",BOARDS)}
function wishlist(){return lsGet("namulland_wishlist",[])}
window.toggleWish=function(id){var w=wishlist(),i=w.indexOf(id);if(i>=0)w.splice(i,1);else w.push(id);lsSet("namulland_wishlist",w);render();};
var HERO = window.NAMUL_IMGS["hero"];
var STORY = window.NAMUL_IMGS["story"];
/* 모든 화면 이미지는 아래 실사 사진만 사용합니다 (출처·라이선스: CREDITS.md) */
var CAT_PHOTOS = {dried:"1001", fresh:"1004", mushroom:"1007", pickle:"1011", gift:"1010", all:"hero"};
var BOARD_PHOTOS = {notice:"story", review:"1012", qna:"1009"};
function photoOf(key){ return window.NAMUL_IMGS[key] || HERO; }
function pagePhoto(key, title, sub){
  return '<figure class="page-photo"><img src="' + photoOf(key) + '" alt="' + esc(title) + ' 실사 사진">' +
    '<figcaption><strong>' + esc(title) + '</strong>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</figcaption></figure>';
}
function emptyPhoto(key, msg){
  return '<div class="empty"><img src="' + photoOf(key) + '" alt="실사 사진"><p>' + msg + '</p></div>';
}
(function setChromePhotos(){
  var logo=document.getElementById("logo-photo"); if(logo) logo.src=HERO;
  var ft=document.getElementById("ft-photo"); if(ft) ft.src=STORY;
  var q=document.getElementById("quick-photo"); if(q) q.src=photoOf("1001");
  var fav=document.createElement("link"); fav.rel="icon"; fav.type="image/jpeg"; fav.href=HERO; document.head.appendChild(fav);
})();

function won(n){ return n.toLocaleString("ko-KR") + "원"; }
function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function byId(id){ return ITEMS.filter(function(i){ return i.id === id; })[0]; }

/* 장바구니 (영카트 cart 대응, 미리보기는 브라우저 저장) */
function loadCart(){ try { return JSON.parse(localStorage.getItem("namulland_cart") || "{}"); } catch(e){ return {}; } }
function saveCart(c){ localStorage.setItem("namulland_cart", JSON.stringify(c)); updateCartCount(); }
function cartCount(){ var c = loadCart(), n = 0; for (var k in c) n += c[k]; return n; }
function updateCartCount(){
  var n = cartCount();
  document.getElementById("cart-count").textContent = n;
  document.getElementById("quick-count").textContent = n;
}
function addCart(id, qty){
  var c = loadCart(); c[id] = (c[id] || 0) + qty; saveCart(c);
}

function iconHtml(it){ return ""; } /* 색상 배지 아이콘 제거: 상품 실사 사진만 표시 */
function itemCard(it){
  return '<li><div class="thumb">' + iconHtml(it) +
    '<a href="#/item/' + it.id + '"><img src="' + it.img + '" alt="' + esc(it.name) + '" loading="lazy"></a></div>' +
    '<div class="info"><span class="cate">' + CATS[it.cat] + '</span>' +
    '<a class="name" href="#/item/' + it.id + '">' + esc(it.name) + '</a>' +
    '<p class="desc">' + esc(it.desc) + '</p>' +
    '<div class="price">' + (it.strike ? '<span class="strike">' + won(it.strike) + '</span>' : '') +
    '<span class="won">' + won(it.price) + '</span> <span class="unit">(예시가격)</span></div>' +
    '<div class="ship">' + esc(it.ship) + ' · 재고 ' + (it.stock==null?'-':it.stock) + '개</div>' + '<button type="button" class="wish-btn" onclick="toggleWish(\''+it.id+'\')">' + (wishlist().indexOf(it.id)>=0?'찜한 상품':'찜하기') + '</button></div></li>';
}
function section(title, sub, items, more){
  return '<section class="sec"><div class="sec-head"><h2>' + title + '</h2><p>' + sub + '</p>' +
    (more ? '<a href="' + more + '">더보기 +</a>' : '') + '</div>' +
    '<ul class="sct">' + items.map(itemCard).join("") + '</ul></section>';
}
function boardPreview(key){
  var b = BOARDS[key];
  return '<div><img class="board-preview-photo" src="' + photoOf(BOARD_PHOTOS[key]) + '" alt="' + b.title + ' 실사 사진" loading="lazy"><h2>' + b.title + '<a href="#/board/' + key + '">더보기 +</a></h2><ul>' +
    b.posts.map(function(p){
      return '<li><span><a href="#/board/' + key + '/' + p.no + '">' + esc(p.title) + '</a></span><time>' + p.date + '</time></li>';
    }).join("") + '</ul></div>';
}

/* 메인 (shop/index.php) */
function viewHome(){
  var hit = ITEMS.filter(function(i){ return i.icon === "hit" || i.icon === "best"; }).slice(0,4);
  var fresh = ITEMS.slice().reverse().slice(0,4);
  return '' +
  '<div class="main-banner"><img src="' + HERO + '" alt="정선 시장에서 판매 중인 말린 산나물">' +
    '<div class="banner-txt"><span class="kicker">강원도 정선 산나물</span>' +
    '<h1>정선 장터의<br>건나물을 집으로</h1>' +
    '<p>곤드레, 취나물, 고사리까지. 말려서 오래 두고 먹는 정선 산나물을 소개합니다. 가격과 재고는 문의 후 확정합니다.</p>' +
    '<a class="btn big" href="#/list/dried">건나물 보러가기</a></div></div>' +
  '<nav class="cat-shortcut">' +
    Object.keys(CATS).map(function(k){
      var n = ITEMS.filter(function(i){ return i.cat === k; }).length;
      return '<a href="#/list/' + k + '"><img src="' + photoOf(CAT_PHOTOS[k]) + '" alt="' + CATS[k] + ' 실사 사진" loading="lazy"><span>' + CATS[k] + '<small>상품 ' + n + '개</small></span></a>';
    }).join("") + '</nav>' +
  section("인기상품", "많이 찾는 산나물", hit, "#/list/all") +
  '<div class="story"><img src="' + STORY + '" alt="정선읍 전경">' +
    '<div class="story-txt"><h2>정선에서 나물을 팝니다</h2>' +
    '<p>정선나물랜드는 강원도 정선 화암면에 자리한 산나물 가게입니다. 봄에 난 나물을 말리고 다듬어, 사계절 밥상에 올릴 수 있게 준비합니다.</p>' +
    '<ul><li>건나물은 불려서 바로 조리할 수 있게 손질합니다</li>' +
    '<li>계절 생나물은 재고 확인 후 안내합니다</li>' +
    '<li>선물세트와 대량 주문은 별도 문의해 주세요</li></ul>' +
    '<a class="btn line" href="#/board/notice">가게 안내 보기</a></div></div>' +
  section("신상품", "새로 소개하는 상품", fresh, "#/list/all") +
  '<div class="board-preview">' + boardPreview("notice") + boardPreview("qna") + '</div>';
}

/* 상품목록 (shop/list.php) */
var sortMode = "basic";
function viewList(cat, keyword){
  var items = ITEMS.filter(function(i){ return cat === "all" || i.cat === cat; });
  if (keyword) items = items.filter(function(i){ return (i.name + i.desc).indexOf(keyword) > -1; });
  if (sortMode === "low") items = items.slice().sort(function(a,b){ return a.price - b.price; });
  if (sortMode === "high") items = items.slice().sort(function(a,b){ return b.price - a.price; });
  if (sortMode === "name") items = items.slice().sort(function(a,b){ return a.name.localeCompare(b.name, "ko"); });
  var title = keyword ? '"' + keyword + '" 검색결과' : (cat === "all" ? "전체상품" : CATS[cat]);
  var sorts = [["basic","기본순"],["low","낮은가격"],["high","높은가격"],["name","상품명"]];
  return '<p class="breadcrumb">홈 &gt; ' + esc(title) + '</p>' +
    pagePhoto(keyword ? "hero" : (CAT_PHOTOS[cat] || "hero"), title, "정선 산나물 실사 사진") +
    '<h1 class="page-title">' + esc(title) + '</h1>' +
    '<div class="list-tools"><span class="total">총 <b>' + items.length + '</b>개 상품</span>' +
    '<span class="sort">' + sorts.map(function(s){
      return '<button type="button" class="' + (sortMode === s[0] ? "on" : "") + '" onclick="setSort(\'' + s[0] + '\')">' + s[1] + '</button>';
    }).join("") + '</span></div>' +
    (items.length ? '<ul class="sct">' + items.map(itemCard).join("") + '</ul>'
                  : emptyPhoto("hero", '등록된 상품이 없습니다.<br><a href="#/list/all">전체상품 보기</a>'));
}
window.setSort = function(m){ sortMode = m; render(); };

/* 상품상세 (shop/item.php) */
var itemTab = "detail";
function viewItem(id){
  var it = byId(id);
  if (!it) return emptyPhoto("hero", '상품을 찾을 수 없습니다.');
  var tabs = [["detail","상품상세정보"],["ship","배송/교환"],["review","구매후기"],["qna","상품문의"]];
  var body = "";
  if (itemTab === "detail") body = '<img src="' + it.img + '" alt="' + esc(it.name) + '"><p>' + esc(it.detail).replace(/\n/g,"<br>") + '</p><p style="color:#999;font-size:12.5px">' + esc(it.credit) + '</p>';
  if (itemTab === "ship") body = '<p><b>배송 안내</b><br>배송비와 출고 일정은 상품·수량에 따라 달라 문의 후 확정합니다. 계절 상품은 재고 확인 후 발송합니다.</p><p><b>교환/반품</b><br>식품 특성상 단순 변심 교환은 어렵습니다. 상품에 문제가 있으면 수령 후 바로 문의해 주세요.</p>';
  if (itemTab === "review") body = '<p>구매후기는 실제 판매 개시 후 그누보드(영카트) 회원 후기로 등록됩니다.</p>';
  if (itemTab === "qna") body = '<p>재고와 대량 주문은 <a href="#/board/qna" style="color:#2f6b35;font-weight:700">상품문의 게시판</a>으로 문의해 주세요.</p>';
  return '<p class="breadcrumb">홈 &gt; <a href="#/list/' + it.cat + '">' + CATS[it.cat] + '</a> &gt; ' + esc(it.name) + '</p>' +
  '<div class="item-view">' +
    '<figure class="item-img" style="margin:0"><img src="' + it.img + '" alt="' + esc(it.name) + '">' +
    '<figcaption>' + esc(it.credit) + ' · 실제 판매 상품과 다를 수 있는 참고 사진입니다.</figcaption></figure>' +
    '<div class="item-info"><span class="cate">' + CATS[it.cat] + '</span>' +
    '<h1>' + esc(it.name) + '</h1><p class="desc">' + esc(it.desc) + '</p>' +
    '<table class="item-table">' +
    '<tr><th>판매가격</th><td><span class="item-price">' + won(it.price) + '</span> <small>예시가격 · 실제 가격은 문의 후 확정</small></td></tr>' +
    (it.strike ? '<tr><th>시중가격</th><td style="text-decoration:line-through;color:#999">' + won(it.strike) + '</td></tr>' : '') +
    '<tr><th>배송비</th><td>' + esc(it.ship) + '</td></tr>' +
    '<tr><th>원산지</th><td>강원도 정선 (상품별 확인 필요)</td></tr>' +
    '<tr><th>수량</th><td><span class="qty-box"><button type="button" onclick="chgQty(-1)">-</button>' +
    '<input id="qty" type="number" value="1" min="1" max="99"><button type="button" onclick="chgQty(1)">+</button></span></td></tr>' +
    '</table>' +
    '<div class="notice-box">본 페이지는 미리보기입니다. 온라인 결제는 되지 않으며, 주문서 작성 후 문의 내용을 보내 주시면 가격·재고·배송비를 확정해 안내합니다.</div>' +
    '<div class="item-btns"><button class="btn line" type="button" onclick="buyNow(\'' + it.id + '\',false)">장바구니 담기</button>' +
    '<button class="btn" type="button" onclick="buyNow(\'' + it.id + '\',true)">바로 구매문의</button></div>' +
    '</div></div>' +
  '<div class="item-tabs">' + tabs.map(function(t){
      return '<button type="button" class="' + (itemTab === t[0] ? "on" : "") + '" onclick="setTab(\'' + t[0] + '\')">' + t[1] + '</button>';
    }).join("") + '</div><div class="tab-body">' + body + '</div>' +
  section("함께 보면 좋은 상품", "", ITEMS.filter(function(i){ return i.cat === it.cat && i.id !== it.id; }).concat(ITEMS.filter(function(i){ return i.cat !== it.cat; })).slice(0,4), "");
}
window.chgQty = function(d){
  var el = document.getElementById("qty");
  el.value = Math.max(1, Math.min(99, (parseInt(el.value,10) || 1) + d));
};
window.setTab = function(t){ itemTab = t; render(); };
window.buyNow = function(id, direct){
  var qty = parseInt(document.getElementById("qty").value, 10) || 1;
  addCart(id, qty);
  if (direct) { location.hash = "#/order"; }
  else if (confirm("장바구니에 담았습니다. 장바구니로 이동할까요?")) { location.hash = "#/cart"; }
};

/* 장바구니 (shop/cart.php) */
function cartRows(){
  var c = loadCart();
  return Object.keys(c).map(function(id){ return {it: byId(id), qty: c[id]}; }).filter(function(r){ return r.it; });
}
function cartTotal(){ return cartRows().reduce(function(s,r){ return s + r.it.price * r.qty; }, 0); }
function viewCart(){
  var rows = cartRows();
  if (!rows.length) return '<h1 class="page-title">장바구니</h1>' + emptyPhoto("1001", '장바구니에 담긴 상품이 없습니다.<br><br><a class="btn" href="#/list/all">쇼핑 계속하기</a>');
  return '<p class="breadcrumb">홈 &gt; 장바구니</p>' + pagePhoto("1001","장바구니","담은 상품의 실사 사진을 확인하세요") + '<h1 class="page-title">장바구니</h1>' +
  '<table class="tbl"><thead><tr><th>상품명</th><th class="hide-m">판매가</th><th>수량</th><th>합계</th><th>삭제</th></tr></thead><tbody>' +
  rows.map(function(r){
    return '<tr><td><div class="prod"><img src="' + r.it.img + '" alt=""><div><b><a href="#/item/' + r.it.id + '">' + esc(r.it.name) + '</a></b><small>' + CATS[r.it.cat] + ' · 예시가격</small></div></div></td>' +
    '<td class="hide-m">' + won(r.it.price) + '</td>' +
    '<td><input type="number" min="1" max="99" value="' + r.qty + '" onchange="setQty(\'' + r.it.id + '\',this.value)"></td>' +
    '<td><b>' + won(r.it.price * r.qty) + '</b></td>' +
    '<td><button class="del-btn" type="button" onclick="delItem(\'' + r.it.id + '\')">삭제</button></td></tr>';
  }).join("") + '</tbody></table>' +
  '<div class="total-box"><dl><dt>총 상품금액 (예시)</dt><dd>' + won(cartTotal()) + '</dd></dl>' +
  '<dl><dt>배송비</dt><dd>문의 후 확정</dd></dl>' +
  '<dl class="grand"><dt>예상 결제금액</dt><dd>' + won(cartTotal()) + '</dd></dl></div>' +
  '<div class="cart-btns"><button class="btn line big" type="button" onclick="clearCart()">장바구니 비우기</button><a class="btn line big" href="#/list/all">쇼핑 계속하기</a>' +
  '<a class="btn big" href="#/order">주문서 작성하기</a></div>';
}
window.setQty = function(id, v){
  var c = loadCart(); c[id] = Math.max(1, Math.min(99, parseInt(v,10) || 1)); saveCart(c); render();
};
window.delItem = function(id){ var c = loadCart(); delete c[id]; saveCart(c); render(); };

/* 주문서 (shop/orderform.php) */
function viewOrder(){
  var rows = cartRows();
  if (!rows.length) return '<h1 class="page-title">주문서 작성</h1>' + emptyPhoto("1012", '주문할 상품이 없습니다. 장바구니에 상품을 먼저 담아 주세요.<br><br><a class="btn" href="#/list/all">상품 보러가기</a>');
  return '<p class="breadcrumb">홈 &gt; 장바구니 &gt; 주문서 작성</p>' + pagePhoto("1012","주문서 작성","곤드레밥 조리 실사 사진") + '<h1 class="page-title">주문서 작성</h1>' +
  '<div class="notice-box">미리보기 페이지라 실제 결제·주문 접수는 되지 않습니다. 아래 내용을 입력하고 [주문 문의 내용 복사]를 누르면 문의 문구가 복사됩니다.</div>' +
  '<form class="order-form" id="order-form"><div>' +
    '<section class="form-sec"><h3>주문하시는 분</h3><div class="body">' +
    '<div class="frow"><label for="od-name">이름</label><input id="od-name" required placeholder="주문자 이름"></div>' +
    '<div class="frow"><label for="od-tel">휴대폰</label><input id="od-tel" required placeholder="010-0000-0000"></div>' +
    '<div class="frow"><label for="od-email">이메일</label><input id="od-email" type="email" placeholder="선택 입력"></div>' +
    '</div></section>' +
    '<section class="form-sec"><h3>받으시는 분</h3><div class="body">' +
    '<div class="frow"><label for="od-rname">이름</label><input id="od-rname" placeholder="수령인 이름"></div>' +
    '<div class="frow"><label for="od-addr">주소</label><input id="od-addr" placeholder="배송 주소"></div>' +
    '<div class="frow"><label for="od-memo">배송 메모</label><textarea id="od-memo" rows="3" placeholder="요청 사항이 있으면 적어 주세요"></textarea></div>' +
    '</div></section>' +
    '<section class="form-sec"><h3>결제 방법</h3><div class="body">' +
    '<p style="margin:0;color:#666">실제 판매 개시 후 그누보드(영카트)에서 무통장입금·카드결제 등을 설정합니다. 지금은 문의 후 안내합니다.</p>' +
    '</div></section></div>' +
    '<aside class="order-side"><h3>주문 상품</h3><table>' +
    rows.map(function(r){ return '<tr><td><span class="order-prod"><img src="' + r.it.img + '" alt="' + esc(r.it.name) + ' 실사 사진">' + esc(r.it.name) + ' × ' + r.qty + '</span></td><td>' + won(r.it.price * r.qty) + '</td></tr>'; }).join("") +
    '<tr><td>배송비</td><td>문의 후 확정</td></tr>' +
    '<tr><td><b>합계 (예시)</b></td><td style="color:#c0392b;font-size:18px">' + won(cartTotal()) + '</td></tr></table>' +
    '<button class="btn big" type="submit">주문 문의 내용 복사</button>' +
    '<p id="order-msg" style="color:#2f6b35;font-weight:700"></p></aside></form>';
}
function bindOrder(){
  var form = document.getElementById("order-form");
  if (!form) return;
  form.addEventListener("submit", function(e){
    e.preventDefault();
    var v = function(id){ return document.getElementById(id).value.trim(); };
    var lines = ["[정선나물랜드 주문 문의]",
      "주문자: " + v("od-name") + " / " + v("od-tel"),
      v("od-email") ? "이메일: " + v("od-email") : "",
      "수령인: " + (v("od-rname") || v("od-name")),
      "주소: " + v("od-addr"),
      v("od-memo") ? "메모: " + v("od-memo") : "",
      "--- 주문 상품 (예시가격) ---"];
    cartRows().forEach(function(r){ lines.push(r.it.name + " × " + r.qty + " = " + won(r.it.price * r.qty)); });
    lines.push("합계(예시): " + won(cartTotal()) + " / 배송비 문의 후 확정");
    var text = lines.filter(Boolean).join("\n"); var orders=lsGet("namulland_orders",[]); orders.unshift({no:"ORD"+Date.now(),date:new Date().toLocaleString("ko-KR"),name:v("od-name"),tel:v("od-tel"),addr:v("od-addr"),items:cartRows().map(function(r){return {id:r.it.id,name:r.it.name,qty:r.qty,price:r.it.price}}),total:cartTotal(),status:"문의접수",text:text}); lsSet("namulland_orders",orders);
    var done = function(){ document.getElementById("order-msg").textContent = "복사했습니다. 상품문의 게시판이나 전화로 보내 주세요."; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function(){ prompt("아래 내용을 복사해 주세요", text); });
    } else { prompt("아래 내용을 복사해 주세요", text); }
  });
}

/* 게시판 (bbs/board.php) */
function viewBoard(key, no){
  var b = BOARDS[key] || BOARDS.notice;
  var tabs = '<div class="board-tabs">' + Object.keys(BOARDS).map(function(k){
    return '<a class="' + (k === key ? "on" : "") + '" href="#/board/' + k + '">' + BOARDS[k].title + '</a>';
  }).join("") + '</div>';
  if (no) {
    var p = b.posts.filter(function(x){ return String(x.no) === String(no); })[0];
    if (!p) return emptyPhoto(BOARD_PHOTOS[key], '게시글을 찾을 수 없습니다.');
    return pagePhoto(BOARD_PHOTOS[key], b.title, "실사 사진") + '<h1 class="page-title">' + b.title + '</h1>' + tabs +
      '<article class="board-view"><h2>' + esc(p.title) + '</h2>' +
      '<div class="meta">작성자 관리자 · ' + p.date + '</div>' +
      '<div class="content">' + esc(p.body) + '</div></article>' +
      '<p style="margin-top:18px"><a class="btn line" href="#/board/' + key + '">목록</a></p>';
  }
  return pagePhoto(BOARD_PHOTOS[key], b.title, "실사 사진") + '<h1 class="page-title">' + b.title + '</h1>' + tabs + (key!=='notice'?'<form class="form-sec" onsubmit="return addBoardPost(event,\''+key+'\')"><div class="body"><div class="frow"><label>제목</label><input id="bp-title" required></div><div class="frow"><label>내용</label><textarea id="bp-body" rows="3" required></textarea></div><button class="btn" type="submit">글 등록 (로컬 저장)</button></div></form>':'') +
    '<table class="tbl"><thead><tr><th style="width:70px">번호</th><th>제목</th><th class="hide-m" style="width:120px">작성자</th><th style="width:110px">작성일</th></tr></thead><tbody>' +
    b.posts.map(function(p){
      return '<tr><td>' + p.no + '</td><td><span class="board-row"><img src="' + photoOf(BOARD_PHOTOS[key]) + '" alt="" loading="lazy"><a href="#/board/' + key + '/' + p.no + '">' + esc(p.title) + '</a></span></td>' +
      '<td class="hide-m">관리자</td><td>' + p.date + '</td></tr>';
    }).join("") + '</tbody></table>';
}

/* 로그인 (bbs/login.php 대응 안내) */
function viewLogin(){
  return '<div class="login-box"><img class="login-photo" src="' + photoOf("1001") + '" alt="정선 건곤드레 실사 사진"><h1>로그인</h1>' +
    '<p>회원 로그인은 그누보드(영카트)를 설치한 실제 서버에서 동작합니다. 이 미리보기 페이지에서는 로그인할 수 없습니다.</p>' +
    '<input placeholder="아이디" disabled><input type="password" placeholder="비밀번호" disabled>' +
    '<button class="btn big" type="button" disabled style="opacity:.55">로그인 (미리보기)</button>' +
    '<p style="font-size:12.5px">실제 운영 시: bbs/login.php, 회원가입 bbs/register.php</p></div>';
}

/* 라우터 */
function render(){
  var hash = location.hash.replace(/^#/, "") || "/";
  var parts = hash.split("/").filter(Boolean);
  var app = document.getElementById("app");
  itemTab = (parts[0] === "item") ? itemTab : "detail";
  if (!parts.length) app.innerHTML = viewHome();
  else if (parts[0] === "list") app.innerHTML = viewList(parts[1] || "all", "");
  else if (parts[0] === "search") app.innerHTML = viewList("all", decodeURIComponent(parts[1] || ""));
  else if (parts[0] === "item") app.innerHTML = viewItem(parts[1]);
  else if (parts[0] === "cart") app.innerHTML = viewCart();
  else if (parts[0] === "order") { app.innerHTML = viewOrder(); bindOrder(); }
  else if (parts[0] === "board") app.innerHTML = viewBoard(parts[1] || "notice", parts[2]);
  else if (parts[0] === "login") app.innerHTML = viewLogin();
  else if (parts[0] === "mypage") app.innerHTML = viewMypage();
  else if (parts[0] === "admin") app.innerHTML = viewAdmin();
  else app.innerHTML = viewHome();
  updateCartCount();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", render);
document.getElementById("search-form").addEventListener("submit", function(e){
  e.preventDefault();
  var q = document.getElementById("search-input").value.trim();
  location.hash = q ? "#/search/" + encodeURIComponent(q) : "#/list/all";
});
render();

/* ===== 마이페이지 / 관리자 (브라우저 로컬 저장, 실제 서버 인증 아님) ===== */
function profile(){return lsGet("namulland_profile",{name:"",tel:"",email:"",addr:""})}
function viewLogin(){
  var p=profile();
  return '<div class="login-box"><img class="login-photo" src="' + photoOf("1001") + '" alt="정선 건곤드레 실사 사진"><h1>로그인</h1><p>미리보기용 로컬 로그인입니다. 실제 회원 인증은 그누보드 서버 설치 후 동작합니다. 입력 정보는 이 브라우저에만 저장됩니다.</p>'+
  '<form onsubmit="return doLogin(event)"><input id="li-name" placeholder="이름" value="'+esc(p.name)+'" required><input id="li-tel" placeholder="휴대폰" value="'+esc(p.tel)+'">'+
  '<button class="btn big" type="submit">로그인하고 마이페이지로</button></form>'+
  '<p style="font-size:12.5px">관리자: 상단 [관리자] 메뉴 · 비밀번호 admin1234 (로컬 미리보기용, 실제 서버 인증 아님)</p></div>';
}
window.doLogin=function(e){e.preventDefault();var p=profile();p.name=document.getElementById("li-name").value.trim();p.tel=document.getElementById("li-tel").value.trim();lsSet("namulland_profile",p);sessionStorage.setItem("namulland_login","1");location.hash="#/mypage";return false;};
function viewMypage(){
  var p=profile(),orders=lsGet("namulland_orders",[]),wish=wishlist().map(byId).filter(Boolean),rows=cartRows();
  return pagePhoto("story","마이페이지","정선읍 전경 실사 사진") + '<h1 class="page-title">마이페이지</h1><div class="notice-box">주문/문의·찜·배송지·회원정보는 이 브라우저 로컬 저장으로 동작합니다.</div>'+
  '<section class="form-sec"><h3>회원정보 / 배송지 수정</h3><div class="body"><form onsubmit="return saveProfile(event)">'+
  '<div class="frow"><label>이름</label><input id="pf-name" value="'+esc(p.name)+'"></div>'+
  '<div class="frow"><label>휴대폰</label><input id="pf-tel" value="'+esc(p.tel)+'"></div>'+
  '<div class="frow"><label>이메일</label><input id="pf-email" type="email" value="'+esc(p.email)+'"></div>'+
  '<div class="frow"><label>배송지 주소</label><input id="pf-addr" value="'+esc(p.addr)+'"></div>'+
  '<button class="btn" type="submit">저장</button> <span id="pf-msg"></span></form></div></section>'+
  '<section class="sec"><div class="sec-head"><h2>주문/문의 내역 ('+orders.length+')</h2></div>'+
  (orders.length?'<table class="tbl"><thead><tr><th>주문번호</th><th>상품</th><th>합계</th><th>상태</th></tr></thead><tbody>'+orders.map(function(o){return '<tr><td>'+esc(o.no)+'<br><small>'+esc(o.date)+'</small></td><td>'+o.items.map(function(i){var it=byId(i.id);return (it?'<span class="order-prod"><img src="'+it.img+'" alt="">':"")+esc(i.name)+" × "+i.qty+(it?'</span>':"")}).join("<br>")+'</td><td>'+won(o.total)+'</td><td>'+esc(o.status)+'</td></tr>'}).join("")+'</tbody></table>':emptyPhoto("1012",'주문/문의 내역이 없습니다.'))+'</section>'+
  '<section class="sec"><div class="sec-head"><h2>찜한 상품 ('+wish.length+')</h2></div>'+(wish.length?'<ul class="sct">'+wish.map(itemCard).join("")+'</ul>':emptyPhoto("1004",'찜한 상품이 없습니다.'))+'</section>'+
  '<section class="sec"><div class="sec-head"><h2>장바구니 ('+rows.length+'종)</h2><a href="#/cart">장바구니 가기 +</a></div><p>합계 '+won(cartTotal())+'</p></section>';
}
window.saveProfile=function(e){e.preventDefault();lsSet("namulland_profile",{name:document.getElementById("pf-name").value,tel:document.getElementById("pf-tel").value,email:document.getElementById("pf-email").value,addr:document.getElementById("pf-addr").value});document.getElementById("pf-msg").textContent="저장했습니다.";return false;};

var adminEditId=null;
function viewAdmin(){
  if(sessionStorage.getItem("namulland_admin")!=="1"){
    return '<div class="login-box"><img class="login-photo" src="' + HERO + '" alt="정선 시장 말린 산나물 실사 사진"><h1>관리자 로그인</h1><p>접근 방법: 상단 [관리자] 메뉴<br>비밀번호: <b>admin1234</b><br>브라우저 로컬 미리보기용이며 실제 서버 인증이 아닙니다. 실제 운영 시 그누보드 관리자 계정을 사용하세요.</p>'+
    '<form onsubmit="return doAdminLogin(event)"><input id="ad-pw" type="password" placeholder="관리자 비밀번호" required><button class="btn big" type="submit">관리자 페이지 열기</button></form></div>';
  }
  var orders=lsGet("namulland_orders",[]),edit=adminEditId?byId(adminEditId):null;
  return pagePhoto("hero","관리자 페이지","정선 시장 말린 산나물 실사 사진") + '<h1 class="page-title">관리자 페이지</h1><div class="notice-box">상품·주문·공지 변경은 이 브라우저 로컬 저장(localStorage)에 실제 반영됩니다. 다른 기기/방문자에게는 보이지 않으며, 실제 운영은 그누보드 서버 관리자에서 합니다. <button class="del-btn" onclick="adminLogout()">로그아웃</button></div>'+
  '<section class="form-sec"><h3>'+(edit?'상품 수정: '+esc(edit.name):'상품 등록')+'</h3><div class="body"><form onsubmit="return saveItem(event)">'+
  '<div class="frow"><label>상품명</label><input id="ai-name" required value="'+(edit?esc(edit.name):'')+'"></div>'+
  '<div class="frow"><label>분류</label><select id="ai-cat">'+Object.keys(CATS).map(function(k){return '<option value="'+k+'"'+(edit&&edit.cat===k?' selected':'')+'>'+CATS[k]+'</option>'}).join("")+'</select><img id="ai-img-preview" class="admin-photo-preview" src="'+(edit?edit.img:photoOf("1001"))+'" alt="선택한 실사 사진 미리보기"></span></div>'+
  '<div class="frow"><label>가격</label><input id="ai-price" type="number" min="0" required value="'+(edit?edit.price:'')+'"></div>'+
  '<div class="frow"><label>시중가격</label><input id="ai-strike" type="number" min="0" value="'+(edit?edit.strike||0:0)+'"></div>'+
  '<div class="frow"><label>재고</label><input id="ai-stock" type="number" min="0" required value="'+(edit?edit.stock:10)+'"></div>'+
  '<div class="frow"><label>설명</label><input id="ai-desc" value="'+(edit?esc(edit.desc):'')+'"></div>'+
  '<div class="frow"><label>실사 사진</label><span><select id="ai-img" onchange="document.getElementById(\'ai-img-preview\').src=window.NAMUL_IMGS[this.value]">'+Object.keys(window.NAMUL_IMGS).map(function(k){return '<option value="'+k+'">실사 사진 '+k+'</option>'}).join("")+'</select><img id="ai-img-preview" class="admin-photo-preview" src="'+(edit?edit.img:photoOf("1001"))+'" alt="선택한 실사 사진 미리보기"></span></div>'+
  '<button class="btn" type="submit">'+(edit?'수정 저장':'상품 등록')+'</button> '+(edit?'<button class="btn line" type="button" onclick="adminEditId=null;render()">취소</button>':'')+
  '</form></div></section>'+
  '<section class="sec"><div class="sec-head"><h2>상품 관리 ('+ITEMS.length+')</h2></div><table class="tbl"><thead><tr><th>상품</th><th>가격</th><th>재고</th><th>관리</th></tr></thead><tbody>'+
  ITEMS.map(function(it){return '<tr><td><div class="prod"><img src="'+it.img+'" alt=""><b>'+esc(it.name)+'</b></div></td><td>'+won(it.price)+'</td><td><button onclick="chgStock(\''+it.id+'\',-1)">-</button> '+it.stock+' <button onclick="chgStock(\''+it.id+'\',1)">+</button></td><td><button onclick="adminEditId=\''+it.id+'\';render()">수정</button> <button class="del-btn" onclick="delAdminItem(\''+it.id+'\')">삭제</button></td></tr>'}).join("")+'</tbody></table></section>'+
  '<section class="sec"><div class="sec-head"><h2>주문/문의 목록 ('+orders.length+')</h2></div>'+
  (orders.length?'<table class="tbl"><thead><tr><th>주문</th><th>주문자</th><th>합계</th><th>상태</th><th>삭제</th></tr></thead><tbody>'+orders.map(function(o,i){return '<tr><td>'+esc(o.no)+'<br><small>'+o.items.map(function(x){return esc(x.name)+"×"+x.qty}).join(", ")+'</small></td><td>'+esc(o.name)+'<br>'+esc(o.tel)+'</td><td>'+won(o.total)+'</td><td><select onchange="setOrderStatus('+i+',this.value)">'+["문의접수","확인중","입금대기","배송준비","배송완료","취소"].map(function(s){return '<option'+(o.status===s?' selected':'')+'>'+s+'</option>'}).join("")+'</select></td><td><button class="del-btn" onclick="delOrder('+i+')">삭제</button></td></tr>'}).join("")+'</tbody></table>':emptyPhoto("hero",'주문/문의가 없습니다.'))+'</section>'+
  '<section class="form-sec"><h3>공지 등록</h3><div class="body"><form onsubmit="return addNotice(event)"><div class="frow"><label>제목</label><input id="an-title" required></div><div class="frow"><label>내용</label><textarea id="an-body" rows="3" required></textarea></div><button class="btn" type="submit">공지 등록</button></form>'+
  '<table class="tbl"><tbody>'+BOARDS.notice.posts.map(function(p){return '<tr><td>'+esc(p.title)+'</td><td>'+p.date+'</td><td><button class="del-btn" onclick="delNotice('+p.no+')">삭제</button></td></tr>'}).join("")+'</tbody></table></div></section>'+
  '<p><button class="btn line" onclick="resetLocalData()">로컬 변경 전체 초기화</button></p>';
}
window.doAdminLogin=function(e){e.preventDefault();if(document.getElementById("ad-pw").value==="admin1234"){sessionStorage.setItem("namulland_admin","1");render();}else alert("비밀번호가 다릅니다. (미리보기용 admin1234)");return false;};
window.adminLogout=function(){sessionStorage.removeItem("namulland_admin");render();};
window.saveItem=function(e){e.preventDefault();var v=function(id){return document.getElementById(id).value};
 var data={name:v("ai-name"),cat:v("ai-cat"),price:+v("ai-price"),strike:+v("ai-strike"),stock:+v("ai-stock"),desc:v("ai-desc"),img:window.NAMUL_IMGS[v("ai-img")]};
 if(adminEditId){var ov=lsGet("namulland_item_overrides",{});ov[adminEditId]=Object.assign({},ov[adminEditId],data);lsSet("namulland_item_overrides",ov);
   var custom=lsGet("namulland_custom_items",[]);custom=custom.map(function(it){return it.id===adminEditId?Object.assign(it,data):it});lsSet("namulland_custom_items",custom);
   Object.assign(byId(adminEditId),data);adminEditId=null;}
 else{var it=Object.assign({id:String(Date.now()),icon:"new",ship:"배송비 별도 · 문의 후 확정",credit:"관리자 등록 상품",detail:data.desc},data);
   var c=lsGet("namulland_custom_items",[]);c.push(it);lsSet("namulland_custom_items",c);ITEMS.push(it);}
 render();return false;};
window.delAdminItem=function(id){if(!confirm("삭제할까요?"))return;var d=lsGet("namulland_item_deleted",[]);if(d.indexOf(id)<0)d.push(id);lsSet("namulland_item_deleted",d);ITEMS=ITEMS.filter(function(i){return i.id!==id});render();};
window.chgStock=function(id,d){var it=byId(id);it.stock=Math.max(0,(it.stock||0)+d);var ov=lsGet("namulland_item_overrides",{});ov[id]=Object.assign({},ov[id],{stock:it.stock});lsSet("namulland_item_overrides",ov);
 var c=lsGet("namulland_custom_items",[]).map(function(x){if(x.id===id)x.stock=it.stock;return x});lsSet("namulland_custom_items",c);render();};
window.setOrderStatus=function(i,s){var o=lsGet("namulland_orders",[]);o[i].status=s;lsSet("namulland_orders",o);render();};
window.delOrder=function(i){var o=lsGet("namulland_orders",[]);o.splice(i,1);lsSet("namulland_orders",o);render();};
window.addNotice=function(e){e.preventDefault();var no=Math.max.apply(null,BOARDS.notice.posts.map(function(p){return p.no}).concat([0]))+1;
 BOARDS.notice.posts.unshift({no:no,title:document.getElementById("an-title").value,date:new Date().toISOString().slice(0,10),body:document.getElementById("an-body").value});saveBoards();render();return false;};
window.delNotice=function(no){BOARDS.notice.posts=BOARDS.notice.posts.filter(function(p){return p.no!==no});saveBoards();render();};
window.resetLocalData=function(){if(!confirm("로컬 변경을 초기화할까요?"))return;["namulland_item_overrides","namulland_item_deleted","namulland_custom_items","namulland_board_posts"].forEach(function(k){localStorage.removeItem(k)});location.reload();};

window.addBoardPost=function(e,key){e.preventDefault();var b=BOARDS[key];var no=Math.max.apply(null,b.posts.map(function(p){return p.no}).concat([0]))+1;
b.posts.unshift({no:no,title:document.getElementById("bp-title").value,date:new Date().toISOString().slice(0,10),body:document.getElementById("bp-body").value});saveBoards();render();return false;};
window.clearCart=function(){saveCart({});render();};
