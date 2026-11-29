/* ==========================================================
   js/jacket.js

   再生中のジャケット写真を、タップで大きく表示する画面です。

   竹弘の要望(2026-09-13、棚③の11番):
       「再生中のアルバムをタップで特大表示(画像がある時だけ)」

   ------------------------------------------------------------
   【この版(v204)でやること / やらないこと】

       やる     … タップで大きく見る
       やらない … ジャケ写の差し替え(カメラで撮る)
                  画像が無い曲に薄いカメラアイコンを出す

   差し替えとカメラアイコンは竹弘の指示で「次のブラッシュアップ」に
   回しました(CLAUDE.md の未実装リストに登録済み)。この画面の
   **アーティスト名の下**に、その時ボタンを2つ置く予定です。

   ------------------------------------------------------------
   【今の形(v257〜v258。①-1 特大表示のジャケ)】

   置き場所 … 置き方 A(竹弘の指定 2026-10-25)。ジャケは上半分の角丸
              カードの中いっぱい。曲名・アーティストは、その下の曲一覧の
              操作パネルの段の真ん中。ボタンは、曲一覧のいちばん上の行の欄の
              真ん中(v258。「1. 大きさと置き場所」)
   長い名前 … タッチで横に流して全文を見せる(v258。メニュー画面と同じ)
   画質     … 開いた瞬間は DB の「中くらいの箱」(cover_art_mid。480点。v261)を
              出し、静かな時に曲のファイルから元のジャケを読み直して、
              ふわっと鮮明な絵に入れ替える(「3-1. 元のファイルから読み直す」)
              自作ジャケは読み直す元が無いので、DB の「大きい箱」
              (cover_art_custom_big。1080点まで)を出す(v260 = ①-2。
              どの絵かは js/list-view.js の getTrackCoverBig)
   注意書き … 上書きの確認などの赤い文字は、曲名・アーティストの2行の
              場所に出す(その間だけ2行を隠す)
   カメラ   … 📷 のアプリ内カメラ(1920×1080・ピンチで拡大)は js/jacket-camera.js
              (v262 = ①-3 で切り出した。「3-3.」)
   拡大     … 枠の大きさは変えず、枠の中でジャケをピンチで拡大・縮小する(v296)。
              上限は絵の細かさで決める(2〜3倍)。拡大中は指1本で絵を動かせ、
              タップすると1倍に戻る(閉じない)。「3-5. 拡大・縮小(ピンチ)」

   原寸を DB に保存しないのは竹弘の判断(2026-08-08。1曲500KB〜1MBで、
   数百曲だと DB が数百MBに膨れる)。だから鮮明な絵は「開いている間だけ」
   持ち、閉じたらすぐ手放します。

   経緯 → devlog/ジャケ写.md
   ========================================================== */


// ==========================================================
// 1. 大きさと置き場所の決め方(v257 で作り直した。置き方 A。v258 で文字とボタンを段の真ん中へ)
// ==========================================================
/*
竹弘の指定(2026-10-25。置き方 A):

    ジャケ                       … 上半分の角丸カード(#upper-area)の中いっぱい
    曲名・アーティスト・ボタン   … その下の、曲一覧の操作パネル(🔁⇅⏮■⏭🐇↩)と
                                   曲一覧のいちばん上の行の欄まで。その下の行には被せない
    グレーの幕・縁取り・影       … 今のまま(竹弘「グレー画面上で浮いた感じの表現も
                                   気に入っているのでそのままに」)

    竹弘:「決して、今のメニューレイアウトを変えたいという内容ではありません」
    → 動かすのは特大表示だけ。上半分と曲一覧の作りには触りません。

竹弘の指定(2026-11-01。v257 を実機で見て):

    操作パネルを1段目、曲一覧を2段目以降とした時、
        曲名・アーティスト … 1段目の中に収め、上下・左右とも真ん中に
                             (下段の角丸の中に収める。v257 は曲名の上がカードの縁
                              ぎりぎりで、長い曲名は左右がカードから少しはみ出していた)
        ボタン 🖼️ 📁 📷    … 2段目(曲一覧のいちばん上の行の欄)の真ん中に
        長い名前           … メニュー画面と同じく、タッチで流して全体を読める(「4. 受け口」)

    竹弘:「1段目、2段目の中で、ズレていたり、はみ出ていたりする事の方が
           見た目が気になる事がわかった」

    ⚠️ 「1段目」の数え方が v257 までと違います。v257 までのコメントと CLAUDE.md の
       「曲一覧の1段目」は、曲一覧のいちばん上の行(= 竹弘の今の数え方の2段目)でした。
       取り違えないよう、ここから下では「操作パネルの段」「曲一覧のいちばん上の行」と書きます。

【曲一覧の上から2行目より下に被せない理由(竹弘 2026-10-25)】

 いちばん上の行に今の曲が居れば、その名前は特大表示に出ている。2曲目以降は 🎵 を押すと
 上から2行目に来る(js/list-follow.js の「上から2段目」)。だから、いちばん上の行までは隠してよい。

【決め方 ―― layoutJacketBig() が、開くたびに本物の画面を測ります】

    ① ジャケの一辺 = 上半分のカードの短い辺 − 内側の余白(JACKET_BIG_INSET_PX)× 2
       カードの真ん中に置く
    ② 曲名・アーティストの箱 = 操作パネルの段と同じ場所・同じ大きさ(findJacketNamesSlot)。
       2行は、その中で上下・左右とも真ん中に並ぶ(c014.html の #jacket-big-names)
    ③ ボタンの行 = 曲一覧のいちばん上の行の欄と同じ場所・同じ大きさ(findJacketButtonSlot)。
       ボタンは、その中で上下・左右とも真ん中に並ぶ

 ⚠️ 足し算で決め打ちしません。段や行の場所・高さは、書体や端末で数pxずつ変わるためです
    (足し算の見積もりが実測と6pxずれたことがある。devlog/ジャケ写.md)。
 ⚠️ 文字とボタンはジャケの続きに並べず、段の場所へ直接置きます(v258)。だから
    ジャケの大きさとは関係なく、いつも段の真ん中に来ます。
 ⚠️ ジャケの大きさを変えると、DB の絵を「何点で出すか」も変わります。鮮明さは
    「3-1. 元のファイルから読み直す」が受け持つので、ここでは気にしなくてよい。
 ⚠️ 置き場所を変えたら sandbox/measure-jacket-layout.html で測り直すこと。
    あのページは、この下の layoutJacketBig() などをこのファイルから取り出して、
    本物の c014.html の画面の上でそのまま動かします。
*/

/*
ジャケの外側と、上半分のカードの外側の間(px)です。

カードの角丸(18px)はジャケの角丸(10px)より大きいので、ぴったり重ねると
ジャケの角が、カードの丸い角から少しはみ出して見えます。4px 内側に入れると、
角までカードの中に収まります(計算では 2.4px 以上で収まる。少し余裕を持たせた)。
*/
const JACKET_BIG_INSET_PX = 4;

/*
ジャケの縁取りの太さ(px)。c014.html の #jacket-big の border と同じ数字です。

鮮明な絵を「何点でほどくか」を決める時に、縁取りの内側の大きさを出すために使います
(「3-1.」の startJacketReload)。⚠️ CSS の border を変えたら、ここも一緒に変えること。
*/
const JACKET_BIG_BORDER_PX = 3;

/*
曲一覧の1行の高さが測れなかった時(一覧が空・検索で隠れている時など)に使う値です。
c014.html の .music-row の height と同じ数字です(ボタンの行を置く欄の高さ。findJacketButtonSlot)。
*/
const JACKET_BIG_ROW_FALLBACK_PX = 56;

/*
それでも小さくしすぎない下限です。画面の低い端末で、ジャケットが
豆粒になって何が写っているか分からなくなるのを防ぎます。
*/
const JACKET_BIG_MIN_SIZE_PX = 120;

/*
ボタンとボタンの間隔(px)です。

⚠️ **CSSではなくここで決めます(v213)。** ボタンの幅を
   「(ジャケット幅 − 間隔×2) ÷ 3」で計算するので、**間隔の数字を
   CSSとJSの2か所に書くと、片方を直した時にボタンがはみ出します。**
   ここで決めた値を、CSS変数として渡します。
*/
const JACKET_BUTTON_GAP_PX = 8;

/*
⚠️⚠️ **ボタン(正方形)の一辺の上限です(v214)。**

竹弘の指定(2026-09-21):

    「今縦長長方形のボタンを正方形にしてもらえないか。ジャケットの
      正方形に対して、見栄えが悪い為。ボタンを正方形にすることで
      高さを削減し、その分だけでいいので警告メッセージがギリギリ
      なので上にずらして欲しい」

【なぜ上限が要るのか ―― 実測で分かったこと】

「ジャケット幅 ÷ 3」で決めた幅は、竹弘の端末で **64px**、
高さは **52px** でした(`sandbox/measure-jacket-layout.html` で実測)。
つまり実際は**横長**です。

    そのまま正方形にすると 64×64 → **高さが12px増える**
    → 警告メッセージがさらに下がり、**逆効果**

そこで一辺に上限を設け、**高さが増えないところで正方形にします。**

    竹弘の端末   幅64 → 48×48   高さ 52 → 48(4px 節約)
    小さい画面   幅41 → 41×41   高さ 51 → 41(10px 節約)

⚠️ **48px は、指で押せる大きさの目安としてもちょうど下限**です
   (これより小さくすると押し間違いが増えます)。走りながら操作する
   アプリなので、ここは削りすぎないこと。

⚠️ (v258)ボタンは曲一覧のいちばん上の行の欄(高さ 56px)の真ん中に置きます。
   48px なら上下に 4px ずつ空いて、行の中に収まります。上限を上げる時は
   行からはみ出さないか、sandbox/measure-jacket-layout.html で測り直すこと。
*/
const JACKET_BUTTON_MAX_PX = 48;


// ==========================================================
// 2. 画面の部品
// ==========================================================
const jacketPanelEl      = document.getElementById("jacket-panel");
const jacketPanelInnerEl = document.getElementById("jacket-panel-inner");
const jacketBigEl        = document.getElementById("jacket-big");
const jacketBigTitleEl   = document.getElementById("jacket-big-title");
const jacketBigArtistEl  = document.getElementById("jacket-big-artist");

/*
曲名・アーティストの文字そのもの(中の <span>)です(v258)。

外側の jacketBigTitleEl / jacketBigArtistEl は「窓」で、文字はこの span に入れます。
タッチした時は、窓の中でこの span を横にずらして全文を見せます
(js/list-view.js の triggerMarquee。メニュー画面の曲名と同じ作り)。
⚠️ 文字を窓に直接入れると(textContent)、中の span ごと消えて流せなくなります。
*/
const jacketBigTitleTextEl  = document.getElementById("jacket-big-title-text");
const jacketBigArtistTextEl = document.getElementById("jacket-big-artist-text");

/*
曲名とアーティストの2行を包む箱です(v257)。赤い注意書きは、この箱の
真ん中に重ねて出します(showJacketWarning)。
v258 から、この箱を操作パネルの段と同じ場所・大きさに置きます(layoutJacketBig)。
*/
const jacketBigNamesEl   = document.getElementById("jacket-big-names");

// ---- 差し替え機能の部品(v207で追加、v208で3ボタン化) ----
const jacketBtnOriginalEl = document.getElementById("jacket-btn-original");
const jacketBtnMyFileEl   = document.getElementById("jacket-btn-myfile");
const jacketBtnCameraEl   = document.getElementById("jacket-btn-camera");

// 撮った / 選んだ直後の確認ボタン(v208)
const jacketBigButtonsEl     = document.getElementById("jacket-big-buttons");
const jacketConfirmButtonsEl = document.getElementById("jacket-confirm-buttons");
const jacketBtnAcceptEl      = document.getElementById("jacket-btn-accept");
const jacketBtnRetryEl       = document.getElementById("jacket-btn-retry");
const jacketBtnCancelEl      = document.getElementById("jacket-btn-cancel");

// アートワークの選び直しと、上書きの確認(v210)
const jacketArtworkButtonsEl   = document.getElementById("jacket-artwork-buttons");
const jacketOverwriteButtonsEl = document.getElementById("jacket-overwrite-buttons");
const jacketBtnOverwriteEl     = document.getElementById("jacket-btn-overwrite");
const jacketBtnOverwriteCancelEl = document.getElementById("jacket-btn-overwrite-cancel");
const jacketWarningEl          = document.getElementById("jacket-warning");

// アプリ内カメラ(v212)
const jacketCameraButtonsEl    = document.getElementById("jacket-camera-buttons");
const jacketBtnShootEl         = document.getElementById("jacket-btn-shoot");
const jacketBtnCameraCancelEl  = document.getElementById("jacket-btn-camera-cancel");

// 見えないファイル選択(v208で2つに分けた)
const jacketMyFileInputEl = document.getElementById("jacket-myfile-input");
/*
⚠️ v213で「標準のカメラアプリ用の入力」を廃止しました。
   📷 はアプリ内カメラ(生映像)になり、使えない時も標準アプリへは
   切り替えません(竹弘の指定)。カメラが使えない端末では
   📁 マイファイルから、カメラアプリで撮った写真を選べます。
*/

/*
⚠️⚠️ **今どの曲を開いているかを、ここで覚えておきます(v207)。**

【なぜ currentTrackId を使ってはいけないのか】

『📷 差し替え』を押すとカメラアプリに切り替わり、竹弘が写真を
撮って戻ってくるまでに**何秒もかかります。** その間もノリRunは
鳴り続けているので、**曲が次に繋がっていることがあります。**

そこで currentTrackId を見て保存すると、**撮った写真が「今鳴って
いる別の曲」に付いてしまいます。** 画面には最初に開いた曲の名前が
出ているのに、中身は違う曲に書かれる ―― いちばん気づきにくい
種類の事故です。

だから「パネルを開いた時の曲」をここに控えておき、保存はその曲に
対して行います。
*/
let jacketViewTrackId = null;

