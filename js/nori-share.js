/*
======================================================================
 nori-share.js ── ノリ注入データの受け渡し(QR)

----------------------------------------------------------------------

【このファイルの役割】

 ノリ注入したデータ(BPM・1拍目・接続点・表打ちの答え)を、ほかのスマホの
 ノリRun へ、カメラで受け渡すための仕組みです。

   曲一覧のノリ注入ボタン(🕺)を長押し … ボタンの上に「QR」が開く(🐇 と同じフリック)
   指を「QR」へ滑らせて離す             … 特大表示と同じ場所に、その曲の QR が出る
   ふつうのタップ                       … 今までどおりノリ注入の画面(js/nori.js。何も変えていない)

----------------------------------------------------------------------

【竹弘の要望と、決めたこと(2026-11-29)】

    竹弘:「ノリ注入データの受け渡しを、他のスマホのノリRunとQRコードで行いたいです」
          「ノリ注入ボタンの長押しで、検索ボタンと一緒でフリックにします。普段は長押しは
            しないと思うので今まで通りです。上にQRボタンを付けて欲しいです。
            将来、下に自動解析を付けたいです」

    ・カメラで撮れれば QR でなくてもよい → のりの答え:QR がいちばん敷居が低い
      (作る側は MIT のライブラリ1ファイル〔lib/qrcode-generator.js〕、読む側は Chrome に入っている機能)
    ・受け取る側も同じ QR ボタン。🛌 の曲で押すとカメラが開いて読む / 🕺 の曲にも上書きで受け取れる
      (竹弘「1.2.OKです」)
    ・段に分けて作る(竹弘「ALLOKです」):
          段1(v298)… 送る側。長押し → QR を出す。ライセンスと商標の表示  ← この版
          段2(v299)… 読む側。QR の画面のボタンの行に 📷 を足す。読んで照らし合わせ、画面に出すだけ
          段3(v300)… 受け取る。ノリ注入の最後の確認(A地点の微調整)から始め、確定保存で 🕺
    ・フリックは「上 = QR」の1つだけ。将来の「下 = 自動解析」の場所は空けておく
      (CLAUDE.md の「追加3」の 💡)

 ⚠️ 商標:「QRコード」はデンソーウェーブの登録商標です。商品名・サービス名に「QRコード」を入れるのは
    控えてほしい、と公式の FAQ にあるので、ボタンの名前は「QR」にし、機能の名前にも「QRコード」は
    入れていません。登録商標の一文は ⚙️ →「📜 ライセンス」の一覧の一番下(商標の欄)に載せています。
    特許は、規格どおりの QR には使わないとデンソーウェーブが宣言しています(申請も利用料も要らない)。
    くわしくは CLAUDE.md「いまの到達点」の QR の項目。

----------------------------------------------------------------------

【js/list-view.js を触らずに、長押しを受け取る仕組み】

 曲一覧の行は js/list-view.js が作り、ノリ注入ボタンの click もそこで付けています(完成したファイル)。
 このファイルは、曲一覧の入れ物(#menu-list = menuListEl)で指の合図をまとめて受け取ります。
 行の中で起きた合図は、入れ物まで上がってくるためです(行を作り直しても付け直さなくてよい)。

    pointerdown … ノリ注入ボタンの上なら、長押しのタイマーを始める
    pointermove … タイマーの途中で指が動いたら(一覧のスクロール)、やめる
                  メニューが開いた後は、「QR」の上にあるかを見る
    pointerup   … メニューが開いていれば、選んだものを動かす(「QR」の上でなければ何もしない = やめる)
    click       … 長押しの後に来た click は、入れ物で捕まえて捨てる(ノリ注入の画面が開かないように)

 ⚠️ click を捨てるのは「捕まえる段階」(capture)で受け取るためです。合図は、外側の入れ物 → 内側の
    ボタンの順に「捕まえる段階」を通り、ボタンに着いてから外へ「上がる段階」を通ります。
    捕まえる段階で止めれば(stopPropagation)、ボタンの click(injectNori)まで届きません。

----------------------------------------------------------------------

【長押しの後に一覧がスクロールしない仕組み】

 曲の行は touch-action:pan-y(縦のスクロールはブラウザに任せる)です。長押しでメニューが開いた後に
 指を上へ滑らせると、そのままだとブラウザが一覧のスクロールを始めてしまい、指の合図が途切れます
 (pointercancel)。

 そこで、メニューが開いている間だけ、入れ物の touchmove(指が動いた合図。pointer より古い仕組み)で
 preventDefault() を呼び、ブラウザにスクロールを始めさせません。
 ⚠️ { passive:false } を付けて受け取ります。付けないと「preventDefault を呼ばない約束」の受け取り方になり、
    呼んでも効きません。
 ⚠️ タイマーの途中で指が動いた時(ふつうのスクロール)は、何もしません(今までどおりスクロールできる)。

 経緯 → (段1 の実機の後に devlog/ へ)
======================================================================
*/


