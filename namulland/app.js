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
   img:"https://upload.wikimedia.org/wikipedia/commons/c/cf/Dried_gondre.jpg", credit:"사진: 산삼이, CC BY 2.0 kr (Wikimedia Commons)",
   detail:"건곤드레는 충분히 불린 뒤 삶아서 사용합니다.\n\n- 보관: 직사광선을 피해 서늘하고 건조한 곳\n- 먹는 법: 곤드레밥, 들기름 나물무침, 된장국\n- 중량·가격은 예시이며 실제 상품 정보는 문의 후 확정합니다."},
  {id:"1002", cat:"dried", name:"정선 건취나물 100g", desc:"향이 진한 참취를 말린 건취나물. 불려서 무치면 밥반찬으로 좋습니다.", price:11000, strike:0, icon:"hit", ship:"배송비 별도 · 문의 후 확정",
   img:"https://upload.wikimedia.org/wikipedia/commons/6/62/Dried_chamchwi.jpg", credit:"사진: 산삼이, CC BY 2.0 kr (Wikimedia Commons)",
   detail:"건취나물은 물에 불려 삶은 뒤 양념에 무쳐 드세요.\n\n- 보관: 밀봉하여 건조한 곳\n- 먹는 법: 취나물무침, 취나물밥, 국거리\n- 중량·가격은 예시입니다."},
  {id:"1003", cat:"fresh", name:"곰취 (생잎, 계절상품)", desc:"넓은 잎에 향이 좋은 곰취. 쌈과 장아찌로 즐기는 봄 산나물입니다.", price:9000, strike:0, icon:"new", ship:"계절·재고 문의 필요",
   img:"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Ligularia_fischeri_in_Mount_Senjo_1999-07-24.jpg/960px-Ligularia_fischeri_in_Mount_Senjo_1999-07-24.jpg", credit:"사진: Alpsdake, CC0 (Wikimedia Commons) · 생육 참고 사진",
   detail:"곰취는 계절에 따라 출하 시기가 달라집니다. 주문 전 재고를 문의해 주세요.\n\n- 먹는 법: 쌈, 곰취장아찌, 데쳐서 무침\n- 사진은 생육 참고 사진입니다."},
  {id:"1004", cat:"fresh", name:"참나물 (생, 계절상품)", desc:"은은한 향의 참나물. 살짝 데쳐 무치거나 샐러드로 드세요.", price:8000, strike:0, icon:"", ship:"계절·재고 문의 필요",
   img:"https://upload.wikimedia.org/wikipedia/commons/5/5b/Chamnamul_muchim_%28Pimpinella_brachycarpa%29.jpg", credit:"사진: parkyang1021, CC BY 2.5 (Wikimedia Commons) · 조리 예시 사진",
   detail:"참나물은 향이 연해 오래 익히지 않는 것이 좋습니다.\n\n- 먹는 법: 참나물무침, 겉절이, 파스타\n- 사진은 조리 예시입니다."},
  {id:"1005", cat:"fresh", name:"더덕 (생더덕)", desc:"향이 진한 더덕. 껍질을 벗겨 구이·무침으로 드세요.", price:18000, strike:22000, icon:"best", ship:"배송비 별도 · 문의 후 확정",
   img:"https://thumb.wikimedia.org/wikipedia/commons/thumb/9/97/Codonopsis_lanceolata_%28bud_s2%29.jpg/960px-Codonopsis_lanceolata_%28bud_s2%29.jpg", credit:"사진: Alpsdake, CC BY-SA 4.0 (Wikimedia Commons) · 생육 참고 사진",
   detail:"더덕은 껍질을 벗기고 방망이로 두드려 양념구이로 드시면 향이 좋습니다.\n\n- 보관: 냉장 보관, 빠른 섭취 권장\n- 사진은 생육 참고 사진입니다."},
  {id:"1006", cat:"fresh", name:"도라지 뿌리", desc:"쓴맛을 빼고 무치거나 볶아 먹는 도라지 뿌리입니다.", price:10000, strike:0, icon:"", ship:"배송비 별도 · 문의 후 확정",
   img:"https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Root_of_platycodon_grandiflorus.jpg/960px-Root_of_platycodon_grandiflorus.jpg", credit:"사진: Asfreeas, CC BY 3.0 (Wikimedia Commons)",
   detail:"도라지는 소금물에 주물러 쓴맛을 뺀 뒤 사용하세요.\n\n- 먹는 법: 도라지무침, 도라지볶음, 정과"},
  {id:"1007", cat:"mushroom", name:"표고버섯", desc:"향과 식감이 좋은 표고버섯. 볶음·국·전골에 두루 쓰입니다.", price:15000, strike:0, icon:"hit", ship:"배송비 별도 · 문의 후 확정",
   img:"https://upload.wikimedia.org/wikipedia/commons/6/61/Shiitake_%28Lentinula_edodes%29.jpg", credit:"사진: Edruska, CC BY-SA 3.0 (Wikimedia Commons)",
   detail:"표고버섯은 기둥을 떼고 결대로 찢어 사용하세요.\n\n- 보관: 냉장 보관 또는 말려서 보관\n- 먹는 법: 버섯볶음, 전골, 장조림"},
  {id:"1008", cat:"mushroom", name:"능이버섯 (계절상품)", desc:"향이 강한 가을 버섯 능이. 재고는 문의 후 확인해 주세요.", price:45000, strike:0, icon:"best", ship:"계절·재고 문의 필요",
   img:"https://thumb.wikimedia.org/wikipedia/commons/thumb/3/32/Habichtspilz-Sarcodon-imbricatus.jpg/960px-Habichtspilz-Sarcodon-imbricatus.jpg", credit:"사진: Holger Krisp, CC BY 3.0 (Wikimedia Commons)",
   detail:"능이버섯은 채취 시기에 따라 재고가 크게 달라집니다. 주문 전 반드시 문의해 주세요.\n\n- 먹는 법: 능이백숙, 능이볶음, 능이전골"},
  {id:"1009", cat:"dried", name:"건고사리 100g", desc:"불려서 볶아 먹는 건고사리. 비빔밥 재료로도 좋습니다.", price:13000, strike:0, icon:"", ship:"배송비 별도 · 문의 후 확정",
   img:"https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Korean_sesame-infused_fern_dish.jpg/960px-Korean_sesame-infused_fern_dish.jpg", credit:"사진: Joe Mabel, CC BY-SA 3.0 (Wikimedia Commons) · 조리 예시 사진",
   detail:"건고사리는 충분히 불리고 삶은 뒤 볶아 드세요.\n\n- 먹는 법: 고사리볶음, 비빔밥, 육개장\n- 사진은 조리 예시입니다."},
  {id:"1010", cat:"gift", name:"정선 산채 모둠 선물세트", desc:"건나물을 골고루 담은 선물용 모둠 구성입니다. 구성은 문의 후 확정합니다.", price:39000, strike:49000, icon:"best", ship:"선물 포장 문의 가능",
   img:"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Korean_mountain_vegetable.jpg/960px-Korean_mountain_vegetable.jpg", credit:"사진: Downtowngal, CC BY-SA 4.0 (Wikimedia Commons)",
   detail:"선물세트 구성품과 포장 방식은 문의 후 확정합니다.\n\n- 명절·감사 선물용\n- 대량 주문은 별도 문의"},
  {id:"1011", cat:"pickle", name:"깻잎장아찌", desc:"간장 양념에 절인 깻잎장아찌. 밥반찬으로 바로 드실 수 있습니다.", price:9000, strike:0, icon:"new", ship:"배송비 별도 · 문의 후 확정",
   img:"https://upload.wikimedia.org/wikipedia/commons/f/fd/Kkaennip-jangajji_2.jpg", credit:"사진: 굿바이 조미료, CC BY 2.0 kr (Wikimedia Commons)",
   detail:"개봉 후에는 냉장 보관해 주세요.\n\n- 먹는 법: 밥반찬, 쌈 곁들임"},
  {id:"1012", cat:"pickle", name:"곤드레밥 재료 세트", desc:"집에서 곤드레밥을 지을 수 있는 재료 구성입니다.", price:16000, strike:0, icon:"", ship:"배송비 별도 · 문의 후 확정",
   img:"https://upload.wikimedia.org/wikipedia/commons/b/bd/Gondrebap_%28gondre_rice%29_%28Cirsium_setidens%29_Korean_thistle.jpg", credit:"사진: 방신애, CC BY 4.0 (Wikimedia Commons) · 조리 예시 사진",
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

var HERO = "https://upload.wikimedia.org/wikipedia/commons/3/35/Korea-Jeongseon-Dried_wild_mountain_vegetable_called_namul_at_a_market-01.jpg";
var STORY = "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Panoramic_view_of_Jeongseon-eup.jpg/1280px-Panoramic_view_of_Jeongseon-eup.jpg";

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

function iconHtml(it){
  if (it.icon === "hit") return '<span class="icon-hit">HIT</span>';
  if (it.icon === "new") return '<span class="icon-new">NEW</span>';
  if (it.icon === "best") return '<span class="icon-best">추천</span>';
  return "";
}
function itemCard(it){
  return '<li><div class="thumb">' + iconHtml(it) +
    '<a href="#/item/' + it.id + '"><img src="' + it.img + '" alt="' + esc(it.name) + '" loading="lazy"></a></div>' +
    '<div class="info"><span class="cate">' + CATS[it.cat] + '</span>' +
    '<a class="name" href="#/item/' + it.id + '">' + esc(it.name) + '</a>' +
    '<p class="desc">' + esc(it.desc) + '</p>' +
    '<div class="price">' + (it.strike ? '<span class="strike">' + won(it.strike) + '</span>' : '') +
    '<span class="won">' + won(it.price) + '</span> <span class="unit">(예시가격)</span></div>' +
    '<div class="ship">' + esc(it.ship) + '</div></div></li>';
}
function section(title, sub, items, more){
  return '<section class="sec"><div class="sec-head"><h2>' + title + '</h2><p>' + sub + '</p>' +
    (more ? '<a href="' + more + '">더보기 +</a>' : '') + '</div>' +
    '<ul class="sct">' + items.map(itemCard).join("") + '</ul></section>';
}
function boardPreview(key){
  var b = BOARDS[key];
  return '<div><h2>' + b.title + '<a href="#/board/' + key + '">더보기 +</a></h2><ul>' +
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
      return '<a href="#/list/' + k + '">' + CATS[k] + '<small>상품 ' + n + '개</small></a>';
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
    '<h1 class="page-title">' + esc(title) + '</h1>' +
    '<div class="list-tools"><span class="total">총 <b>' + items.length + '</b>개 상품</span>' +
    '<span class="sort">' + sorts.map(function(s){
      return '<button type="button" class="' + (sortMode === s[0] ? "on" : "") + '" onclick="setSort(\'' + s[0] + '\')">' + s[1] + '</button>';
    }).join("") + '</span></div>' +
    (items.length ? '<ul class="sct">' + items.map(itemCard).join("") + '</ul>'
                  : '<div class="empty">등록된 상품이 없습니다.<br><a href="#/list/all">전체상품 보기</a></div>');
}
window.setSort = function(m){ sortMode = m; render(); };

/* 상품상세 (shop/item.php) */
var itemTab = "detail";
function viewItem(id){
  var it = byId(id);
  if (!it) return '<div class="empty">상품을 찾을 수 없습니다.</div>';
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
  if (!rows.length) return '<h1 class="page-title">장바구니</h1><div class="empty">장바구니에 담긴 상품이 없습니다.<br><br><a class="btn" href="#/list/all">쇼핑 계속하기</a></div>';
  return '<p class="breadcrumb">홈 &gt; 장바구니</p><h1 class="page-title">장바구니</h1>' +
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
  '<div class="cart-btns"><a class="btn line big" href="#/list/all">쇼핑 계속하기</a>' +
  '<a class="btn big" href="#/order">주문서 작성하기</a></div>';
}
window.setQty = function(id, v){
  var c = loadCart(); c[id] = Math.max(1, Math.min(99, parseInt(v,10) || 1)); saveCart(c); render();
};
window.delItem = function(id){ var c = loadCart(); delete c[id]; saveCart(c); render(); };

/* 주문서 (shop/orderform.php) */
function viewOrder(){
  var rows = cartRows();
  if (!rows.length) return '<h1 class="page-title">주문서 작성</h1><div class="empty">주문할 상품이 없습니다. 장바구니에 상품을 먼저 담아 주세요.<br><br><a class="btn" href="#/list/all">상품 보러가기</a></div>';
  return '<p class="breadcrumb">홈 &gt; 장바구니 &gt; 주문서 작성</p><h1 class="page-title">주문서 작성</h1>' +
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
    rows.map(function(r){ return '<tr><td>' + esc(r.it.name) + ' × ' + r.qty + '</td><td>' + won(r.it.price * r.qty) + '</td></tr>'; }).join("") +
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
    var text = lines.filter(Boolean).join("\n");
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
    if (!p) return '<div class="empty">게시글을 찾을 수 없습니다.</div>';
    return '<h1 class="page-title">' + b.title + '</h1>' + tabs +
      '<article class="board-view"><h2>' + esc(p.title) + '</h2>' +
      '<div class="meta">작성자 관리자 · ' + p.date + '</div>' +
      '<div class="content">' + esc(p.body) + '</div></article>' +
      '<p style="margin-top:18px"><a class="btn line" href="#/board/' + key + '">목록</a></p>';
  }
  return '<h1 class="page-title">' + b.title + '</h1>' + tabs +
    '<table class="tbl"><thead><tr><th style="width:70px">번호</th><th>제목</th><th class="hide-m" style="width:120px">작성자</th><th style="width:110px">작성일</th></tr></thead><tbody>' +
    b.posts.map(function(p){
      return '<tr><td>' + p.no + '</td><td><a href="#/board/' + key + '/' + p.no + '">' + esc(p.title) + '</a></td>' +
      '<td class="hide-m">관리자</td><td>' + p.date + '</td></tr>';
    }).join("") + '</tbody></table>';
}

/* 로그인 (bbs/login.php 대응 안내) */
function viewLogin(){
  return '<div class="login-box"><h1>로그인</h1>' +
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