/*
⚠️ **まだ保存していない画像を、ここで預かります(v208)。**

撮った(選んだ)直後は、すぐDBへ書かずに**この変数に置いたまま
ジャケット枠に映します。** 竹弘が ✓ を押して初めて保存します。

【なぜ即保存しないのか】

竹弘の当初案は「📷 を押したら『ジャケ写に設定する』『カメラで
撮影する』の2択」でした。その「設定する」という一手間が欲しい
感覚は正しく、**撮った瞬間に上書きされるのは怖い**からです。
ただ、それは押す前ではなく**撮った後**に置く方が自然で、
しかも「今ジャケットが何に設定されているか」に左右されません。

⚠️ 中身は**すでに「大きい箱」の大きさ(COVER_ART_BIG_SIZE = 1080点まで)へ
   縮小済み**です(v260。v208〜v259 は480px)。確認の段階で原寸を抱えておくと、
   大きな写真でメモリを無駄に使うためです。小さい箱(160点)は、保存する時に
   ここから作ります(applyJacketPending)。
*/
let jacketPendingBlob = null;

/*
その画像をどこから持ってきたか("camera" か "myfile")。
確認ボタンの真ん中を「📷 撮り直す」にするか「📁 選び直す」に
するかを決めるためだけに使います。
*/
let jacketPendingSource = "";

/*
⚠️ **この画面が今どのボタンの行を出しているか(v210)。**

    "normal"    🖼️ 📁 📷              ふつう
    "confirm"   ✓/⚠️ 📷 ✕            撮った / 選んだ直後
    "artwork"   [元][自作] ✕          アートワークの選び直し
    "overwrite" 🗑️ ✕ + 赤い注意書き   上書きの最終確認

【なぜ状態を変数で持つのか】

v207では「旗を持たない(データだけで決める)」方針を書きましたが、
あれは**どの画像を見せるか**という"データ"の話です。
こちらは**画面がどの段階にいるか**という別の話で、データからは
決められません(「アートワークの選び直しを開いているか」は、
どこにも書かれていないため)。

⚠️ **代わりに、出す行を決める場所を refreshJacketButtons() の
   1か所だけにしてあります。** あちこちで display を触ると、
   「2つの行が同時に出る」という事故が必ず起きます。
*/
let jacketUiState = "normal";

/*
⚠️ カメラの状態(動いているカメラ jacketCameraStream・使いたいかの旗 jacketCameraWanted・
   ズーム jacketCameraZoom)は、v262(①-3)から js/jacket-camera.js にあります。
*/

/*
上半分のエリアです。大きさの上限を決めるために、実際の高さを
測るのに使います。

⚠️ js/config.js には上半分そのものを指す変数が無かったので、
   ここで取っています。**#upper-area は検索モードで縮むことが
   あります**(v140)が、その時は曲一覧が上に来ているので
   ジャケットは押せません。だから測る時はいつも通常の高さです。
*/
const jacketUpperAreaEl = document.getElementById("upper-area");

/*
曲一覧の窓枠です(v257)。ボタンの行を置く「曲一覧のいちばん上の行の欄」が
どこにあるかを測るのに使います(findJacketButtonSlot)。

⚠️ 名前は jacket で始めています。js/config.js などに同じ名前の const が
   あると、読み込んだ瞬間にエラーになり、このファイルが丸ごと動かなくなるためです。
*/
const jacketListViewportEl = document.getElementById("list-viewport");

/*
下段の角丸カード(曲一覧のカード)です(v258)。曲名・アーティストを置く
「操作パネルの段」(この中の .section-title)を探すのに使います(findJacketNamesSlot)。

⚠️ 操作パネルの段には id がありません。完成している曲一覧の HTML に id を足さずに
   済むよう、このカードの中から探します。
*/
const jacketListAreaEl = document.getElementById("list-area");

/*
⚠️ **元のファイルからの読み直し(v257)の控えです。**

    jacketReload     … 今進んでいる読み直し(1つだけ)。無ければ null。
                        閉じる・開き直すと null か別物になり、進んでいた方は
                        次の一息で「もう要らない」と気づいて自分で止まります
    jacketHdCanvas   … 読み直して作った鮮明な絵(<canvas>)。開いている間だけ持つ
    jacketHdRenderer … その絵の描き手(bitmaprenderer)。手放す時に絵を空にするため
    jacketHdTrackId  … その絵がどの曲のものか

⚠️ 鮮明な絵は数MBあります(1000点 × 1000点 × 4バイト)。閉じたら必ず
   releaseJacketReload() で手放すこと(原寸を持たない竹弘の方針。冒頭の説明)。
   (v296)ピンチで拡大するため、元の絵の大きさのままほどくようになりました。
   1200点の絵で約6MB、いちばん大きい時(JACKET_ZOOM_DECODE_MAX_PX = 2048点)で約17MB です。
*/
let jacketReload     = null;
let jacketHdCanvas   = null;
let jacketHdRenderer = null;
let jacketHdTrackId  = null;


// ==========================================================
// 3. 開く / 閉じる
// ==========================================================
/**
 * 再生中のジャケットを大きく表示します。
 *
 * ⚠️ **v207から、画像が無い曲でも開きます。**
 *    v206までは「画像が無ければ何もしない」でしたが、それだと
 *    **ジャケットが無い曲こそ差し替えられない**という逆さまなことに
 *    なります(竹弘の狙いは「画像がない曲や、お気に入りの曲について、
 *    写真を撮ってジャケを作れる楽しさ」)。
 *    無い曲は、代わりに薄いカメラアイコンを大きく出します。
 */
function openJacketView(){

    if(!jacketPanelEl || !currentTrackId){ return; }

    const track = libraryMap[currentTrackId];

    if(!track){ return; }

    /*
    ⚠️ 開いた時点の曲を控えます。以降この画面での保存は、
       **この曲**に対して行います(上の jacketViewTrackId の解説)。
    */
    jacketViewTrackId = currentTrackId;

    /*
    ⚠️ 前に開いた時の鮮明な絵・読み直しが残っていたら、先に手放します(v257)。
       ふつうは閉じる時に手放していますが、手放す場所が1つでも抜けると
       数MBの絵を抱えたままになるので、開く時にも確かめます(カメラと同じ考え方)。
    */
    releaseJacketReload();

    /*
    ⚠️ 前回の「確認中」を必ず持ち越さないようにします(v208)。
       撮ったまま閉じて別の曲で開くと、前の写真が映ったままに
       なってしまいます。
    */
    clearJacketPending();

    /*
    ⚠️ カメラが動いたままだったら止めます(v212の念のため)。
       ふつうは閉じる時に止まっていますが、止める場所が1つでも
       抜けるとカメラが点いたままになるので、開く時にも確認します。
       (stopLiveCamera は v262 から js/jacket-camera.js)
    */
    stopLiveCamera();

    // ---- 中身(画像 / カメラアイコン)を入れます ----
    renderJacketBig(track);

    // ---- 曲名とアーティスト ----
    // buildTitleText() も js/list-view.js から借ります
    // (タイトルが空の曲ではファイル名を出してくれます)
    /*
    ⚠️ 文字は窓の中の span に入れます(v258。部品の解説)。
    ⚠️ 前に開いた時に流れている途中だった印(scroll-active)は外します。
       画面を閉じると動きは止まりますが、印が付いたまま出し直すと、
       開いた瞬間に頭から勝手に流れ出すためです。
    */
    jacketBigTitleTextEl.textContent  = buildTitleText(track);
    jacketBigArtistTextEl.textContent = track.artist || "";

    jacketBigTitleTextEl.classList.remove("scroll-active");
    jacketBigArtistTextEl.classList.remove("scroll-active");

    // ---- ボタンの押せる / 押せないを決めます ----
    refreshJacketButtons(track);

    /*
    ---- 大きさと置き場所(置き方 A。v257。v258 で文字とボタンを段の真ん中へ)----

    ⚠️ **画面に出してから測ります。** display:none の中の部品は、場所も高さも
       0として返り、測れないためです(v258 で測るのは後ろのメニュー側の部品だけ
       ですが、この画面の部品を測る時のために、この順番を守ります)。
       出してから置き場所を決めるまでは同じ処理の中で続けて行うので、途中の姿が
       竹弘の目に映ることはありません(ブラウザは、処理が一区切りつくまで画面を
       描き直さない)。
    */
    jacketPanelEl.style.display = "flex";

    const layout = layoutJacketBig();

    // ---- 元のファイルから、鮮明な絵を読み直します(v257。時間をかけてよい)----
    startJacketReload(track,layout.size);

}


/**
 * 特大表示の大きさと置き場所を決めます(置き方 A。v257。v258 で文字とボタンを段の真ん中へ)。
 *
 * 考え方は「1. 大きさと置き場所の決め方」。開いた直後(画面に出した後)に呼びます。
 *
 * ⚠️ この関数は sandbox/measure-jacket-layout.html が、このファイルから
 *    文字として取り出して、そのまま動かします(本物の計算を測るため)。
 *    中で使ってよいのは、このファイルの const(JACKET_ で始まる定数と
 *    jacket で始まる部品)と applyJacketBigSize / findJacketNamesSlot /
 *    findJacketButtonSlot / placeJacketBox だけです。
 *    ほかのファイルの名前を足す時は、あのページにも用意すること。
 *
 * @return {Object} { size:ジャケの一辺, buttonSize:ボタンの一辺,
 *                    namesSlot:曲名の箱を置いた欄, buttonSlot:ボタンの行を置いた欄 }
 */
function layoutJacketBig(){

    const upperRect = jacketUpperAreaEl.getBoundingClientRect();

    // ① 上半分のカードの短い辺いっぱい(内側に余白をとる)
    let size = Math.floor(
        Math.min(upperRect.width,upperRect.height) - JACKET_BIG_INSET_PX * 2
    );

    // 小さくなりすぎない下限(何が写っているか分からなくなるため)
    size = Math.max(size,JACKET_BIG_MIN_SIZE_PX);

    const buttonSize = applyJacketBigSize(size,upperRect);

    // ② 曲名・アーティストの箱 → 操作パネルの段(竹弘の数え方の1段目)
    const namesSlot = findJacketNamesSlot();

    placeJacketBox(jacketBigNamesEl,namesSlot);

    /*
    ③ ボタンの行 → 曲一覧のいちばん上の行の欄(竹弘の数え方の2段目)

    ⚠️ 5つの行(ふつう・確認中・アートワーク・上書きの確認・カメラ)を、どれも
       同じ欄に置きます。出ているのはいつも1つだけ(refreshJacketButtons)なので、
       行が入れ替わってもボタンの場所は動きません。
    */
    const buttonSlot = findJacketButtonSlot();

    const buttonRows = [
        jacketBigButtonsEl,
        jacketConfirmButtonsEl,
        jacketArtworkButtonsEl,
        jacketOverwriteButtonsEl,
        jacketCameraButtonsEl
    ];

    for(const row of buttonRows){
        placeJacketBox(row,buttonSlot);
    }

    return { size:size, buttonSize:buttonSize, namesSlot:namesSlot, buttonSlot:buttonSlot };

}


/**
 * ジャケの一辺を当てはめます(ジャケの枠・ジャケの置き場所・ボタンの大きさ)。
 *
 * layoutJacketBig() が、決めた一辺で呼びます。
 *
 * @param  {number}  size      … ジャケの一辺(px。縁取りを含む外側の大きさ)
 * @param  {DOMRect} upperRect … 上半分のカードの位置と大きさ
 * @return {number}  ボタンの一辺(px)
 */
function applyJacketBigSize(size,upperRect){

    /*
    ⚠️ c014.html の #jacket-big は box-sizing:border-box です(v257)。
       ここで入れる一辺は「縁取りを含む外側の大きさ」になり、カードの中に
       収まるかの計算とそのまま合います。
    */
    jacketBigEl.style.width  = size + "px";
    jacketBigEl.style.height = size + "px";

    /*
    ---- 置き場所 ----

    ジャケをカードの真ん中に置きます。#jacket-panel-inner の上の余白で、
    ジャケの上端の高さを決めます。
    (v258 から、曲名・ボタンはジャケの続きに並ばず、layoutJacketBig が
     段の場所へ直接置きます。だからここで決めるのはジャケだけです)

    ⚠️ 左右は、パネルの「真ん中寄せ」(c014.html の #jacket-panel の
       align-items:center)にまかせています。上半分のカードも画面の真ん中に
       あるので(#app の margin:0 auto)、そのまま揃います。
    */
    const top = upperRect.top + (upperRect.height - size) / 2;

    jacketPanelInnerEl.style.marginTop = Math.round(top) + "px";

    /*
    ⚠️ ボタンの行の幅は、v209〜v257 はここでジャケの幅に合わせていました
       (長い曲名で行が広がり、ボタンも広がっていたため。竹弘「ボタン3つは、
       ジャケ幅に合わせて欲しい」)。v258 からは行を欄の場所・幅に置きます
       (layoutJacketBig)。ボタン1つの大きさは下の計算でジャケの幅から決まり、
       行の幅には左右されません(v213 で px に固定したため)。
    */

    /*
    ⚠️⚠️ **ボタン1つの幅を「3つ並ぶ時の大きさ」で固定します(v213)。**

    竹弘の指定(2026-09-21):

        「ボタンが3個から2個の画面に遷移した時、ボタンが大きくなって、
          次の画面に遷移した際にボタンのサイズの統一感がなく
          あまり見栄えがよくありません。ジャケット幅で最大ボタン数の
          3ボタンをボタンの最大サイズとして、2ボタンのサイズを
          3ボタンのサイズに合わせてもらえますか」

    【v212までなぜ大きくなっていたか】

    ボタンは flex:1 1 0 で「余りを等分」していました。3つなら1/3ずつ、
    **2つなら1/2ずつ**になるので、行が切り替わるたびに大きさが
    変わっていました。

    → **幅を px で決めて、数を変えても大きさが変わらない**ようにします。

        ボタン1つの幅 = (ジャケット幅 − 間隔×2) ÷ 3

    そして行は中央寄せにするので、2つの時は**画面の芯をはさんで
    左右対称**に並びます(竹弘:「いづれ、設定にて、左利きの人用に
    画面の左右反転も考えたいので、なるべく画面中央を芯に左右に
    均等に配置したい思いあり」)。

    ⚠️ 計算した値はCSS変数として渡します。**同じ数字をCSSにも
       書くと、片方だけ直した時にはみ出します。**
    */
    /*
    ⚠️ 上限(JACKET_BUTTON_MAX_PX)で頭を押さえます(v214)。
       ボタンは**正方形**なので、幅をそのまま使うと高さも同じだけ
       増えてしまい、曲一覧の行(56px)からはみ出すためです。
    */
    const buttonSize = Math.min(
        Math.floor((size - JACKET_BUTTON_GAP_PX * 2) / 3),
        JACKET_BUTTON_MAX_PX
    );

    jacketPanelEl.style.setProperty(
        "--jacket-btn-size",
        buttonSize + "px"
    );

    jacketPanelEl.style.setProperty(
        "--jacket-btn-gap",
        JACKET_BUTTON_GAP_PX + "px"
    );

    return buttonSize;

}