// ==========================================================
// 1. 決まった数字
// ==========================================================
/*
長押しとみなす長さ(ms)。竹弘と決めた 0.5秒です(2026-11-29)。
*/
const NORI_SHARE_LONG_PRESS_MS = 500;

/*
長押しの途中で、指がこれより動いたら(px)、一覧のスクロールとみなしてやめます。
Chrome がスクロールを始める距離(約15px)より少し手前にしています。
*/
const NORI_SHARE_MOVE_CANCEL_PX = 10;

/*
ノリ注入ボタンの中心から、「QR」のボタンの中心までの距離(px)。🐇 と同じ数字です(js/jump.js の JUMP_MENU_DISTANCE)。
指で滑らせるのにちょうどよい距離で、同じ仲間の操作なので揃えています。
*/
const NORI_SHARE_MENU_DISTANCE = 48;

/*
長押しの後、この時間(ms)の間に来た click は捨てます(上の【js/list-view.js を触らずに…】)。
指を離してから click が来るまでは、ふつう 0.1秒もかかりません。
*/
const NORI_SHARE_SWALLOW_CLICK_MS = 600;

/*
QR に入れるデータの「ノリRun の印」と、データの形の版です。
受け取る側(段2)は、印が違う QR(ほかのアプリの QR)を読んだら弾き、版を見て読み方を決めます。
⚠️ 中身の形を変えたら、NORI_SHARE_FORMAT_VERSION を1つ上げること(古い形を送ってくる人もいるため)。
*/
const NORI_SHARE_APP_MARK = "NoriRun";
const NORI_SHARE_FORMAT_VERSION = 1;

/*
QR に入れる曲名・アーティスト名の長さの上限(文字)。
日本語は1文字 3バイトなので、30文字で 90バイト。長い名前で QR の目が細かくなりすぎないようにします
(目が細かいほど、カメラで読みにくくなる)。名前は照らし合わせの参考に使うだけなので、頭の30文字で足ります。
*/
const NORI_SHARE_TEXT_MAX_CHARS = 30;

/*
QR の誤り訂正の強さ。"M" は、QR の約15%が汚れて(反射・指の影で)読めなくても復元できる強さです。
L(7%)/ M(15%)/ Q(25%)/ H(30%)の4つがあり、強くするほど目が細かくなります。
画面に出した QR を別のスマホで撮るので、ふつうの M にしています。
*/
const NORI_SHARE_QR_LEVEL = "M";

/*
QR のまわりの白い余白(目の数)。QR の規格で「4目以上」と決まっています。
余白が無いと、まわりの模様と QR の境目が分からず、読み取れないことがあります。
*/
const NORI_SHARE_QR_QUIET_MODULES = 4;


// ==========================================================
// 2. 画面の部品と状態
// ==========================================================

const noriShareMenuEl      = document.getElementById("nori-share-menu");
const noriShareQrOptionEl  = document.getElementById("nori-share-option-qr");
const noriSharePanelEl     = document.getElementById("nori-share-panel");
const noriShareFrameEl     = document.getElementById("nori-share-frame");
const noriShareCanvasEl    = document.getElementById("nori-share-canvas");
const noriShareMessageEl   = document.getElementById("nori-share-message");
const noriShareNamesEl     = document.getElementById("nori-share-names");
const noriShareTitleEl     = document.getElementById("nori-share-title");
const noriShareArtistEl    = document.getElementById("nori-share-artist");
const noriShareButtonsEl   = document.getElementById("nori-share-buttons");

/*
⚠️ ✕(#nori-share-close-btn)には、受け口を付けていません。押した合図が画面(#nori-share-panel)まで
   上がってきて、画面の「どこをタップしても閉じる」で閉じるためです(下の「7. 受け口」)。
   段2 で 📷 を足す時は、そちらの受け口の頭で stopPropagation() を呼ぶこと(呼ばないと押した瞬間に閉じる。
   特大表示のボタンと同じ決まり。js/jacket.js の「4. 受け口」)。
*/

/*
今の長押しの控えです(指が触れてから離れるまで)。無ければ null。

    pointerId … どの指か
    trackId   … 長押ししている曲
    button    … 長押ししているノリ注入ボタン
    startX/Y  … 指が触れた場所(動いたかを見るため)
    timer     … 長押しのタイマー
    open      … メニューが開いたか
    option    … 「QR」のボタンの当たり判定の四角 { left, top, right, bottom }
    active    … 今、指が「QR」の上にあるか
*/
let noriSharePress = null;

/*
この時刻(performance.now() の ms)までに来た click は捨てます(長押しの後の click)。
*/
let noriShareSwallowClickUntilMs = 0;

/*
QR の画面に出している曲です(段2 で、この曲に受け取る時にも使う)。閉じると null。
*/
let noriShareTrackId = null;


// ==========================================================
// 3. QR に入れるデータを作る
// ==========================================================
/*
【何を入れるか】(竹弘と決めた 2026-11-29。のりの案に竹弘「OK」)

    入れる                       何のため
    ───────────────────────  ───────────────────────────────
    app  "NoriRun"               ノリRun のデータの印(ほかの QR を弾く)
    v    1                       データの形の版
    bpm  manualBPM               竹弘が耳で測った BPM(心臓部)
    s    startTS                 1拍目(イヤホンの遅れは差し引き済み = 受け取る人のイヤホンに関係なく使える)
    e    endTS                   接続点(13拍目)
    so   strideOffsetBeats       表打ちの確認 2/2 の答え(0 か 1)
    dur  duration                曲の長さ(秒)。受け取る側が「同じ曲か」を照らし合わせる、いちばん頼りになる手がかり
    t    曲名(頭の30文字)       照らし合わせの参考(文字化けや頭の曲番号で違うことがある)
    a    アーティスト名(同じ)   同じ
    f    ファイルの形式          mp3 / m4a / wav など(1拍目のずれを後で調べる時の手がかり)

    入れない:baseBPM(自動で調べた値。manualBPM があれば使われない)/ userBPM(送る人のメインメニューの
    好み。ノリ注入を保存すると消す値)/ tick13TS(使っていない・書き込まない決まり)

【形】JSON(文字で書いたデータの決まった書き方)にして、QR に入れます。全部で 150〜350 バイトほど。
    JSON.stringify は、データを JSON の文字に直す命令です(受け取る側は JSON.parse で戻す)。
*/

/**
 * その曲の、QR に入れるデータを作ります。
 *
 * @param  {Object} track … music_library の曲
 * @return {Object|null}  データ。ノリ注入のデータがそろっていない曲は null
 */
function buildNoriSharePayload(track){

    if(!track){ return null; }

    const bpm = Number(track.manualBPM);
    const startSec = Number(track.startTS);
    const endSec = Number(track.endTS);

    /*
    ⚠️ 🕺 でも、データがそろっていない曲があります。v146 より前は、ノリ注入ボタンを押すと
       「注入済みの印」を付けるだけの仮の作りだったためです(js/nori.js の injectNori の説明)。
       そういう曲の QR を作っても受け取る側で使えないので、作りません。
    */
    if(!(bpm > 0) || !(endSec > startSec)){ return null; }

    const title = (typeof buildTitleText === "function")
        ? buildTitleText(track)
        : (track.title || track.file_name || "");

    return {
        app : NORI_SHARE_APP_MARK,
        v   : NORI_SHARE_FORMAT_VERSION,
        bpm : roundNoriShare(bpm,6),
        s   : roundNoriShare(startSec,4),
        e   : roundNoriShare(endSec,4),
        so  : (track.strideOffsetBeats === 1) ? 1 : 0,
        dur : roundNoriShare(Number(track.duration) || 0,2),
        t   : cutNoriShareText(title),
        a   : cutNoriShareText(track.artist || ""),
        f   : getNoriShareFileType(track.file_name)
    };

}