/**
 * 曲名・アーティストの箱を置く欄を返します(v258)。
 *
 * 操作パネルの段(#list-area の .section-title。🔁⇅⏮■⏭🐇↩ が並ぶ段)と
 * 同じ場所・同じ大きさです。
 *
 * この段は、下段の角丸カードの余白の内側いっぱいに広がっています。だからこの
 * 欄に置けば、2行は角丸の中に収まります(竹弘「下段の角丸の中に曲名と
 * アーティスト名を収めたい」)。長い名前は欄の幅で切れ、タッチで流して読みます。
 *
 * @return {Object|null} { left, top, width, height }(画面の左上からの px)。
 *                       段が見つからない時は null(置かずに、CSS の場所のまま)
 */
function findJacketNamesSlot(){

    const opsEl = jacketListAreaEl ? jacketListAreaEl.querySelector(".section-title") : null;

    if(!opsEl){ return null; }

    const rect = opsEl.getBoundingClientRect();

    return { left:rect.left, top:rect.top, width:rect.width, height:rect.height };

}


/**
 * ボタンの行を置く欄を返します(v258)。
 *
 * 曲一覧のいちばん上の行の欄 = 曲一覧の窓枠の上端から、1行の高さぶんです。
 * 左右は窓枠の幅(操作パネルの段と同じ幅)なので、ボタンは曲名と同じ
 * 縦の線(カードの真ん中)の上に並びます。
 *
 * ⚠️ 今その欄にどの曲の行が来ているか(スクロールの位置)とは関係なく、
 *    欄の場所で決めます。行がスクロールの途中で半分見えていても、
 *    欄の場所は変わらないためです。
 * ⚠️ 曲の行は窓枠より右が2px 狭い(c014.html の .music-list の padding-right)ので、
 *    行の真ん中はカードの真ん中より1px 左です。1px は目に見えないので、
 *    曲名と同じ縦の線に揃える方を選びました(左右反転の時も崩れない)。
 *
 * @return {Object|null} { left, top, width, height }(画面の左上からの px)
 */
function findJacketButtonSlot(){

    if(!jacketListViewportEl){ return null; }

    const viewportRect = jacketListViewportEl.getBoundingClientRect();

    /*
    1行の高さは、本物の行で測ります(c014.html の .music-row)。
    行が無い時・検索で隠れている時(高さ0)は、同じ数字の控えを使います。
    */
    const firstRow  = jacketListViewportEl.querySelector(".music-row");
    const rowHeight = (firstRow && firstRow.offsetHeight > 0)
        ? firstRow.offsetHeight
        : JACKET_BIG_ROW_FALLBACK_PX;

    return {
        left   : viewportRect.left,
        top    : viewportRect.top,
        width  : viewportRect.width,
        height : rowHeight
    };

}


/**
 * 特大表示の箱(曲名の箱・ボタンの行)を、決めた欄にぴったり重ねます(v258)。
 *
 * 箱の中身は、c014.html の CSS で上下・左右とも真ん中に並びます
 * (#jacket-big-names・ボタンの行の align-items / justify-content)。
 *
 * ⚠️ 箱は c014.html で position:absolute にしてあり、位置の基準は画面いっぱいの幕
 *    (#jacket-panel。position:fixed で、画面の左上が 0,0)です。だから
 *    getBoundingClientRect() で測った画面の上の位置を、そのまま left / top に入れられます。
 *
 * @param {HTMLElement} boxEl … 置く箱
 * @param {Object|null} slot  … findJacketNamesSlot / findJacketButtonSlot の答え
 */
function placeJacketBox(boxEl,slot){

    if(!boxEl || !slot){ return; }

    boxEl.style.left   = slot.left   + "px";
    boxEl.style.top    = slot.top    + "px";
    boxEl.style.width  = slot.width  + "px";
    boxEl.style.height = slot.height + "px";

}


/**
 * 特大表示の中身(ジャケット画像、または薄いカメラ)を描きます。
 *
 * 開いた時と、差し替えた直後の両方から呼ばれます。
 *
 * @param {Object} track … 表示する曲
 */
function renderJacketBig(track){

    /*
    ⚠️ 毎回作り直します。使い回すと、曲が変わった時や差し替えた時に
       前の画像が残ります。
    */
    jacketBigEl.innerHTML = "";

    /*
    ⚠️ 拡大を1倍に戻します(v296。「3-5.」)。絵を入れ替えたのに、前の絵の倍率と
       場所のまま出すと、新しい絵の端の方だけが見えて何の絵か分からないためです。
    */
    resetJacketZoom(false);

    /*
    ⚠️ カメラ用の見た目(黒い背景)を必ず外します(v212)。
       残っていると、写真を出しているのに枠が黒いままになります。
    */
    jacketBigEl.classList.remove("jacket-big-live");

    /*
    ---- どの画像を映すか ----

    ① まだ保存していない画像を預かっていれば、**それを優先**します
       (撮った直後の確認中。竹弘が ✓ を押すまでDBには入りません)
    ② それが無ければ getTrackCoverBig()(js/list-view.js)に任せます
       (差し替えがあればそちら、無ければ元のジャケット。v260 から、差し替えは
        特大表示用の「大きい箱」を出す。どちらを出すかの判断は getTrackCover のまま)
    */
    const cover = jacketPendingBlob || getTrackCoverBig(track);

    if(cover){

        /*
        createJacketImage()(js/list-view.js)を借ります。中で一時URLの
        後始末(onload / onerror で revokeObjectURL)までやってくれるので、
        こちらで覚えておく必要がありません。
        */
        const img = createJacketImage(cover);
        img.className = "jacket-big-img";

        jacketBigEl.appendChild(img);

        jacketBigEl.classList.remove("jacket-big-empty");

        /*
        ⚠️ 読み直した鮮明な絵がすでにあれば、すぐ上に重ねます(v257)。
           確認中・アートワークの選び直しから戻った時などに、ここを通るたびに
           またぼやけた絵へ戻ってしまわないためです。ここではふわっとさせません
           (一度鮮明になった絵なので、パッと戻る方が自然)。
        */
        if(shouldShowJacketHd(track)){ attachJacketHd(false); }

        return;

    }

    /*
    ---- まだジャケットが無い曲 ----

    大きなカメラアイコンを薄く置いて、「ここに作れる」ことを
    見せます。⚠️ 枠(縁取り)はテーマカラーのまま薄くしません
    (竹弘の「海色と暁色の縁取りは踏襲して欲しい」)。
    */
    const mark = document.createElement("span");
    mark.className = "jacket-big-empty-mark";
    mark.textContent = "📷";

    jacketBigEl.appendChild(mark);

    jacketBigEl.classList.add("jacket-big-empty");

}


/**
 * ボタンの見せ方を決めます(v208で3ボタン＋確認行に作り替え)。
 *
 * 画面には**2つの状態**があります。
 *
 *     ふつうの状態   🖼️ 📁 📷        … これから選ぶ
 *     確認中の状態   ✓ 📷/📁 ✕      … 撮った直後。保存する前
 *
 * どちらを出すかは jacketPendingBlob(預かり中の画像)があるかで
 * 決まります。**旗を別に持たない**のがこのアプリの流儀です
 * (旗とデータが食い違うと直しようがなくなるため)。
 *
 * ふつうの状態での「押せる / 押せない」:
 *
 *     曲の状態              🖼️ オリジナル        📁 📷
 *     ------------------   -----------------   -----
 *     元あり・差し替えなし   押せない(今それ)     押せる
 *     元あり・差し替えあり   押せる(元に戻る)     押せる
 *     元なし                押せない(戻る先が無い) 押せる
 *
 * ⚠️ 📁 と 📷 はいつでも押せます。何度やり直しても、元のジャケット
 *    (cover_art)には一切触れません。
 *
 * @param {Object} track … 表示中の曲
 */
function refreshJacketButtons(track){

    if(!jacketBigButtonsEl || !jacketConfirmButtonsEl){ return; }

    /*
    ---- 出す行を1つだけ決めます ----

    ⚠️ **display を触るのはこの4行だけ**にしてあります。
       他の場所から個別に触ると「2つの行が同時に出る」事故が
       必ず起きます。
    */
    setRowVisible(jacketBigButtonsEl,      jacketUiState === "normal");
    setRowVisible(jacketConfirmButtonsEl,  jacketUiState === "confirm");
    setRowVisible(jacketArtworkButtonsEl,  jacketUiState === "artwork");
    setRowVisible(jacketOverwriteButtonsEl,jacketUiState === "overwrite");
    setRowVisible(jacketCameraButtonsEl,   jacketUiState === "camera");

    const hasOriginal = !!(track && track.cover_art);
    const hasCustom   = !!(track && track.cover_art_custom);

    // ---- 撮った / 選んだ直後 ----
    if(jacketUiState === "confirm"){

        /*
        真ん中のボタンは「もう一度やる」です。どこから来たかで
        絵文字と説明を変えます(カメラから来たのに📁が出ると
        「別の物を選ばされる」ように見えるため)。
        */
        if(jacketBtnRetryEl){

            const fromCamera = (jacketPendingSource === "camera");

            jacketBtnRetryEl.textContent = fromCamera ? "📷" : "📁";
            jacketBtnRetryEl.title       = fromCamera ? "撮り直す" : "選び直す";

        }

        /*
        ⚠️ **すでに自作ジャケットがある時は ✓ ではなく ⚠️ にします**
           (v210、竹弘の指定)。自作の置き場所は1つしかないので、
           決定すると**前に作ったものが消えます。**

           押す前から「これは上書きだ」と分かるようにしておき、
           ⚠️ を押した時に最終確認("overwrite"の行)へ進みます。
        */
        if(jacketBtnAcceptEl){

            jacketBtnAcceptEl.textContent = hasCustom ? "⚠️" : "✓";

            jacketBtnAcceptEl.title = hasCustom
                ? "今の自作ジャケットに上書きする"
                : "この写真をジャケットにする";

        }

        hideJacketWarning();

        return;

    }

    // ---- 上書きの最終確認 ----
    if(jacketUiState === "overwrite"){

        /*
        ⚠️ **1行に収まる長さにしてあります(v213、竹弘が短くした文)。**
           v257 から曲名・アーティストの場所に重ねて出すので、場所は動きませんが、
           折り返さない(nowrap)ので、長すぎると画面の左右からはみ出します。
           文を足す時は、小さい画面でも1行に収まるか必ず確かめること
           (sandbox/measure-jacket-layout.html が幅を測ります)。
        */
        showJacketWarning("自作ジャケットを削除し、上書き差替えしますか?");

        return;

    }

    hideJacketWarning();

    // ---- カメラで撮っている最中 ----
    if(jacketUiState === "camera"){

        // 出すものは openLiveCamera()(js/jacket-camera.js)側が用意するので、ここでは何もしません
        return;

    }

    // ---- アートワークの選び直し ----
    if(jacketUiState === "artwork"){

        renderArtworkChoices(track);

        return;

    }

    // ---- ふつうの状態 ----
    if(!jacketBtnOriginalEl){ return; }

    /*
    ⚠️ 🖼️ が押せるのは **選べる絵が2つある時だけ**(v210)。

       v209までは「元に戻せる時だけ」でしたが、v210で役割が
       「オリジナルに戻す」から「**どちらを使うか選ぶ**」に
       変わりました。1つしか無ければ選びようがないので押せません。

    見た目は c014.html の :disabled のCSS(背景は不透明のまま、
    縁を灰色に、絵文字だけ薄く)が担当します。
    */
    jacketBtnOriginalEl.disabled = !(hasOriginal && hasCustom);

}


/**
 * ボタンの行を出す / 隠すだけの小さな部品です。
 *
 * flex で並べているので、出す時は "flex" に戻す必要があります
 * ("block" にすると横並びが崩れます)。
 */
function setRowVisible(rowEl,visible){

    if(!rowEl){ return; }

    rowEl.style.display = visible ? "flex" : "none";

}

/**
 * 赤い注意書きを出します。
 *
 * ⚠️⚠️ **出す場所は、曲名・アーティストの2行の場所です(v257)。**
 *
 *    竹弘の答え(2026-10-25):上書きの最終確認の赤い文字が、曲一覧の上から2行目に
 *    被るなら避けたい → 確かめている間だけ、曲名・アーティストの2行の場所に出す
 *    (のりの案に竹弘が OK)。置き方 A で文字とボタンを「曲一覧のいちばん上の行まで」に
 *    収めるため、ボタンの下に注意書きのための1行(v213〜v256)を空けておく余裕が
 *    無くなったためです。v258 からは、操作パネルの段の真ん中に出ます。
 *
 *    出している間は、2行に .jacket-names-warning を付けて**隠します**
 *    (visibility:hidden。場所はそのまま残る)。注意書きはその真ん中に重ねて
 *    出すので、**出す / 隠すで、ジャケもボタンも1pxも動きません**
 *    (竹弘の指定「表示位置を固定としたい」2026-09-21 は今も守る)。
 *
 *    ⚠️ カメラが使えなかった理由(js/jacket-camera.js の abortLiveCamera)も、同じ場所に出ます。
 *       ボタンを押してふつうの状態に戻ると(refreshJacketButtons)、消えて
 *       曲名が戻ります。
 */
function showJacketWarning(text){

    if(!jacketWarningEl){ return; }

    jacketWarningEl.textContent = text;

    if(jacketBigNamesEl){
        jacketBigNamesEl.classList.toggle("jacket-names-warning",text !== "");
    }

}

/** 赤い注意書きを消して、曲名・アーティストの2行を戻します。 */
function hideJacketWarning(){

    if(!jacketWarningEl){ return; }

    jacketWarningEl.textContent = "";

    if(jacketBigNamesEl){
        jacketBigNamesEl.classList.remove("jacket-names-warning");
    }

}


/**
 * アートワークの選び直しの中身(最大2つ)を作ります(v210)。
 *
 * 竹弘の指定:
 *     「ノリRunDBにある最大2つジャケ写(オリジナルとそれ以外)の
 *       ボタンを表示してもらい、ボタンのサイズの中で、ジャケ写を表示」
 *
 * ⚠️ 今選ばれている方には .jacket-artwork-on を付けて、内側に
 *    テーマ色の線を出します(枠を太くすると中の画像がガタつくため)。
 *
 * @param {Object} track … 表示中の曲
 */
function renderArtworkChoices(track){

    if(!jacketArtworkButtonsEl){ return; }

    jacketArtworkButtonsEl.innerHTML = "";

    if(!track){ return; }

    // 今どちらが使われているか(getTrackCover と同じ判断)
    const usingOriginal = (track.cover_art_use === "original" && track.cover_art);

    /*
    候補は最大2つです。持っていない方は並べません
    (押せないボタンを置いても選びようがないため)。
    */
    const choices = [
        {blob:track.cover_art,        use:"original", label:"元のジャケット"},
        {blob:track.cover_art_custom, use:"custom",   label:"自分で作ったジャケット"}
    ];

    for(const choice of choices){

        if(!choice.blob){ continue; }

        const button = document.createElement("button");
        button.type  = "button";
        button.title = choice.label;

        /*
        createJacketImage()(js/list-view.js)を借ります。一時URLの
        後始末まで面倒を見てくれるので、こちらで覚える必要がありません。
        */
        const img = createJacketImage(choice.blob);
        img.className = "jacket-artwork-thumb";

        button.appendChild(img);

        // 今使われている方に印を付けます
        const isOn = (choice.use === "original") ? usingOriginal : !usingOriginal;

        if(isOn){ button.classList.add("jacket-artwork-on"); }

        /*
        ⚠️ ここでも stopPropagation が要ります(パネルは
           「どこを押しても閉じる」作りのため)。
        */
        button.addEventListener("click",function(event){
            event.stopPropagation();
            chooseArtwork(choice.use);
        });

        jacketArtworkButtonsEl.appendChild(button);

    }

    /*
    最後に「やめる」を置きます。開いたけれど変えたくない、という
    時に閉じられないと困るためです。
    */
    const closeButton = document.createElement("button");
    closeButton.type        = "button";
    closeButton.title       = "やめる";
    closeButton.textContent = "✕";

    closeButton.addEventListener("click",function(event){
        event.stopPropagation();
        jacketUiState = "normal";
        refreshJacketButtons(getJacketViewTrack());
    });

    jacketArtworkButtonsEl.appendChild(closeButton);

}


/**
 * 預かり中の画像を捨てます(確認をやめる / 画面を開き直す時)。
 */
function clearJacketPending(){

    jacketPendingBlob   = null;
    jacketPendingSource = "";

    /*
    ⚠️ 画面の段階も「ふつう」へ戻します(v210)。預かりを捨てたのに
       確認の行が出たままだと、押しても何も起きないボタンが
       画面に残ります。
    */
    jacketUiState = "normal";

}

/**
 * 大きい表示を閉じます。
 */
function closeJacketView(){

    if(!jacketPanelEl){ return; }

    jacketPanelEl.style.display = "none";

    /*
    ⚠️⚠️ **カメラを必ず止めます(v212)。** ここを忘れると、画面を
       閉じてもカメラのランプが点いたままになり、電池を食い続けます。
       走りながら使うアプリなので、電池の食い逃げは特に困ります。
       (stopLiveCamera は v262 から js/jacket-camera.js)
    */
    stopLiveCamera();

    /*
    ⚠️⚠️ **読み直しを止め、鮮明な絵をすぐ手放します(v257)。**
       数MBある絵なので、閉じた後まで抱えないこと(竹弘の「閉じたらすぐ手放す」)。
       途中まで進んでいた読み直しも、次の一息で自分で止まります。
    */
    releaseJacketReload();

    /*
    画像を捨てておきます。

    閉じている間ずっと持っている必要がないのと、次に開いた時は
    必ず作り直すためです。
    */
    jacketBigEl.innerHTML = "";
    jacketBigEl.classList.remove("jacket-big-empty");

    /*
    拡大を1倍に戻し、触れていた指の控えも捨てます(v296。「3-5.」)。
    次に開いた時は、いつも1倍から始まります。
    */
    resetJacketZoom(false);

    // 注意書きが出たまま閉じても、次に開いた時に曲名が隠れていないように
    hideJacketWarning();

    /*
    ⚠️ 「どの曲を開いていたか」も忘れます(v207)。

       残したままにすると、閉じた後にカメラから戻ってきた時などに
       **見ていない曲へ書き込んでしまう**恐れがあります。
       保存する側(handleJacketFileChosen)も、この値が無ければ
       何もしないようにしてあります。
    */
    jacketViewTrackId = null;

}


// ==========================================================
// 3-1. 元のファイルから読み直す(v257)
// ==========================================================
/*
竹弘の答え(2026-10-25):

    開いた時だけ、曲のファイルから元のジャケを読み直す(「大賛成」)。
    曲の再生を最優先。最初はぼやけた絵でよく、時間をかけて鮮明になってよい
    (「負担を全く掛けないくらい」)。

【流れ】

    ① 開いた瞬間は DB の絵(getTrackCoverBig。元のジャケなら480点)をそのまま出す ← 待たせない
       ⚠️ v260 はここが160点で、ぼやけ → くっきりの入れ替わりがはっきり見え、竹弘
          「目のピントが合っていないような違和感」。480点なら入れ替わりは目立たない
          (①-1 の v257〜v259 と同じ。読み直しにかかる時間は変わっていない)
    ② 静かな時だけ、少しずつ進める(findJacketReloadWait が「静かか」を見る)

         読む     … ファイルを開いてタグを読み、絵を取り出す
         調べる   … 絵の大きさ(点の数)だけを調べる
         ほどく   … 画面に出す大きさまで縮めながらほどく(createImageBitmap)

       1つ終わるごとに一息つき(JACKET_RELOAD_STEP_GAP_MS)、その時に
       静かでなくなっていたら、静かになるまで待つ
    ③ ふわっと入れ替える(c014.html の .jacket-big-hd)
    ④ 閉じたらすぐ手放す(releaseJacketReload)

【読み直すのは、元のジャケを出している時だけ】

 どの絵を出すかを決めるのは getTrackCover()(js/list-view.js)の1か所だけです
 (CLAUDE.md「決めるのは1か所」)。ここでは判断を書き直さず、
 「getTrackCover が返したのが cover_art(元のジャケ)か」だけを見ます
 (shouldShowJacketHd)。自作ジャケを出している時は読み直しません
 (自作は DB に大きい箱を持たせた。v260 = ①-2)。
 ⚠️ 開いた後に 🖼️ で元のジャケへ切り替えた時も、読み直しを始めます(v260。
    chooseArtwork)。

【引き伸ばさない】

 ほどく大きさ = 画面に出す点の数(縁取りの内側 × devicePixelRatio)。ただし
 元の絵の点の数より大きくはしません(元の絵が持っていない細かさは出てこない)。
 元の絵が、今出している DB の絵より大きくない時は、入れ替えても変わらないので
 何もしません。

 (v296)ピンチで拡大できるようにしたので、「画面に出す点の数」は、いちばん拡大した時
 (JACKET_ZOOM_MAX_LIMIT 倍)の点の数で考えます。ふつうは元の絵の大きさのままほどくことになります
 (竹弘の GALAXY は枠の内側 約341px × 精細さ 3 × 3倍 ≒ 3070点。配信の曲の絵は 1200〜1400点が多い)。
 ⚠️ 大きすぎる絵(3000点など)は、メモリを食いすぎないよう JACKET_ZOOM_DECODE_MAX_PX で止めます。
 1倍の時は、ブラウザがこの大きい絵を枠の大きさに縮めて見せるので、見た目は v295 までと変わりません。

【なぜ createImageBitmap なのか】

 Chrome は、ファイル(Blob)から絵をほどく(デコードする)仕事を、画面と
 JavaScript を動かす係(メインスレッド)とは別の係で行います。1400×1400 の
 大きい絵でも、接続のタイマーやノリノリアシストの見張りを止めません。
 resize を付けると、ほどいたその場で画面の大きさまで縮めるので、大きい絵を
 抱え続けることもありません(js/metadata.js の shrinkImageBlob は、いったん
 原寸でほどいてから縮める作り。DB に入れる時は1曲ずつなのでそれでよい)。

 ⚠️ タグを読む jsmediatags と、絵を取り出す extractPictureBlob だけは
    メインスレッドで動きます(大きい絵だと数十ms)。だから「静かな時だけ」に
    しています。jsmediatags は、ファイルの中からタグのある所を探して読みます
    (曲の音のデータは読み飛ばす)。
*/

/*
一息つく長さ(ms)。読む・調べる・ほどく の間に、この時間だけほかの仕事
(接続のタイマー・アシストの見張り・画面の描き直し)に順番を譲ります。
*/
const JACKET_RELOAD_STEP_GAP_MS = 60;

/*
静かでない時に、もう一度確かめるまでの間(ms)。
接続の準備や同期スタートは数秒〜数十秒続くので、細かく見ても意味がありません。
*/
const JACKET_RELOAD_RETRY_MS = 1000;


/**
 * 読み直しを始めます(openJacketView が、画面に出した後に呼びます)。
 *
 * ⚠️ ここでは待ちません。読み直しは裏で進み、終わったら絵が入れ替わります。
 *    開く処理を待たせると「押したのに開かない」になるためです。
 *
 * @param {Object} track … 開いた曲
 * @param {number} size  … ジャケの一辺(px。layoutJacketBig が決めた値)
 */
function startJacketReload(track,size){

    if(!track || !track.cover_art || !track.file_handle){ return; }

    if(getTrackCover(track) !== track.cover_art){

        // 【開発用調査ログ】(v257)読み直さなかった理由を、実機で確かめるため
        console.log("特大表示のジャケは読み直しません : 自作ジャケを出しています");

        return;

    }

    const job = {
        trackId   : track.track_id,
        fileName  : track.file_name,
        size      : size,
        startedMs : performance.now(),
        waitMs    : 0,
        waitWhy   : ""
    };

    jacketReload = job;

    runJacketReload(job,track).catch(function(error){

        /*
        失敗しても、DB の絵がそのまま出ているだけです(竹弘が困ることは無い)。
        理由だけ🐛に残します。
        */
        console.error(
            "特大表示のジャケの読み直しに失敗 :",
            job.fileName,
            error && error.name,
            error && error.message
        );

        if(jacketReload === job){ jacketReload = null; }

    });

}

/**
 * 読み直しの本体です。読む → 調べる → ほどく → 入れ替える を、一息ずつ進めます。
 *
 * どの一息でも、閉じた・開き直した(job が jacketReload でなくなった)と
 * 分かったら、そこで黙って止まります。
 *
 * @param {Object} job   … この読み直しの控え(startJacketReload が作る)
 * @param {Object} track … 開いた曲
 */