/**
 * 小数を、決めた桁で丸めます(QR を小さく保つため)。
 *
 *     bpm … 小数6桁(5分の曲でも、拍のずれは 0.001ms より小さい)
 *     s・e … 小数4桁(0.1ms。接続の合格基準 30ms よりずっと細かい)
 *     dur … 小数2桁(照らし合わせに使うだけ)
 */
function roundNoriShare(value,digits){

    const scale = Math.pow(10,digits);

    return Math.round(value * scale) / scale;

}

/**
 * 文字を頭から NORI_SHARE_TEXT_MAX_CHARS 文字までにします。
 *
 * ⚠️ Array.from(文字) で1文字ずつに分けてから数えます。絵文字などは JavaScript の中では
 *    2つ分(サロゲートペア)で数えられ、slice でそのまま切ると、絵文字がまっぷたつになって化けるためです。
 */
function cutNoriShareText(text){

    return Array.from(String(text || "")).slice(0,NORI_SHARE_TEXT_MAX_CHARS).join("");

}

/**
 * ファイルの名前から、形式(拡張子。小文字)を取り出します。無ければ空の文字。
 */
function getNoriShareFileType(fileName){

    const match = String(fileName || "").match(/\.([A-Za-z0-9]+)$/);

    return match ? match[1].toLowerCase() : "";

}

/**
 * データを、QR に入れる文字にします(JSON)。
 */
function encodeNoriSharePayload(payload){

    return JSON.stringify(payload);

}

/**
 * 文字を QR にします(lib/qrcode-generator.js。MIT ライセンス)。
 *
 * ⚠️ 日本語(曲名)を正しく入れるため、文字をバイトに直す方法を UTF-8 にします。
 *    ライブラリの初めの設定は「1文字 = 1バイト」で、日本語が化けます。
 *    本家の qrcode_UTF8.js がしているのと同じ1行です(そのファイルは同梱していない。中身はこの1行だけ)。
 *
 * @return {Object} ライブラリの QR(getModuleCount() と isDark(行,列) を持つ)
 */
function makeNoriShareQr(text){

    qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];

    /*
    qrcode(型番, 誤り訂正の強さ)。型番 0 は「データが入るいちばん小さい型番を、ライブラリが選ぶ」です。
    型番は 1〜40 で、1つ上がるごとに一辺の目が4つ増えます(型番1 = 21目、型番10 = 57目)。
    */
    const qr = qrcode(0,NORI_SHARE_QR_LEVEL);

    qr.addData(text,"Byte");

    qr.make();

    return qr;

}

/**
 * 文字を UTF-8 にした時のバイト数を返します(🐛に出すため)。
 * TextEncoder は「文字を UTF-8 のバイトの並びに直す」ブラウザの道具です。
 */
function countNoriShareBytes(text){

    return new TextEncoder().encode(text).length;

}


// ==========================================================
// 4. QR を描く
// ==========================================================
/**
 * QR を <canvas> に描きます。
 *
 * 【くっきり描くために】
 *
 *     1目 = 画面の点(デバイスのピクセル)の整数倍、にします。半端な大きさだと、目と目の境目が
 *     ぼやけて灰色になり、カメラで読みにくくなります。
 *
 *         1目の点の数 = 切り捨て(枠の内側の点の数 ÷(目の数 + 余白 4目 × 2))
 *
 *     canvas の大きさ(点)= 1目の点の数 × 目の数。CSS の大きさ = それ ÷ devicePixelRatio
 *     (画面の点と canvas の点が1対1になる)。枠より少しだけ小さくなった分は、枠の白で埋まります。
 *
 * @param  {Object} qr      … makeNoriShareQr の答え
 * @param  {number} cssSide … 描いてよい一辺(CSS の px。枠の内側)
 * @return {Object} { count:目の数, cell:1目の点の数, px:canvas の一辺の点の数 }
 */