async function runJacketReload(job,track){

    // ---- 読む ----
    if(!await waitJacketReloadTurn(job)){ return; }

    /*
    ⚠️ 許可は「確かめる」だけで、聞き直しません(requestPermission は使わない)。
       聞き直すと確認の画面が出ることがあり、走っている最中に出ると困るためです。
       今鳴っている曲のファイルなので、ふつうは許可されています。
    */
    const permission = await track.file_handle.queryPermission({mode:"read"});

    if(permission !== "granted"){

        finishJacketReload(job,"ファイルを読む許可がありません");

        return;

    }

    let stepMs = performance.now();

    const file = await track.file_handle.getFile();

    const tags = await readTagsFromFile(file);

    const blob = extractPictureBlob(tags);

    job.readMs = performance.now() - stepMs;

    if(!blob){

        finishJacketReload(job,"ファイルにジャケが入っていません");

        return;

    }

    // ---- 調べる ----
    if(!await waitJacketReloadTurn(job)){ return; }

    const natural = await probeJacketImageSize(blob);

    if(!natural || !natural.width || !natural.height){

        finishJacketReload(job,"ジャケの大きさを調べられませんでした");

        return;

    }

    /*
    ほどく大きさを決めます(冒頭の【引き伸ばさない】)。

    ⚠️ 元の絵が正方形でない時は、真ん中の正方形を切り出します
       (DB に入れる時の shrinkImageBlob と同じ。見え方が揃う)。
    */
    /*
    (v296)いちばん拡大した時の点の数まで(冒頭の【引き伸ばさない】の v296 の段落)。
    v295 までは × JACKET_ZOOM_MAX_LIMIT と JACKET_ZOOM_DECODE_MAX_PX が無く、1倍の点の数でした。
    */
    const side   = Math.min(natural.width,natural.height);
    const inner  = job.size - JACKET_BIG_BORDER_PX * 2;
    const target = Math.min(
        side,
        Math.round(inner * (window.devicePixelRatio || 1) * JACKET_ZOOM_MAX_LIMIT),
        JACKET_ZOOM_DECODE_MAX_PX
    );

    job.natural = natural;
    job.target  = target;

    const shownSide = getJacketBigShownSide();

    if(target <= shownSide){

        finishJacketReload(job,
            "元の絵(" + natural.width + "×" + natural.height + ")は、今の絵(" +
            shownSide + "点)より細かくないので入れ替えません");

        return;

    }

    // ---- ほどく ----
    if(!await waitJacketReloadTurn(job)){ return; }

    stepMs = performance.now();

    const bitmap = await createImageBitmap(
        blob,
        Math.floor((natural.width  - side) / 2),
        Math.floor((natural.height - side) / 2),
        side,
        side,
        { resizeWidth:target, resizeHeight:target, resizeQuality:"high" }
    );

    job.decodeMs = performance.now() - stepMs;

    // ---- 入れ替える ----
    if(!await waitJacketReloadTurn(job)){

        // 閉じた後にほどき終わった絵は、すぐ手放します
        bitmap.close();

        return;

    }

    makeJacketHd(job,bitmap,target);

    /*
    今の枠に出してよい時だけ、ふわっと重ねます。撮った直後の確認中などで
    出せない時は、控えたまま待ち、ふつうの状態に戻って枠を描き直した時
    (renderJacketBig)に重なります。
    */
    if(shouldShowJacketHd(getJacketViewTrack())){ attachJacketHd(true); }

    finishJacketReload(job,"");

}

/**
 * 一息ついてから、静かになるまで待ちます。
 *
 * @param  {Object} job … この読み直しの控え
 * @return {Promise<boolean>} 続けてよければ true。閉じた・開き直した時は false
 */
async function waitJacketReloadTurn(job){

    await waitJacketMs(JACKET_RELOAD_STEP_GAP_MS);

    for(;;){

        // 閉じた・開き直した → この読み直しはもう要らない
        if(job !== jacketReload){ return false; }

        const why = findJacketReloadWait();

        if(why === ""){ return true; }

        if(job.waitWhy !== why){

            job.waitWhy = why;

            // 【開発用調査ログ】(v257)読み直しが曲の再生を避けて待ったかを、実機で確かめるため
            console.log("特大表示のジャケの読み直しを待ちます : " + why);

        }

        const waitStartMs = performance.now();

        await waitJacketMs(JACKET_RELOAD_RETRY_MS);

        job.waitMs += performance.now() - waitStartMs;

    }

}

/**
 * 今、読み直しを進めてよいか(曲の再生を邪魔しない時か)を確かめます。
 *
 * 進めない時:
 *
 *     ・次の曲へ繋ぐ準備の途中(助走・🎬の待ち。js/connect.js の
 *       connectState / isPreRolling)
 *     ・2枚のデッキが両方鳴っている(助走・曲の重なり。繋いだ後の先行曲も)
 *     ・同期スタートの前後(js/sync.js の syncCountdown = 時刻ボタンから
 *       スタートまで / isSyncWarmingUp() = 先に鳴らしている最中・
 *       スタート直後・再開の合わせ直し)
 *
 * ⚠️ ほかのファイルの名前は typeof で確かめてから使います(js/sync.js の
 *    raiseSyncResume と同じ書き方)。そのファイルが無い所でも止まらないためです。
 *
 * @return {string} 待つ理由(🐛に出すため文字で返す)。進めてよい時は ""
 */
function findJacketReloadWait(){

    if((typeof connectState !== "undefined" && connectState !== null) ||
       (typeof isPreRolling !== "undefined" && isPreRolling === true)){

        return "次の曲へ繋ぐ準備の途中";

    }

    if(!deckAudioA.paused && !deckAudioB.paused){

        return "2つの曲が重なっている";

    }

    if(typeof syncCountdown !== "undefined" && syncCountdown !== null){

        return "同期スタートの前";

    }

    if(typeof isSyncWarmingUp === "function" && isSyncWarmingUp()){

        return "同期スタート・再開の合わせ直しの最中";

    }

    return "";

}

/**
 * 決まった時間だけ待ちます(await で待てる setTimeout)。
 */
function waitJacketMs(ms){

    return new Promise(function(resolve){ setTimeout(resolve,ms); });

}

/**
 * 絵の大きさ(点の数)だけを調べます。
 *
 * <img> に読ませて naturalWidth / naturalHeight を見ます。Chrome は、画面に
 * 出していない <img> の絵を、描く時まで本当にはほどかない(大きさだけ先に
 * 分かる)ので、軽く済みます。
 *
 * @param  {Blob} blob … 絵
 * @return {Promise<{width:number,height:number}|null>} 読めなければ null
 */
function probeJacketImageSize(blob){

    return new Promise(function(resolve){

        const url = URL.createObjectURL(blob);
        const img = new Image();

        img.onload = function(){
            URL.revokeObjectURL(url);
            resolve({ width:img.naturalWidth, height:img.naturalHeight });
        };

        img.onerror = function(){
            URL.revokeObjectURL(url);
            resolve(null);
        };

        img.src = url;

    });

}

/**
 * 今、特大表示に出している DB の絵の点の数(一辺)を返します。
 * まだ読み込めていない時は 0(その時は、元の絵の方が細かいとみなす)。
 */
function getJacketBigShownSide(){

    const img = jacketBigEl.querySelector("img.jacket-big-img");

    if(!img || !img.complete){ return 0; }

    return Math.min(img.naturalWidth,img.naturalHeight);

}

/**
 * ほどいた絵から、鮮明な絵(<canvas>)を作って控えます。
 *
 * ⚠️ bitmaprenderer は、絵を写さずに canvas へ「渡す」だけの描き手です
 *    (写すぶんの時間もメモリもかからない)。使えない古いブラウザでは、
 *    ふつうの描き手(2d)で写してから、ほどいた絵を手放します。
 *
 * @param {Object}      job    … この読み直しの控え
 * @param {ImageBitmap} bitmap … ほどいた絵(target × target)
 * @param {number}      target … 絵の一辺(点)
 */
function makeJacketHd(job,bitmap,target){

    const canvas = document.createElement("canvas");
    canvas.width  = target;
    canvas.height = target;
    canvas.className = "jacket-big-hd";

    const renderer = canvas.getContext("bitmaprenderer");

    if(renderer){

        renderer.transferFromImageBitmap(bitmap);

    }
    else{

        canvas.getContext("2d").drawImage(bitmap,0,0);

        bitmap.close();

    }

    jacketHdCanvas   = canvas;
    jacketHdRenderer = renderer;
    jacketHdTrackId  = job.trackId;

}

/**
 * 鮮明な絵を、今の枠の中に出してよいかを返します。
 *
 * ⚠️ 判断は getTrackCover() にまかせます(冒頭の【読み直すのは…】)。
 *    撮った直後の確認中(預かり中の写真を出している)・カメラの最中は出しません。
 *
 * @param {Object} track … 枠に出している曲
 */
function shouldShowJacketHd(track){

    return !!(
        jacketHdCanvas &&
        track &&
        jacketHdTrackId === track.track_id &&
        !jacketPendingBlob &&
        jacketUiState !== "camera" &&
        getTrackCover(track) === track.cover_art
    );

}

/**
 * 鮮明な絵を、枠の中(DB の絵の上)に重ねます。
 *
 * @param {boolean} fade … true ならふわっと(読み直しが終わった時)、
 *                         false ならすぐ(描き直しで戻す時)
 */
function attachJacketHd(fade){

    if(!jacketHdCanvas){ return; }

    jacketHdCanvas.classList.remove("jacket-big-hd-on");

    jacketBigEl.appendChild(jacketHdCanvas);

    if(fade){

        /*
        いったん「透明」のまま描かせてから、見える印を付けます。
        offsetWidth を読むと、ブラウザはその場で見た目を計算するので、
        その後に印を付けると「透明 → 見える」の移り変わり(transition)が起きます。
        読まずに印を付けると、最初から見えている扱いになり、ふわっとしません。
        */
        void jacketHdCanvas.offsetWidth;

    }

    jacketHdCanvas.classList.add("jacket-big-hd-on");

}

/**
 * 読み直しを終えます(入れ替えた時も、やめた時も)。🐛に1行残します。
 *
 * @param {Object} job … この読み直しの控え
 * @param {string} why … やめた理由。入れ替えた時は ""
 */
function finishJacketReload(job,why){

    if(jacketReload === job){ jacketReload = null; }

    const sec = function(ms){ return ((ms || 0) / 1000).toFixed(2); };

    // 【開発用調査ログ】(v257)読み直しにかかった時間と、走行中にヨレないかを実機で確かめるため
    if(why !== ""){

        console.log("特大表示のジャケは読み直しません : " + why + "(" + job.fileName + ")");

        return;

    }

    console.log(
        "特大表示のジャケを読み直しました : " + job.fileName +
        " / 元の絵 " + job.natural.width + "×" + job.natural.height +
        " → " + job.target + "点で表示" +
        " / " + sec(performance.now() - job.startedMs) + "秒" +
        "(待った " + sec(job.waitMs) +
        "・読む " + sec(job.readMs) +
        "・ほどく " + sec(job.decodeMs) + ")"
    );

}

/**
 * 読み直しを止め、鮮明な絵を手放します(閉じる時・開き直す時)。
 *
 * ⚠️ 進んでいる読み直しは、ここでは止めに行きません。jacketReload を空にすると、
 *    次の一息(waitJacketReloadTurn)で自分で気づいて止まります。
 */
function releaseJacketReload(){

    jacketReload = null;

    if(jacketHdCanvas){

        /*
        絵のメモリをすぐ返します。
            bitmaprenderer … 空の絵を渡す(transferFromImageBitmap(null))
            2d             … 大きさを0にする(中の絵が捨てられる)
        */
        if(jacketHdRenderer){ jacketHdRenderer.transferFromImageBitmap(null); }

        jacketHdCanvas.width  = 0;
        jacketHdCanvas.height = 0;

        jacketHdCanvas.remove();

    }

    jacketHdCanvas   = null;
    jacketHdRenderer = null;
    jacketHdTrackId  = null;

}


// ==========================================================
// 3-2. ジャケットの差し替え(v207)
// ==========================================================
/**
 * この画面が対象にしている曲を返します。
 *
 * ⚠️ currentTrackId ではなく jacketViewTrackId を見ます
 *    (理由はファイル上部の解説)。
 */
function getJacketViewTrack(){

    if(!jacketViewTrackId){ return null; }

    return libraryMap[jacketViewTrackId] || null;

}

/**
 * 差し替え / 元に戻す のあと、ジャケットを出している場所を全部
 * 描き直します。
 *
 * ⚠️ **ジャケットを映している場所は4つあります。**
 *    1つでも忘れると、そこだけ古い絵が残ります。
 *
 *        ① 特大表示(この画面そのもの)
 *        ② 曲一覧の行
 *        ③ 上半分の再生中表示
 *        ④ ロック画面(Media Session)
 *
 * ⚠️ ③と④は「今鳴っている曲」を映す場所なので、**差し替えた曲が
 *    今鳴っている時だけ**描き直します。裏で別の曲を編集していた
 *    場合に、鳴っている曲の表示を書き換えてしまわないためです。
 *
 * @param {Object} track … 差し替えた曲
 */
function refreshCoverEverywhere(track){

    // ① 特大表示
    renderJacketBig(track);
    refreshJacketButtons(track);

    // ② 曲一覧の行(js/list-view.js)
    refreshRow(track.track_id);

    // ③④ 今鳴っている曲だった時だけ
    if(track.track_id === currentTrackId){

        // 上半分のジャケットだけを描き直します(js/upper-area.js)
        refreshNowPlayingJacket(track);

        // ロック画面(js/media-session.js)
        updateMediaSessionMetadata(track);

    }

}

/**
 * 『📁 マイファイル』が押された時の処理です。
 *
 * 見えないファイル選択(#jacket-myfile-input)を代わりに押します。
 * capture が付いていないので、Androidの選択画面から写真フォルダを
 * たどって選べます。
 */
function startJacketFromMyFile(event){

    /*
    ⚠️ **この押下をパネルへ伝えません。**
       パネルは「どこを押しても閉じる」作りなので、これを書かないと
       ボタンを押した瞬間に画面が閉じます。
    */
    event.stopPropagation();

    jacketPendingSource = "myfile";

    if(jacketMyFileInputEl){ jacketMyFileInputEl.click(); }

}