function drawNoriShareQr(qr,cssSide){

    const ratio = window.devicePixelRatio || 1;

    const count = qr.getModuleCount();
    const cells = count + NORI_SHARE_QR_QUIET_MODULES * 2;

    const cell = Math.max(1,Math.floor(cssSide * ratio / cells));
    const px   = cell * cells;

    noriShareCanvasEl.width  = px;
    noriShareCanvasEl.height = px;

    noriShareCanvasEl.style.width  = (px / ratio) + "px";
    noriShareCanvasEl.style.height = (px / ratio) + "px";

    const ctx = noriShareCanvasEl.getContext("2d");

    // ⚠️ 白地に黒で描きます(色を付けない)。色を付けると、読めないカメラがあります
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0,0,px,px);

    ctx.fillStyle = "#000000";

    const quiet = NORI_SHARE_QR_QUIET_MODULES;

    for(let row = 0; row < count; row++){
        for(let col = 0; col < count; col++){
            if(qr.isDark(row,col)){
                ctx.fillRect((col + quiet) * cell,(row + quiet) * cell,cell,cell);
            }
        }
    }

    return { count:count, cell:cell, px:px };

}


// ==========================================================
// 5. 長押しとフリック
// ==========================================================
/**
 * 指が触れた時(pointerdown)。ノリ注入ボタンの上なら、長押しのタイマーを始めます。
 */
function handleNoriSharePointerDown(event){

    /*
    closest は「自分か、自分を包む要素のうち、この形に合う一番近いもの」を探す命令です。
    ボタンの中の絵文字の上に指があっても、ボタンが見つかります。
    */
    const button = event.target && event.target.closest ? event.target.closest(".norinori-btn") : null;

    if(!button || button.disabled){ return; }

    // マウスの右ボタンなどは受け取りません(パソコンで試す時のため)
    if(event.pointerType === "mouse" && event.button !== 0){ return; }

    const row = button.closest(".music-row");
    const trackId = row ? row.dataset.trackId : null;
    const track = (trackId && typeof libraryMap !== "undefined") ? libraryMap[trackId] : null;

    /*
    段1 では 🕺(ノリ注入済み)の曲だけです。🛌 の曲の長押しは、読む側を作る段2 から。
    */
    if(!track || !track.is_analyzed){ return; }

    cancelNoriSharePress();

    const press = {
        pointerId : event.pointerId,
        trackId   : trackId,
        button    : button,
        startX    : event.clientX,
        startY    : event.clientY,
        timer     : 0,
        open      : false,
        option    : null,
        active    : false
    };

    press.timer = setTimeout(function(){ openNoriShareMenu(press); },NORI_SHARE_LONG_PRESS_MS);

    noriSharePress = press;

}

/**
 * 指が動いた時(pointermove)。
 */
function handleNoriSharePointerMove(event){

    const press = noriSharePress;

    if(!press || event.pointerId !== press.pointerId){ return; }

    if(!press.open){

        // 長押しの途中で指が動いた = 一覧のスクロール。長押しはやめます(スクロールは今までどおり)
        if(Math.hypot(event.clientX - press.startX,event.clientY - press.startY) > NORI_SHARE_MOVE_CANCEL_PX){
            cancelNoriSharePress();
        }

        return;

    }

    updateNoriShareSelection(event.clientX,event.clientY);

}

/**
 * 指が離れた時(pointerup)。
 */
function handleNoriSharePointerUp(event){

    const press = noriSharePress;

    if(!press || event.pointerId !== press.pointerId){ return; }

    if(!press.open){

        // 長押しになる前に離した = ふつうのタップ。何もしません(ノリ注入の画面は js/list-view.js の click が開く)
        cancelNoriSharePress();

        return;

    }

    // 長押しの後に来る click は捨てます(ノリ注入の画面が開かないように)
    noriShareSwallowClickUntilMs = performance.now() + NORI_SHARE_SWALLOW_CLICK_MS;

    const chosen = press.active;
    const trackId = press.trackId;

    closeNoriShareMenu();

    noriSharePress = null;

    /*
    「QR」の上で離した時だけ、QR の画面を開きます。それ以外の場所で離したら何も起きません
    (🐇 と同じ「やっぱりやめる」)。
    */
    if(chosen){ openNoriSharePanel(trackId); }

}