/**
 * 『📷 カメラ』が押された時の処理です(v212でアプリ内カメラに)。
 *
 * 竹弘の希望:
 *     「ジャケ写の表示範囲の所に外カメラの撮影中映像をリアルで表示し
 *       (解像度はジャケ画像と同じ)、ジャケットをキャプチャしたい」
 *
 * ⚠️ v208〜v211はスマホ標準のカメラアプリを呼んでいました。
 *    取り込んだ後の流れ(確認 → ✓ で保存)は同じものを使うので、
 *    **差し替えたのはこの関数と、カメラ一式だけ**です
 *    (カメラ一式は v262 から js/jacket-camera.js)。
 */
function startJacketFromCamera(event){

    event.stopPropagation();

    jacketPendingSource = "camera";

    openLiveCamera();

}


// ==========================================================
// 3-3. アプリ内カメラ → js/jacket-camera.js(v262 で切り出した)
// ==========================================================
/*
📷 のアプリ内カメラ(映像を流す・ピンチで拡大・📸 で撮る・止める。v212〜)は、
v262(① 特大表示のジャケの ①-3)で js/jacket-camera.js へ移しました。
このファイルから呼ぶのは2つだけです:

    openLiveCamera() … 📷(上の startJacketFromCamera)・撮り直す(下の retryJacketSource)
    stopLiveCamera() … 開く時(openJacketView)・閉じる時(closeJacketView)

⚠️ カメラで撮った後(確認 → ✓ で保存)は、📁 と同じ流れで、このファイルの下の関数が受け持ちます。
*/


// ==========================================================
// 3-4. 確認・上書き・保存・アートワークの選び直し(v208〜v210)
// ==========================================================
/**
 * 『もう一度』(確認中の真ん中のボタン)が押された時の処理です。
 *
 * 来た道と同じ方へ戻します。
 */
function retryJacketSource(event){

    event.stopPropagation();

    if(jacketPendingSource === "camera"){

        /*
        ⚠️ v212から、カメラは**アプリ内の生映像**に戻します
           (標準のカメラアプリではありません)。撮り直しのたびに
           別の撮り方になると、竹弘が戸惑うためです。
        */
        openLiveCamera();

        return;

    }

    if(jacketMyFileInputEl){ jacketMyFileInputEl.click(); }

}

/**
 * 『✕ やめる』が押された時の処理です。
 *
 * 預かっていた画像を捨てて、元の表示に戻します。
 * **DBには何も書いていない**ので、捨てるだけで元通りです。
 */
function cancelJacketPending(event){

    event.stopPropagation();

    clearJacketPending();

    jacketUiState = "normal";

    const track = getJacketViewTrack();

    if(!track){ return; }

    renderJacketBig(track);
    refreshJacketButtons(track);

}

/**
 * 確認中の ✓ / ⚠️ が押された時の入口です(v210)。
 *
 * すでに自作ジャケットがある(＝上書きになる)なら、**もう一段だけ**
 * 確認をはさみます。無ければそのまま保存します。
 *
 * ⚠️ ブラウザ標準の confirm() は使いません。押されるまでJavaScriptが
 *    止まり、走行中だと曲の接続やノリノリアシストの予約まで
 *    巻き添えで止まるためです(js/queue.js の解説、v110の判断)。
 */
function acceptJacketPending(event){

    event.stopPropagation();

    const track = getJacketViewTrack();

    if(!track || !jacketPendingBlob){ return; }

    if(track.cover_art_custom){

        // 上書きになるので、赤い注意書きを出して1回だけ確認します
        jacketUiState = "overwrite";

        refreshJacketButtons(track);

        return;

    }

    applyJacketPending();

}

/**
 * 上書き確認の『✕ やめる』です。撮った写真は捨てずに、
 * 1つ前(確認中)へ戻します。
 */
function cancelJacketOverwrite(event){

    event.stopPropagation();

    jacketUiState = "confirm";

    refreshJacketButtons(getJacketViewTrack());

}

/**
 * 上書き確認の『🗑️ 上書きする』です。
 */
function confirmJacketOverwrite(event){

    event.stopPropagation();

    applyJacketPending();

}

/**
 * 写真が選ばれた(または撮られた)時の処理です。
 *
 * ⚠️ **ここではまだDBに書きません。** 大きい箱の大きさ(1080点まで。v260。
 *    v208〜v259 は480px)に縮小して預かり、
 *    ジャケット枠に映して竹弘に見てもらいます。保存するのは
 *    ✓ が押された時(applyJacketPending)です。
 */
async function handleJacketFileChosen(event){

    const file = event.target.files && event.target.files[0];

    /*
    ⚠️ **選んだ内容を必ず空に戻します。**
       同じ写真をもう一度選んだ時、値が残っていると「変わっていない」
       と判断されて change が起きず、**2回目から反応しなくなります。**
    */
    event.target.value = "";

    if(!file){ return; }

    const track = getJacketViewTrack();

    if(!track){
        console.error("ジャケット取り込み中止 : 対象の曲が分かりません");
        return;
    }

    try{

        /*
        ---- 「大きい箱」の大きさ(1080点まで)のJPEGに縮小します(v260)----

        shrinkImageBlob() は js/metadata.js の関数で、**埋め込み
        ジャケットを取り込む時とまったく同じもの**です。中央を正方形に
        切り取ってから縮小するので、4:3のスマホ写真でも歪みません。

        ⚠️ **同じ関数・同じ定数を通すことに意味があります。**
           竹弘の指定「1曲あたりのファイルサイズが大きくならないように、
           取込時に解像度を今のジャケ写サイズに解像度変更は絶対して
           取り込んで欲しい」に対して、ここに別の数字を書くと、将来
           大きさを変えた時に**ここだけ古いサイズのまま**残ります。

        スマホの写真は4000×3000(1200万画素)ほどありますが、
        1080点角にすると約1/10になり、1曲 100〜300KB ほどに収まります。
        v208〜v259 は480px(元のジャケと同じ大きさ)でした。v260(①-2)から、
        大きい箱(COVER_ART_BIG_SIZE)の大きさで預かり、曲一覧に使う
        小さい箱(160点)は、保存する時にここから作ります(applyJacketPending)。

        ⚠️ 最後の true は「元の写真が1080点より小さければ、引き伸ばさない」です
           (竹弘「引き伸ばしはしない」。shrinkImageBlob の keepSmall)。
        ⚠️ **縮小は「確認の前」にやります。** 後回しにすると、
           確認している間ずっと1200万画素を抱えることになります。
        */
        const blob = await shrinkImageBlob(
            file,
            COVER_ART_BIG_SIZE,
            COVER_ART_QUALITY,
            true
        );

        if(!blob){
            console.error("ジャケット取り込み中止 : 画像を読めませんでした");
            return;
        }

        // ---- まだ保存せず、預かって映します ----
        jacketPendingBlob = blob;

        jacketUiState = "confirm";

        renderJacketBig(track);
        refreshJacketButtons(track);

        console.log(
            "ジャケット候補を取り込みました :",
            track.file_name,
            Math.round(blob.size / 1024) + "KB",
            "(まだ保存していません)"
        );

    }
    catch(error){

        console.error(
            "ジャケット取り込み失敗 :",
            error.name,
            error.message
        );

    }

}

/**
 * 預かっていた画像を、はじめてDBへ保存します。
 *
 * ⚠️ ボタンから直接は呼びません。必ず acceptJacketPending()
 *    (上書きになるかを見る係)か、上書き確認の 🗑️ から呼ばれます。
 */
async function applyJacketPending(){

    const track = getJacketViewTrack();

    if(!track || !jacketPendingBlob){ return; }

    const blob = jacketPendingBlob;

    try{

        /*
        ---- 小さい箱(160点)を作ります(v260 = ①-2)----

        預かっているのは「大きい箱」の大きさ(1080点まで)の絵です。曲一覧に使う
        小さい箱は、ここで同じ関数(shrinkImageBlob)で作ります。

        ⚠️ **何かを書き換える前に作ります。** 作れなかった時に、片方の箱だけ
           新しい絵になる食い違いを起こさないためです(作れなければ何も保存しない)。
        */
        const smallBlob = await shrinkImageBlob(
            blob,
            COVER_ART_SIZE,
            COVER_ART_QUALITY
        );

        if(!smallBlob){
            console.error("ジャケットの保存に失敗 : 小さい箱の絵を作れませんでした");
            return;
        }

        /*
        ⚠️⚠️ **cover_art(元のジャケット)には一切触りません。**
           竹弘の指定「もともとあるジャケ写は上書きしない」。
           差し替えは cover_art_custom という別の場所に入れるので、
           何度撮り直しても元の絵は無傷で残ります。

        ⚠️ 一方、自作の箱(小さい箱と大きい箱の1組)は**1つしか持ちません。** だから
           ここへ来る前に上書き確認をはさんでいます(v210)。
        ⚠️ 2つの箱は必ず一緒に書きます(v260)。小さい箱 = cover_art_custom(160点。曲一覧)、
           大きい箱 = cover_art_custom_big(1080点まで。上半分・ロック画面・特大表示。v261〜)。
        */
        track.cover_art_custom     = smallBlob;
        track.cover_art_custom_big = blob;

        /*
        ⚠️ 作ったばかりの絵を見せないと意味がないので、旗も
           「自作を使う」に倒します(v210)。元のジャケットを見ている
           最中に撮った場合でも、撮った直後はそれが出ます。
        */
        track.cover_art_use = "custom";

        await idbPut(STORE_MUSIC,track);

        // 保存できたので、預かりは終わりです
        clearJacketPending();

        jacketUiState = "normal";

        refreshCoverEverywhere(track);

        console.log(
            "ジャケットを差し替えました :",
            track.file_name,
            "大きい箱 " + Math.round(blob.size / 1024) + "KB",
            "/ 小さい箱 " + Math.round(smallBlob.size / 1024) + "KB"
        );

    }
    catch(error){

        console.error(
            "ジャケットの保存に失敗 :",
            error.name,
            error.message
        );

    }

}

/**
 * 🖼️ 『アートワーク』が押された時の処理です(v210で役割を変更)。
 *
 * ⚠️ **v209までは「オリジナルに戻す(＝自作を削除する)」でした。**
 *    竹弘の指摘「オリジナルに戻すとカメラ写真を破棄してしまう」を
 *    受けて、**消さずに選び直す**形に変えました。
 *
 * ここでは選び直しの行を開くだけで、DBには何も書きません。
 */
function openArtworkChoices(event){

    // ⚠️ パネルが閉じないように
    event.stopPropagation();

    jacketUiState = "artwork";

    refreshJacketButtons(getJacketViewTrack());

}

/**
 * アートワークの候補が選ばれた時の処理です(v210)。
 *
 * ⚠️⚠️ **どちらの画像も消しません。** 「どちらを使うか」の旗
 *    (cover_art_use)を書き換えるだけです。だから何度でも
 *    行ったり来たりできます ―― これが竹弘の求めていた
 *    「オリジナルに戻した後、さらに前回の設定に簡単に戻せる」です。
 *
 * @param {String} use … "original" か "custom"
 */
async function chooseArtwork(use){

    const track = getJacketViewTrack();

    if(!track){ return; }

    try{

        track.cover_art_use = use;

        await idbPut(STORE_MUSIC,track);

        jacketUiState = "normal";

        refreshCoverEverywhere(track);

        /*
        ⚠️ 元のジャケットに切り替えた時は、曲のファイルからの読み直しを始めます(v260)。

           開いた時に自作ジャケを出していると、読み直しは始まりません(startJacketReload)。
           このままだと閉じて開き直すまで、DB の480点の絵(v261〜。v260 は160点)のままで、
           開き直した時より粗い絵になるためです。
           鮮明な絵がもうある時(この画面で一度元を出していた時。refreshCoverEverywhere の
           renderJacketBig がもう重ねている)と、読み直しの途中の時は、何もしません。
        ⚠️ 大きさは今のジャケの枠の一辺(縁取りを含む外側)を渡します(開いた時の
           layoutJacketBig の答えと同じ数字)。
        */
        if(use === "original" && !shouldShowJacketHd(track) && !jacketReload){
            startJacketReload(track,jacketBigEl.offsetWidth);
        }

        console.log(
            "ジャケットを切り替えました :",
            track.file_name,
            use === "original" ? "元のジャケット" : "自分で作ったジャケット"
        );

    }
    catch(error){

        console.error(
            "ジャケットの切り替えに失敗 :",
            error.name,
            error.message
        );

    }

}