/**
 * 指の追跡が打ち切られた時(pointercancel)。電話が来た時・ブラウザがスクロールを始めた時など。
 */
function handleNoriSharePointerCancel(event){

    const press = noriSharePress;

    if(!press || event.pointerId !== press.pointerId){ return; }

    if(press.open){ closeNoriShareMenu(); }

    cancelNoriSharePress();

}

/**
 * 長押しのタイマーを止めて、控えを捨てます。
 */
function cancelNoriSharePress(){

    if(noriSharePress){ clearTimeout(noriSharePress.timer); }

    noriSharePress = null;

}

/**
 * 長押しになった時。ノリ注入ボタンの上に「QR」を開きます(🐇 と同じ形。js/jump.js の openJumpMenu)。
 */
function openNoriShareMenu(press){

    if(noriSharePress !== press || !noriShareMenuEl || !noriShareQrOptionEl){ return; }

    // 長押しの間に、行が作り直されてボタンが無くなっていたら、やめます
    if(!press.button.isConnected){

        cancelNoriSharePress();

        return;

    }

    const btnRect = press.button.getBoundingClientRect();

    const centerX = btnRect.left + btnRect.width  / 2;
    const centerY = btnRect.top  + btnRect.height / 2;

    noriShareMenuEl.style.display = "block";

    /*
    「QR」のボタンの大きさは CSS で決まっています(.nori-share-option。40px)。出してから測ります
    (display:none の間は大きさが 0 と返るため)。
    */
    const width  = noriShareQrOptionEl.offsetWidth;
    const height = noriShareQrOptionEl.offsetHeight;

    // 上へ出すので、y を引きます(画面の座標は、下へ行くほど y が大きい)
    const left = centerX - width / 2;
    const top  = centerY - NORI_SHARE_MENU_DISTANCE - height / 2;

    noriShareQrOptionEl.style.left = left + "px";
    noriShareQrOptionEl.style.top  = top  + "px";

    noriShareQrOptionEl.classList.remove("nori-share-active");

    press.option = { left:left, top:top, right:left + width, bottom:top + height };
    press.active = false;
    press.open   = true;

    /*
    setPointerCapture は「この指の動きを、最後までこの要素に届けてほしい」とブラウザに頼む命令です
    (🐇 と同じ)。指が「QR」の上へ出ても、ボタンに合図が届き、入れ物(#menu-list)まで上がってきます。
    ⚠️ 指がもう離れていた時などは失敗するので、try で受け止めます(失敗しても、合図は入れ物に届く)。
    */
    try{ press.button.setPointerCapture(press.pointerId); }
    catch(error){ /* 何もしない */ }

    press.button.classList.add("nori-share-pressing");

    if(navigator.vibrate){ navigator.vibrate(15); }

}

/**
 * 指が「QR」の上にあるかを見て、光らせます(🐇 と同じ。js/jump.js の updateJumpSelection)。
 */
function updateNoriShareSelection(clientX,clientY){

    const press = noriSharePress;

    if(!press || !press.open || !press.option){ return; }

    const o = press.option;

    const inside = (clientX >= o.left && clientX <= o.right && clientY >= o.top && clientY <= o.bottom);

    if(inside === press.active){ return; }

    press.active = inside;

    noriShareQrOptionEl.classList.toggle("nori-share-active",inside);

    // 選ぶ先が変わった瞬間に軽く震わせます(走りながらでも指先で分かるように。🐇 と同じ 15ms)
    if(inside && navigator.vibrate){ navigator.vibrate(15); }

}

/**
 * 開いた「QR」を片付けます。
 */
function closeNoriShareMenu(){

    if(noriShareMenuEl){ noriShareMenuEl.style.display = "none"; }

    if(noriShareQrOptionEl){ noriShareQrOptionEl.classList.remove("nori-share-active"); }

    if(noriSharePress && noriSharePress.button){
        noriSharePress.button.classList.remove("nori-share-pressing");
    }

}


// ==========================================================
// 6. QR の画面
// ==========================================================
/**
 * その曲の QR の画面を開きます(特大表示と同じ場所に出す)。
 *
 * @param {string} trackId … 曲
 */