// ==========================================================
// 3-5. 拡大・縮小(ピンチ)(v296)
// ==========================================================
/*
竹弘の要望(2026-11-29):

    「ジャケ写表示画像のピンチインピンチアウト対応です。表示エリアは変えず、
      その中でアーティストの作品の一つであるジャケ画像を拡大、縮小できるようにしたいです」

決めたこと(竹弘 2026-11-29。のりの案に賛成):

    ・枠(#jacket-big)の大きさと場所は変えない。枠の中で絵だけを大きくする
      (枠は overflow:hidden なので、はみ出した外側は見えない)
    ・縮めるのは1倍まで(枠いっぱいが最小。それより小さくすると枠の中にすき間ができる)
    ・拡大の上限は、絵の細かさで決める(下の getJacketZoomMax)。どの絵も少なくとも2倍、多くても3倍
    ・拡大している間は、指1本で絵を動かせる。絵の端より外は出さない
    ・拡大している時にタップすると、1倍に戻る(閉じない。竹弘の答え (a)
      「拡大している時に、うっかり閉じないため」)。1倍の時のタップは今までどおり閉じる
    ・📷 のカメラの最中は、今までどおりカメラのピンチ(js/jacket-camera.js。v262)だけが動く

【上限の決め方 ―― 絵の1点が、画面で1px(CSS の px)より大きくならない所まで】

    上限 = 絵の細かさ(一辺の点の数)÷ 枠の内側の一辺(px)。それを 2〜3 に収める

    竹弘の GALAXY(枠の内側 約341px・精細さ 3)での例:

        絵の細かさ                     割り算     上限
        1400点・1200点(配信の曲に多い)  4.1・3.5  ×3
        1080点(自作ジャケの最大)       3.2       ×3
        600点(高嶺の花子さん)          1.8       ×2
        480点(DB の中くらいの箱)       1.4       ×2
        403点(奥 華子 の曲)            1.2       ×2

    ⚠️ 精細さ 3 の画面では、1倍の時点ですでに約1020点が要ります。だから 600点の絵は
       1倍で約1.7倍、403点の絵は約2.5倍に引き伸ばされて見えています。細かさの足りない絵は
       すぐぼやけるので2倍で止め、足りている絵だけ3倍まで行けるようにしました。
    ⚠️ 「絵の細かさ」は、今、枠に出している絵で測ります(getJacketZoomDetailSide)。
       開いた直後は DB の 480点の絵なので2倍まで。元のファイルから読み直した鮮明な絵
       (「3-1.」)が重なると、その絵の細かさで上限が上がります(上がるだけで、下がりはしない)。
    ⚠️ 鮮明な絵は v296 から、いちばん拡大した時の点の数でほどきます(「3-1.」の
       【引き伸ばさない】)。1倍の点の数のままだと、拡大した時にぼやけるためです。

【どうやって大きくするか ―― 絵に transform を付ける】

    枠の中の絵(DB の絵 .jacket-big-img と、鮮明な絵 .jacket-big-hd)に、
    c014.html の CSS で同じ transform を付けてあります:

        transform : translate(x, y) scale(倍率)     transform-origin : 左上

    ここでは、その x・y・倍率を、枠の CSS 変数(--jacket-zoom-x / -y / -scale)に入れるだけです
    (applyJacketZoom)。2枚の絵は同じ変数を読むので、いつもぴったり重なったまま動きます。
    読み直しの絵が後から枠に入っても(attachJacketHd)、同じ変数を読むので何もしなくてよい。

    transform-origin を左上にしているので、絵の上の点 p は、画面では「倍率 × p + (x, y)」に来ます。
    絵が枠を埋めている(すき間が無い)条件は、x・y が「枠の一辺 ×(1 − 倍率)」から 0 の間にあることです
    (clampJacketZoom)。

【指の動きの受け取り方 ―― カメラのピンチ(v262)と同じ作り】

    pointerdown / pointermove / pointerup の合図を、枠で受け取ります。指ごとの番号(pointerId)で
    今触れている指の場所を控え(jacketZoomPoints)、指の本数が変わるたびに「基準」を取り直します
    (startJacketZoomGesture)。基準 = その時の倍率・x・y と、指のまん中の場所・2本の指の間の距離。

        指を動かした時 … 倍率 = 基準の倍率 × 今の指の間の距離 ÷ 基準の距離
                          基準の時に指のまん中にあった絵の点が、今の指のまん中に来るように x・y を決める
                          (2本でつまめば、つまんだ所を中心に大きくなる。1本なら、その分だけ絵が動く)

    ⚠️ 本数が変わるたびに基準を取り直すのは、2本 → 1本に減った時などに、基準の距離が変わって
       倍率が飛ぶのを防ぐためです(カメラの handleLiveCameraPointerUp と同じ考え方)。
    ⚠️ 枠には CSS で touch-action:none を付けています。付けないと、2本指の動きをブラウザが
       画面の拡大・スクロールに使ってしまい、ここに届きません。

【タップの見分け方 ―― ピンチや指で動かした直後の click は捨てる】

    特大表示は「どこをタップしても閉じる」作りです(受け口の jacketPanelEl の click)。
    ピンチの終わりや、指で絵を動かした後に、ブラウザが click を送ってくることがあります
    (指の動きが小さかった時)。それで閉じたり1倍に戻ったりしないよう、ピンチした・絵が動いた
    指の動きが終わってから JACKET_ZOOM_SWALLOW_MS の間に来た click は捨てます(handleJacketPanelClick)。
    ⚠️ 1倍の時に指1本で触っただけでは、絵は動かないので捨てません(今までどおり、タップで閉じる)。
*/

/*
拡大の上限の下限と上限(倍)。上の【上限の決め方】の「2〜3 に収める」です。
どの絵でも少なくとも JACKET_ZOOM_MIN_LIMIT 倍まで、多くても JACKET_ZOOM_MAX_LIMIT 倍まで拡大できます。
⚠️ JACKET_ZOOM_MAX_LIMIT は、鮮明な絵を何点でほどくか(「3-1.」の runJacketReload)にも使っています。
   上げる時は、ほどく絵が大きくなる(メモリを食う)ことも考えること。
*/
const JACKET_ZOOM_MIN_LIMIT = 2;
const JACKET_ZOOM_MAX_LIMIT = 3;

/*
鮮明な絵をほどく一辺の上限(点)。元の絵が 3000点などと大きくても、ここで止めます。
2048点 × 2048点 × 4バイト ≒ 17MB。これだけあれば、竹弘の GALAXY の枠(約341px)なら6倍まで細かい
(上限の3倍には十分)。
*/
const JACKET_ZOOM_DECODE_MAX_PX = 2048;

/*
指を離した時、倍率がこれより小さければ1倍にそろえます。
1.02倍のような「ほんの少しだけ大きい」状態で残ると、見た目はほぼ1倍なのに、タップしても
閉じない(1倍に戻るだけ)ので、竹弘が戸惑うためです。
*/
const JACKET_ZOOM_SNAP_SCALE = 1.05;

/*
ピンチした・指で絵を動かした後、この時間(ms)の間に来た click は捨てます(上の【タップの見分け方】)。
指を離してから click が来るまでは、ふつう 0.1秒もかかりません。0.4秒あれば取りこぼしません。
*/
const JACKET_ZOOM_SWALLOW_MS = 400;

/*
タップで1倍に戻る時に、するっと戻す時間(ms)。c014.html の #jacket-big.jacket-zoom-easing の
transition(0.25s)と同じ数字です。⚠️ 片方だけ変えないこと(戻り切る前に印が外れて、途中で止まる)。
*/
const JACKET_ZOOM_EASE_MS = 250;

/*
指を動かしたとみなす距離(px)。絵がこれより動いたら「指で動かした」として、後の click を捨てます。
*/
const JACKET_ZOOM_MOVE_SLOP_PX = 4;

/*
今の拡大の状態です。

    scale … 倍率(1 = 枠いっぱい)
    x, y  … 絵の左上が、枠の内側の左上からどれだけずれているか(px。拡大している時は 0 以下)
*/
let jacketZoom = { scale:1, x:0, y:0 };

/*
枠に触れている指の場所です。pointerId(指ごとの番号)→ { x, y }(枠の内側の左上からの px)。
*/
const jacketZoomPoints = new Map();

/*
今の指の動きの基準です(startJacketZoomGesture が作る。上の【指の動きの受け取り方】)。

    scale, x, y … 基準を取った時の拡大の状態
    center      … 基準を取った時の、指のまん中の場所
    distance    … 基準を取った時の、2本の指の間の距離(1本の時は 0)

指が全部離れると null に戻ります。
*/
let jacketZoomGesture = null;

/*
最初の指が触れてから、全部離れるまでの1回の操作の控えです(🐛に残すためと、後の click を捨てるため)。

    startScale … 操作を始めた時の倍率
    pinched    … 2本指で倍率を変えたか
    moved      … 絵が動いたか(倍率か場所が変わった)

全部の指が離れると null に戻ります。
*/
let jacketZoomSession = null;

/*
この時刻(performance.now() の ms)までに来た click は捨てます(上の【タップの見分け方】)。
*/
let jacketZoomSwallowUntilMs = 0;

/*
タップで1倍に戻している最中の印を外すタイマーです(resetJacketZoom)。
*/
let jacketZoomEaseTimer = 0;


/**
 * 今、ピンチ・指で動かすを受け付けてよいかを返します。
 *
 * 受け付けるのは、特大表示が開いていて、枠に絵(.jacket-big-img)が出ている時だけです。
 * カメラの最中(js/jacket-camera.js がピンチを受け持つ)と、ジャケットが無い曲(📷 の印だけ)は受け付けません。
 */
function isJacketZoomable(){

    return !!(
        jacketPanelEl &&
        jacketPanelEl.style.display !== "none" &&
        jacketUiState !== "camera" &&
        jacketBigEl.querySelector("img.jacket-big-img")
    );

}

/**
 * 枠の内側の一辺(px)を返します。縁取り(JACKET_BIG_BORDER_PX)を除いた大きさです。
 *
 * ⚠️ clientWidth は「縁取りの内側」の幅です(offsetWidth は縁取りを含む)。絵が並ぶのは内側なので、
 *    こちらを使います。
 */
function getJacketZoomFrameSize(){

    return jacketBigEl.clientWidth;

}

/**
 * 今、枠に出している絵の細かさ(一辺の点の数)を返します。
 *
 *     鮮明な絵(「3-1.」)が重なっている時 … その絵の点の数
 *     重なっていない時                    … DB の絵(や、撮った直後の確認中の絵)の点の数
 *     まだ読み込めていない時              … 0
 */
function getJacketZoomDetailSide(){

    if(jacketHdCanvas &&
       jacketHdCanvas.parentNode === jacketBigEl &&
       jacketHdCanvas.classList.contains("jacket-big-hd-on")){

        return Math.min(jacketHdCanvas.width,jacketHdCanvas.height);

    }

    return getJacketBigShownSide();

}

/**
 * 拡大の上限(倍)を返します(上の【上限の決め方】)。
 */
function getJacketZoomMax(){

    const side  = getJacketZoomDetailSide();
    const frame = getJacketZoomFrameSize();

    if(!side || !frame){ return JACKET_ZOOM_MIN_LIMIT; }

    return Math.min(
        JACKET_ZOOM_MAX_LIMIT,
        Math.max(JACKET_ZOOM_MIN_LIMIT,side / frame)
    );

}

/**
 * 倍率・x・y を、使ってよい範囲に収めて返します。
 *
 *     倍率 … 1 〜 上限(getJacketZoomMax)
 *     x・y … 枠の一辺 ×(1 − 倍率)〜 0(絵が枠を埋めたまま。すき間を作らない)
 *
 * @return {Object} { scale, x, y }
 */
function clampJacketZoom(scale,x,y){

    const frame = getJacketZoomFrameSize();

    const s = Math.min(getJacketZoomMax(),Math.max(1,scale));

    const lowest = frame * (1 - s);

    return {
        scale : s,
        x     : Math.min(0,Math.max(lowest,x)),
        y     : Math.min(0,Math.max(lowest,y))
    };

}

/**
 * 今の拡大の状態(jacketZoom)を、枠の CSS 変数に入れます。
 *
 * c014.html の .jacket-big-img / .jacket-big-hd が、この変数で transform を作ります
 * (上の【どうやって大きくするか】)。
 */
function applyJacketZoom(){

    jacketBigEl.style.setProperty("--jacket-zoom-x",jacketZoom.x + "px");
    jacketBigEl.style.setProperty("--jacket-zoom-y",jacketZoom.y + "px");
    jacketBigEl.style.setProperty("--jacket-zoom-scale",String(jacketZoom.scale));

}

/**
 * 拡大の状態を変えます(範囲に収めてから入れる)。
 *
 * @return {boolean} 絵が実際に動いたか(倍率か場所が変わったか)
 */
function setJacketZoom(scale,x,y){

    const next = clampJacketZoom(scale,x,y);

    const moved =
        Math.abs(next.scale - jacketZoom.scale) > 0.001 ||
        Math.abs(next.x - jacketZoom.x) > 0.5 ||
        Math.abs(next.y - jacketZoom.y) > 0.5;

    jacketZoom = next;

    applyJacketZoom();

    return moved;

}

/**
 * 1倍に戻します。
 *
 * @param {boolean} ease … true ならするっと戻す(タップで戻す時)、false ならすぐ(開く・閉じる・絵を入れ替える時)
 */
function resetJacketZoom(ease){

    clearTimeout(jacketZoomEaseTimer);

    /*
    するっと戻す時だけ、枠に印(jacket-zoom-easing)を付けます。印がある間だけ、c014.html の CSS で
    transform に transition(動きを時間をかけて見せる指定)が効きます。
    ⚠️ 指で動かしている間は印を付けません(指に遅れて絵が付いてくるようになるため)。
    */
    if(ease){

        jacketBigEl.classList.add("jacket-zoom-easing");

        jacketZoomEaseTimer = setTimeout(function(){
            jacketBigEl.classList.remove("jacket-zoom-easing");
        },JACKET_ZOOM_EASE_MS);

    }
    else{

        jacketBigEl.classList.remove("jacket-zoom-easing");

    }

    jacketZoom = { scale:1, x:0, y:0 };

    jacketZoomPoints.clear();
    jacketZoomGesture = null;
    jacketZoomSession = null;

    applyJacketZoom();

}

/**
 * 画面の上の場所(clientX / clientY)を、枠の内側の左上からの場所(px)に直します。
 */
function getJacketZoomLocalPoint(clientX,clientY){

    const rect = jacketBigEl.getBoundingClientRect();

    // clientLeft / clientTop は縁取りの太さ(左と上)です
    return {
        x : clientX - rect.left - jacketBigEl.clientLeft,
        y : clientY - rect.top  - jacketBigEl.clientTop
    };

}

/**
 * 今触れている指の「まん中の場所」と「2本の指の間の距離」を測ります。
 *
 * ⚠️ 距離を測るのは、触れている指がちょうど2本の時だけです(3本以上の時は 0 = 倍率を変えない。
 *    指のまん中で絵を動かすだけ)。
 *
 * @return {Object} { center:{x,y}, distance }。指が無ければ null
 */