function openNoriSharePanel(trackId){

    if(!noriSharePanelEl || typeof libraryMap === "undefined"){ return; }

    const track = libraryMap[trackId];

    if(!track){ return; }

    noriShareTrackId = trackId;

    const title = (typeof buildTitleText === "function") ? buildTitleText(track) : (track.title || track.file_name || "");

    noriShareTitleEl.textContent  = title;
    noriShareArtistEl.textContent = track.artist || "";

    /*
    ⚠️ 画面に出してから測ります(display:none の中の部品は、場所も大きさも 0 と返るため)。
       出してから描き終えるまでは同じ処理の中で続けて行うので、途中の姿は目に映りません
       (ブラウザは、処理が一区切りつくまで画面を描き直さない。js/jacket.js の openJacketView と同じ)。
    */
    noriSharePanelEl.style.display = "flex";

    const size = layoutNoriSharePanel();

    const payload = buildNoriSharePayload(track);

    if(!payload){

        noriShareCanvasEl.style.display = "none";
        noriShareMessageEl.style.display = "";

        console.log("ノリ注入データの QR を作れませんでした : " + track.file_name +
                    "(BPM・1拍目・接続点がそろっていない。ノリ注入をやり直すと作れます)");

        return;

    }

    noriShareMessageEl.style.display = "none";
    noriShareCanvasEl.style.display  = "";

    const text = encodeNoriSharePayload(payload);

    try{

        const qr = makeNoriShareQr(text);

        // 枠の内側(縁取り 3px × 2 を除いた大きさ)いっぱいに描きます
        const drawn = drawNoriShareQr(qr,size - NORI_SHARE_FRAME_BORDER_PX * 2);

        console.log(
            "ノリ注入データの QR を出しました : " + track.file_name +
            " / " + countNoriShareBytes(text) + "バイト" +
            " / 型番 " + ((drawn.count - 17) / 4) + "・誤り訂正 " + NORI_SHARE_QR_LEVEL +
            "・目 " + drawn.count + "×" + drawn.count +
            "・1目 " + drawn.cell + "点" +
            " / 中身 : " + text
        );

    }
    catch(error){

        noriShareCanvasEl.style.display = "none";
        noriShareMessageEl.style.display = "";

        console.error("ノリ注入データの QR を作れませんでした :",track.file_name,error && (error.message || error));

    }

}

/*
QR の枠の縁取りの太さ(px)。c014.html の #nori-share-frame の border と同じ数字です
(特大表示の JACKET_BIG_BORDER_PX と同じ考え方)。⚠️ CSS の border を変えたら、ここも一緒に変えること。
*/
const NORI_SHARE_FRAME_BORDER_PX = 3;

/**
 * QR の画面の部品を、特大表示と同じ場所に置きます(js/jacket.js の「1. 大きさと置き場所」と同じ決め方)。
 *
 *     QR の枠       … 上半分のカードの短い辺いっぱい(内側に 4px)。カードの真ん中
 *     曲名・アーティスト … 曲一覧の操作パネルの段(findJacketNamesSlot)
 *     ボタンの行     … 曲一覧のいちばん上の行の欄(findJacketButtonSlot)
 *
 * ⚠️ 数字と、段・欄の測り方は js/jacket.js のものを借ります(同じ場所に出すと決めたので、
 *    決め方を2か所に書かない)。typeof で「ある」と確かめてから使い、無い時は同じ数字の控えを使います。
 *
 * @return {number} QR の枠の一辺(px。縁取りを含む外側)
 */