function measureJacketZoomPoints(){

    const points = Array.from(jacketZoomPoints.values());

    if(points.length === 0){ return null; }

    let sumX = 0;
    let sumY = 0;

    for(const p of points){
        sumX += p.x;
        sumY += p.y;
    }

    const center = { x:sumX / points.length, y:sumY / points.length };

    const distance = (points.length === 2)
        ? Math.hypot(points[0].x - points[1].x,points[0].y - points[1].y)
        : 0;

    return { center:center, distance:distance };

}

/**
 * 指の動きの基準を取り直します(指の本数が変わるたび。上の【指の動きの受け取り方】)。
 */
function startJacketZoomGesture(){

    const measured = measureJacketZoomPoints();

    if(!measured){

        jacketZoomGesture = null;

        return;

    }

    jacketZoomGesture = {
        scale    : jacketZoom.scale,
        x        : jacketZoom.x,
        y        : jacketZoom.y,
        center   : measured.center,
        distance : measured.distance
    };

}

/**
 * 指が触れた時(pointerdown)。
 */
function handleJacketZoomPointerDown(event){

    if(!isJacketZoomable()){ return; }

    /*
    タップで1倍に戻している最中に触れたら、戻す動きをやめて、指にすぐ付いてくるようにします。
    */
    if(jacketBigEl.classList.contains("jacket-zoom-easing")){

        clearTimeout(jacketZoomEaseTimer);

        jacketBigEl.classList.remove("jacket-zoom-easing");

    }

    jacketZoomPoints.set(event.pointerId,getJacketZoomLocalPoint(event.clientX,event.clientY));

    if(!jacketZoomSession){

        jacketZoomSession = { startScale:jacketZoom.scale, pinched:false, moved:false };

    }

    startJacketZoomGesture();

}

/**
 * 指が動いた時(pointermove)。
 */
function handleJacketZoomPointerMove(event){

    if(!jacketZoomPoints.has(event.pointerId)){ return; }

    jacketZoomPoints.set(event.pointerId,getJacketZoomLocalPoint(event.clientX,event.clientY));

    const gesture = jacketZoomGesture;

    if(!gesture || !isJacketZoomable()){ return; }

    const measured = measureJacketZoomPoints();

    if(!measured){ return; }

    /*
    ---- 倍率 ----
    2本の指の間の距離が、基準の時から何倍に広がったか(つまんだら縮む)。
    */
    let scale = gesture.scale;

    if(gesture.distance > 0 && measured.distance > 0){

        scale = gesture.scale * measured.distance / gesture.distance;

        if(jacketZoomSession){ jacketZoomSession.pinched = true; }

    }

    /*
    ⚠️ 倍率は、場所を決める前に 1〜上限へ収めます。
       収める前の倍率(例:上限 ×3 なのに指は ×8 まで広がっている)で場所を計算すると、
       上限に当たった後も指を広げるほど、つまんだ所がずれて絵が隅へ流れていきます
       (sandbox/test-jacket-zoom-v296.html の B で見つけた)。
    */
    scale = Math.min(getJacketZoomMax(),Math.max(1,scale));

    /*
    ---- 場所 ----
    基準の時に指のまん中にあった「絵の上の点」(倍率を掛ける前の場所)を求め、
    その点が、今の指のまん中に来るように x・y を決めます。

        絵の上の点 = (基準の指のまん中 − 基準の x・y)÷ 基準の倍率
        新しい x・y = 今の指のまん中 − 新しい倍率 × 絵の上の点
    */
    const imageX = (gesture.center.x - gesture.x) / gesture.scale;
    const imageY = (gesture.center.y - gesture.y) / gesture.scale;

    const before = { x:jacketZoom.x, y:jacketZoom.y, scale:jacketZoom.scale };

    setJacketZoom(
        scale,
        measured.center.x - scale * imageX,
        measured.center.y - scale * imageY
    );

    /*
    絵が少しでも動いたら(倍率が変わったか、JACKET_ZOOM_MOVE_SLOP_PX より動いたら)、
    この操作の後の click を捨てる印を付けます。
    ⚠️ 1倍の時に指1本で触っただけなら、絵は動かない(端から出さない)ので印は付きません。
    */
    if(jacketZoomSession &&
       (Math.abs(jacketZoom.scale - before.scale) > 0.001 ||
        Math.abs(jacketZoom.x - gesture.x) > JACKET_ZOOM_MOVE_SLOP_PX ||
        Math.abs(jacketZoom.y - gesture.y) > JACKET_ZOOM_MOVE_SLOP_PX)){

        jacketZoomSession.moved = true;

    }

}

/**
 * 指が離れた時(pointerup / pointercancel)。
 *
 * まだ指が残っていれば、残った指で基準を取り直します。全部離れたら、操作を締めくくります。
 */
function handleJacketZoomPointerUp(event){

    if(!jacketZoomPoints.delete(event.pointerId)){ return; }

    if(jacketZoomPoints.size > 0){

        startJacketZoomGesture();

        return;

    }

    jacketZoomGesture = null;

    finishJacketZoomSession();

}

/**
 * 1回の操作(最初の指が触れてから、全部離れるまで)を締めくくります。
 *
 *     ・ピンチした・絵が動いた → この後の click を捨てる(上の【タップの見分け方】)
 *     ・ほんの少しだけ大きい(JACKET_ZOOM_SNAP_SCALE より小さい)→ 1倍にそろえる
 */
function finishJacketZoomSession(){

    const session = jacketZoomSession;

    jacketZoomSession = null;

    if(!session){ return; }

    if(session.pinched || session.moved){

        jacketZoomSwallowUntilMs = performance.now() + JACKET_ZOOM_SWALLOW_MS;

    }

    if(jacketZoom.scale > 1 && jacketZoom.scale < JACKET_ZOOM_SNAP_SCALE){

        resetJacketZoom(true);

    }

    if(session.pinched){

        // 【開発用調査ログ】(v296)上限が絵の細かさどおりに決まっているかを、実機で確かめるため
        console.log(
            "特大表示を拡大しました : ×" + session.startScale.toFixed(2) +
            " → ×" + jacketZoom.scale.toFixed(2) +
            "(上限 ×" + getJacketZoomMax().toFixed(2) +
            " / 絵の細かさ " + getJacketZoomDetailSide() + "点" +
            " / 枠の内側 " + getJacketZoomFrameSize() + "px)"
        );

    }

}

/**
 * 特大表示のどこかがタップされた時(jacketPanelEl の click)。
 *
 *     ピンチした・指で絵を動かした直後 … 何もしない(その操作の終わりに来た click なので捨てる)
 *     拡大している                     … 1倍に戻す(閉じない。竹弘の答え (a))
 *     1倍                              … 閉じる(v204 からの「どこをタップしても閉じる」)
 *
 * ⚠️ v295 までは、jacketPanelEl の click に closeJacketView をそのまま付けていました。
 *    ボタン・曲名など、押せる部品が stopPropagation() で止めている決まりは今までどおりです
 *    (受け口の説明)。
 */
function handleJacketPanelClick(){

    if(performance.now() < jacketZoomSwallowUntilMs){ return; }

    if(jacketZoom.scale > 1){

        resetJacketZoom(true);

        // 【開発用調査ログ】(v296)タップで閉じずに1倍に戻ったかを、実機で確かめるため
        console.log("特大表示をタップしたので、1倍に戻しました(拡大している時は閉じません)");

        return;

    }

    closeJacketView();

}


// ==========================================================
// 4. 受け口
// ==========================================================
/*
⚠️ **上半分の枠(#np-jacket)に、ここで直接タップを付けます。**

js/upper-area.js は曲が変わるたびに枠の**中身**(innerHTML)を
入れ替えますが、**枠そのものは作り直しません。** だから起動時に
1回付けるだけで、どの曲でも効きます。

こうすることで、**完成している js/upper-area.js を1文字も
書き換えずに済みます**(デグレ防止のいちばん確実な形)。
*/
if(npJacketEl){

    npJacketEl.addEventListener("click",openJacketView);

}

/*
竹弘の指定:「どこをタップしても閉じる」。

パネル全体で受けているので、画像の上でも余白でも閉じます。

⚠️⚠️ **この作りのせいで、パネルの中に「押せるもの」を足す時は
   必ず stopPropagation() が要ります**(押下がここまで上がってきて
   画面が閉じてしまうため)。v207で足したボタン2つは、それぞれの
   処理の先頭で止めてあります。**次に何か足す人も忘れないこと。**

(v296)拡大している時のタップは、閉じずに1倍へ戻します(竹弘の答え (a))。
その振り分けは handleJacketPanelClick(「3-5.」)が受け持ちます。1倍の時は今までどおり閉じます。
*/
if(jacketPanelEl){

    jacketPanelEl.addEventListener("click",handleJacketPanelClick);

}

/*
ジャケのピンチ・指で動かす(v296。「3-5.」)。ジャケット枠(#jacket-big)そのものに付けます。

⚠️ js/jacket-camera.js も同じ枠に、カメラのピンチの受け口を付けています(v262)。どちらも
   「自分の出番か」を最初に確かめるので(こちらは isJacketZoomable = カメラの最中は動かない、
   あちらは isLiveCameraPinchable = カメラの最中だけ動く)、同時に動くことはありません。
⚠️ 枠は特大表示を開いている間ずっと同じもので、中の絵だけが入れ替わります。だから起動時に
   1回付けるだけで済みます。
*/
if(jacketBigEl){

    jacketBigEl.addEventListener("pointerdown",handleJacketZoomPointerDown);
    jacketBigEl.addEventListener("pointermove",handleJacketZoomPointerMove);
    jacketBigEl.addEventListener("pointerup",handleJacketZoomPointerUp);
    jacketBigEl.addEventListener("pointercancel",handleJacketZoomPointerUp);

}

/*
曲名・アーティストをタッチすると、横に流して全文を見せます(v258、竹弘の指定)。

    「曲名やアーティスト名が長い場合、メニュー画面と同じでタッチすることで
      スクロールさせて全体を読めるようにして欲しい」

js/list-view.js の triggerMarquee() をそのまま借ります(上半分の曲名の
js/upper-area.js と同じ借り方)。渡すのは外側の「窓」で、あの関数は窓の中の
最初の子(文字の入った span)を動かします。流れる速さも戻り方も、メニュー画面と
まったく同じになります。

⚠️ stopPropagation() が要ります(すぐ上の「どこをタップしても閉じる」)。
   無いと、流し始めた瞬間に画面が閉じます。
⚠️ 押せるのは文字の上だけです。窓は文字の幅に縮んでいるので(c014.html)、
   文字の横の何も無い所を押せば、今までどおり閉じます。
⚠️ 赤い注意書きを出している間は、2行は visibility:hidden で隠れていて
   タッチを受けません(押すと幕まで届いて閉じる。今までどおり)。
*/
if(jacketBigTitleEl){

    jacketBigTitleEl.addEventListener("click",function(event){
        event.stopPropagation();
        triggerMarquee(jacketBigTitleEl);
    });

}

if(jacketBigArtistEl){

    jacketBigArtistEl.addEventListener("click",function(event){
        event.stopPropagation();
        triggerMarquee(jacketBigArtistEl);
    });

}

/*
ジャケット差し替えの受け口(v207で新設、v208で3ボタン＋確認に)。

⚠️ **どのボタンの処理も先頭で stopPropagation() を呼んでいます。**
   1つでも忘れると、そのボタンを押した瞬間に画面が閉じます。
*/
if(jacketBtnOriginalEl){
    jacketBtnOriginalEl.addEventListener("click",openArtworkChoices);
}

if(jacketBtnMyFileEl){
    jacketBtnMyFileEl.addEventListener("click",startJacketFromMyFile);
}

if(jacketBtnCameraEl){
    jacketBtnCameraEl.addEventListener("click",startJacketFromCamera);
}

// ---- 確認中の3つ ----
if(jacketBtnAcceptEl){
    jacketBtnAcceptEl.addEventListener("click",acceptJacketPending);
}

if(jacketBtnRetryEl){
    jacketBtnRetryEl.addEventListener("click",retryJacketSource);
}

if(jacketBtnCancelEl){
    jacketBtnCancelEl.addEventListener("click",cancelJacketPending);
}

// ---- アプリ内カメラの 📸 と ✕・ピンチ(v212・v262)は js/jacket-camera.js の受け口 ----

// ---- 上書きの確認(v210) ----
if(jacketBtnOverwriteEl){
    jacketBtnOverwriteEl.addEventListener("click",confirmJacketOverwrite);
}

if(jacketBtnOverwriteCancelEl){
    jacketBtnOverwriteCancelEl.addEventListener("click",cancelJacketOverwrite);
}

/*
⚠️ アートワークの選び直しのボタンは**その都度作る**ので、
   受け口は renderArtworkChoices() の中で付けています
   (どの画像を持っているかが曲ごとに違うため)。
*/

/*
見えないファイル選択の受け口。

"change" は「選んだ内容が変わった」時に起きる合図です。
カメラで撮った直後も、写真フォルダから選んだ直後も、ここへ来ます。
**2つとも同じ処理**へ繋ぎます(受け取った後にやることは同じで、
違うのは「どこから来たか」だけ。それは jacketPendingSource が
覚えています)。

⚠️ カメラを使っている間、ノリRunは裏に回ります。**音は鳴り続けます**
   (2デッキ構造で音が途切れないため)が、戻ってくるまでに曲が次へ
   繋がっていることがあります。だから保存先は currentTrackId ではなく
   jacketViewTrackId です(ファイル上部の解説)。
*/
if(jacketMyFileInputEl){
    jacketMyFileInputEl.addEventListener("change",handleJacketFileChosen);
}

/*
⚠️ v213で、カメラ用のファイル入力への受け口は無くなりました
   (📷 はアプリ内カメラで完結するため)。
*/