function layoutNoriSharePanel(){

    const upperEl = document.getElementById("upper-area");
    const upperRect = upperEl ? upperEl.getBoundingClientRect() : { left:0, top:0, width:window.innerWidth, height:window.innerHeight / 2 };

    const inset   = (typeof JACKET_BIG_INSET_PX === "number")    ? JACKET_BIG_INSET_PX    : 4;
    const minSize = (typeof JACKET_BIG_MIN_SIZE_PX === "number") ? JACKET_BIG_MIN_SIZE_PX : 120;
    const gap     = (typeof JACKET_BUTTON_GAP_PX === "number")   ? JACKET_BUTTON_GAP_PX   : 8;
    const maxBtn  = (typeof JACKET_BUTTON_MAX_PX === "number")   ? JACKET_BUTTON_MAX_PX   : 48;

    let size = Math.floor(Math.min(upperRect.width,upperRect.height) - inset * 2);

    size = Math.max(size,minSize);

    noriShareFrameEl.style.width  = size + "px";
    noriShareFrameEl.style.height = size + "px";
    noriShareFrameEl.style.left   = Math.round(upperRect.left + (upperRect.width  - size) / 2) + "px";
    noriShareFrameEl.style.top    = Math.round(upperRect.top  + (upperRect.height - size) / 2) + "px";

    const namesSlot  = (typeof findJacketNamesSlot  === "function") ? findJacketNamesSlot()  : null;
    const buttonSlot = (typeof findJacketButtonSlot === "function") ? findJacketButtonSlot() : null;

    placeNoriShareBox(noriShareNamesEl,namesSlot);
    placeNoriShareBox(noriShareButtonsEl,buttonSlot);

    // ボタンの大きさも特大表示と同じ決め方(3つ並ぶ時の大きさ。上限 48px)
    const buttonSize = Math.min(Math.floor((size - gap * 2) / 3),maxBtn);

    noriSharePanelEl.style.setProperty("--nori-share-btn-size",buttonSize + "px");

    return size;

}

/**
 * 箱を、決めた欄にぴったり重ねます(js/jacket.js の placeJacketBox と同じ)。
 */
function placeNoriShareBox(boxEl,slot){

    if(!boxEl || !slot){ return; }

    boxEl.style.left   = slot.left   + "px";
    boxEl.style.top    = slot.top    + "px";
    boxEl.style.width  = slot.width  + "px";
    boxEl.style.height = slot.height + "px";

}

/**
 * QR の画面を閉じます。
 *
 * ⚠️ js/back-guard.js が、下の帯の「<」の時にこの名前で呼びます(関数の名前を文字で持っている)。
 *    名前を変える時は、あちらの一覧も一緒に直すこと。
 */
function closeNoriSharePanel(){

    if(!noriSharePanelEl){ return; }

    noriSharePanelEl.style.display = "none";

    // 絵を捨てます(大きさを 0 にすると、中の絵のメモリが返る)
    noriShareCanvasEl.width  = 0;
    noriShareCanvasEl.height = 0;

    noriShareTrackId = null;

}


// ==========================================================
// 7. 受け口
// ==========================================================
if(menuListEl){

    menuListEl.addEventListener("pointerdown",handleNoriSharePointerDown);
    menuListEl.addEventListener("pointermove",handleNoriSharePointerMove);
    menuListEl.addEventListener("pointerup",handleNoriSharePointerUp);
    menuListEl.addEventListener("pointercancel",handleNoriSharePointerCancel);

    /*
    メニューが開いている間だけ、一覧のスクロールを止めます(冒頭の【長押しの後に一覧がスクロールしない仕組み】)。
    */
    menuListEl.addEventListener("touchmove",function(event){

        if(noriSharePress && noriSharePress.open && event.cancelable){ event.preventDefault(); }

    },{ passive:false });

    /*
    長押しの後の click を捨てます(冒頭の【js/list-view.js を触らずに…】。capture:true = 捕まえる段階)。
    */
    menuListEl.addEventListener("click",function(event){

        if(performance.now() < noriShareSwallowClickUntilMs){

            noriShareSwallowClickUntilMs = 0;

            event.stopPropagation();
            event.preventDefault();

        }

    },true);

    /*
    ノリ注入ボタンの長押しで、ブラウザのメニュー(contextmenu)が出ないようにします。
    Chrome は長押しの時に contextmenu の合図を送ります。ボタンの上では出すものが無いので止めます。
    */
    menuListEl.addEventListener("contextmenu",function(event){

        if(event.target && event.target.closest && event.target.closest(".norinori-btn")){ event.preventDefault(); }

    });

}

/*
QR の画面は、特大表示と同じく「どこをタップしても閉じる」(竹弘と決めた 2026-11-29「閉じ方は特大表示と同じ」)。
✕ も同じ。下の帯の「<」は js/back-guard.js が closeNoriSharePanel を呼びます。
*/
if(noriSharePanelEl){

    noriSharePanelEl.addEventListener("click",closeNoriSharePanel);

}
