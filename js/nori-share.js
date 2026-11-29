/*
======================================================================
 nori-share.js ── ノリ注入データの受け渡し(QR)

----------------------------------------------------------------------

【このファイルの役割】

 ノリ注入したデータ(BPM・1拍目・接続点・表打ちの答え)を、ほかのスマホの
 ノリRun へ、カメラで受け渡すための仕組みです。

   曲一覧のノリ注入ボタン(🕺・🛌)を長押し … ボタンの上に「QR」が開く(🐇 と同じフリック)
   指を「QR」へ滑らせて離す                … 特大表示と同じ場所に、QR の画面が開く
        🕺 の曲 … その曲の QR を出す(送る)。ボタンの行の 📷 で、相手の QR を読むこともできる(上書きで受け取る)
        🛌 の曲 … すぐカメラが開いて、相手の QR を読む(受け取る)(v300)
   ふつうのタップ                          … 今までどおりノリ注入の画面(js/nori.js。何も変えていない)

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
          段1(v298)… 送る側。長押し → QR を出す。ライセンスと商標の表示
          段2(v300)… 読む側。QR の画面のボタンの行に 📷 を足す。読んで照らし合わせ、画面に出す
          段3(v306)… 受け取る。読めた結果の「🕺 この曲に保存」→ 確認 → そのまま保存して 🕺  ← この版
                      (竹弘 2026-11-29「一致したら、上書き確認をして上書きして終了でいいです。微調整などは、
                        読み込み完了後に、のり注入をタップすればいい」)
          (v299 はノリ注入の画面の直し、v301〜v305 は起動の直しと起動の画面の1本化を先に入れたので、
           段2 は v300、段3 は v306 になった)
    ・「QR」のボタンは、文字ではなく QR らしい黒と白の絵にする(竹弘 2026-11-29「QRコードっぽい黒と白のイラスト
      作れないかな」。v300。のりが描いた単純な図形なので著作権の心配は無く、絵だけなら商標の表示も要らない)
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

----------------------------------------------------------------------

【QR を読む仕組み(v300 = 段2)】

 カメラの映像を QR の枠の中に流し、Chrome に入っている「バーコードを見つける道具」(BarcodeDetector)に、
 0.25秒ごとに映像を見せて QR を探してもらいます(scanNoriShareFrame)。見つかったら、中の文字を確かめます。

    ノリRun の印が無い(ほかのアプリの QR) … 枠の下に一言出して、探し続ける
    新しい版のデータ                       … 「アプリを新しくしてください」と出して止める
    数字が壊れている                       … 「読み取れませんでした」と出して止める
    ノリRun のデータ                       … カメラを止め、枠の中に中身と照らし合わせの結果を出す(showNoriShareResult)

 ⚠️ 読んだだけでは保存しません(DB に書かない)。保存するのは、読めた結果の「🕺 この曲に保存」を押して、
    確認で「保存する / 上書きする」を押した時だけです(v306 = 段3。下の【受け取って保存する仕組み】)。

----------------------------------------------------------------------

【受け取って保存する仕組み(v306 = 段3)】

 読めた結果の画面(showNoriShareResult)に「🕺 この曲に保存」を出します。押すと(takeNoriSharePayload)、

    ① 枠の中に確認を出す(🕺 の曲は「上書きしますか?」、🛌 の曲は「保存しますか?」。長さが違う時は ⚠️ の一言も入れる)。
       ボタンは「やめる」(読めた結果の画面に戻る)と「保存する / 上書きする」
       ⚠️ ブラウザの確認の小窓(confirm)は使わない(出ている間 JavaScript が止まり、曲を鳴らしながらだとカチッや
          繋ぎの処理まで止まるため。v129 からアプリ全体で使わない方針)
    ② 「保存する / 上書きする」なら、ノリ注入の確定保存と同じ形で保存する(finishNoriShareSave → saveNoriSharePayload)
         BPM・1拍目・接続点・表打ちの答えを書く / 再生ピッチ(userBPM)を消して元ピッチに戻す /
         🛌 → 🕺 の印と注入日時(js/nori.js の markNoriInjected)/ 曲一覧のその行を描き直す(refreshRow)/
         今かかっている曲なら、新しい BPM を当て直す(applyTrackTempo)
    ③ QR の画面を閉じて、一言(「ノリ注入のデータを保存しました」)

 竹弘の決めた形(2026-11-29):「一致したら、上書き確認をして上書きして終了でいいです。微調整などは、読み込み完了後に、
 のり注入をタップすればいい」→ 受け取った時にノリ注入の画面は開きません。合わせ直したい時は、保存した後に 🕺 を
 タップすれば、いつものノリ注入の画面(保存した値で A地点の微調整から)が開きます。
 ⚠️ CD の取り込み方などで、曲の頭に入っている無音の長さが人によって少し違うと、受け取った値が数ms〜数十ms ずれることが
    あります。その時は 🕺 から A地点と B地点の両方で、同じ量だけ合わせ直します(長さが同じなら、ふつうはそのまま使える)。
 ⚠️ 長さが違う曲(⚠️ が出た時)でも保存できます(竹弘 OK 2026-11-29)。別の版でも使えることがあり、だめなら 🕺 から
    直せるためです。確認の文に「⚠️ 長さが ◯秒 違います」を入れて、知った上で選んでもらいます。
 ⚠️ 🛌 の曲(上書きするデータが無い時)も確認を出します(竹弘 OK。押し間違えの防止)。
 ⚠️ ノリ注入の画面(js/tap.js)は触っていません。保存の形は js/tap.js の saveTapResult・confirmTapPhase と同じにしています
    (あちらを変える時は、こちらも見ること)。
 ⚠️ BarcodeDetector は Android の Chrome にある道具です(Google Play 開発者サービスを使う)。無い端末では
    「この端末では QR を読めません」と出し、🐛 に理由を残します。ライブラリは要らない(ライセンスの一覧にも載せない)。
 ⚠️ QR から読んだ文字は「外から来た文字」です。画面に出す時は必ず textContent に入れます(innerHTML に入れない)。
    曲名などの長さも NORI_SHARE_TEXT_MAX_CHARS で切ります(どんな QR を読まされても、画面が崩れないように)。
 ⚠️ カメラは、閉じた時・読めた時・アプリが裏へ回った時に必ず止めます(stopNoriShareCamera)。
    止め忘れると、カメラのランプが点いたままになり、電池を食い続けます(特大表示のカメラと同じ決まり)。

 経緯 → (QR の段3 まで終わったら devlog/ へ)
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

/*
(v300)QR を探す間隔(ms)。0.25秒ごとに、カメラの映像を BarcodeDetector に見せます。
短くしすぎると、探すたびの計算で電池と処理を食います(曲は鳴り続けているので、軽く保つ)。
人がスマホを構えて QR を枠に入れる速さには、0.25秒で十分追いつきます。
*/
const NORI_SHARE_SCAN_INTERVAL_MS = 250;

/*
(v300)カメラに頼む映像の大きさ(点)。QR を読むだけなので、ジャケを撮るカメラ(1920×1080)より小さくします
(大きいほど、探す計算が重くなる)。画面に出した QR の1目は 14点ほどあるので、これで十分に読めます。
ideal で頼むので、端末に合う近い大きさが返ってきます。
*/
const NORI_SHARE_CAMERA_WIDTH  = 1280;
const NORI_SHARE_CAMERA_HEIGHT = 720;

/*
(v300)送った曲と、この曲の長さの差がこれ以下(秒)なら「同じ曲のようです」と出します。
同じ音源なら、取り込んだソフトや形式が違っても長さの差はふつう 0.1秒より小さく、1秒あれば余裕があります
(CD の曲と曲の間の空白の付け方で 2秒くらい違うことはある。その時は ⚠️ で知らせる)。
⚠️ 段2 では知らせるだけです(受け取る・受け取らないは段3 で決める)。
*/
const NORI_SHARE_SAME_SONG_SEC = 1.0;

/*
(v300)ノリRun の QR ではない QR を読んだ時、枠の下の一言を出しておく時間(ms)。
*/
const NORI_SHARE_HINT_FLASH_MS = 2000;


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

// (v300)QR を読む部品:カメラの映像・枠の下の一言・読めた結果・📷 のボタン
const noriShareVideoEl     = document.getElementById("nori-share-video");
const noriShareHintEl      = document.getElementById("nori-share-hint");
const noriShareResultEl    = document.getElementById("nori-share-result");
const noriShareReadBtnEl   = document.getElementById("nori-share-read-btn");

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

/*
(v300)QR の画面が今、何を出しているか。出す部品とボタンを決める場所は setNoriShareMode の1か所だけです
(特大表示の jacketUiState と同じ考え方。あちこちで display を触ると、2つ同時に出る事故が起きる)。

    "show"    … その曲の QR を出している(🕺)。ボタン:📷 ✕。枠をタップすると閉じる
    "camera"  … カメラで相手の QR を探している。ボタン:✕。枠をタップしても閉じない(構え直しで触るため)
    "result"  … 読めたデータを出している。ボタン:📷(読み直す)✕。枠をタップしても閉じない(読むため)
    "message" … 一言だけ出している(QR を作れない・カメラが使えない など)。ボタン:📷 ✕
*/
let noriShareMode = "";

/*
(v300)カメラの控え。

    noriShareCameraStream    … 借りている映像の流れ(止める時に使う)
    noriShareCameraRequestNo … カメラを開くたび・止めるたびに1つ増やす番号。許可を待っている間・QR を探している途中に
                               閉じられたら、戻ってきた時に番号が違うので、何もせずに終わる(js/tap.js の tapOpenRequestNo と同じ考え方)
    noriShareDetector        … BarcodeDetector(一度作ったら使い回す)
    noriShareScanTimer       … 次に QR を探すタイマー
    noriShareHintTimer       … 枠の下の一言を元に戻すタイマー
    noriShareLastSkipped     … 最後に読み飛ばした QR の文字(🐛 に同じ行を何度も出さないため)
*/
let noriShareCameraStream    = null;
let noriShareCameraRequestNo = 0;
let noriShareDetector        = null;
let noriShareScanTimer       = 0;
let noriShareHintTimer       = 0;
let noriShareLastSkipped     = "";

/*
(v306)いちばん最後に読めたノリ注入のデータ(parseNoriSharePayload の payload)と、その QR の文字。
読めた結果の画面の「🕺 この曲に保存」で使います(takeNoriSharePayload)。閉じたら空に戻します。
*/
let noriShareReceivedPayload = null;
let noriShareReceivedText    = "";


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
// 4-2. 読み取った文字を確かめる(v300 = 段2)
// ==========================================================
/**
 * QR から読み取った文字を確かめて、ノリRun のデータに直します。
 *
 * ⚠️ QR の中身は「外から来た文字」です。どんな文字が来ても止まらないよう、ここで全部確かめます。
 *    数字は Number で直して有限か(isFinite)を見て、文字は長さを切ります。
 *
 * @param  {string} text … QR の中の文字
 * @return {Object} 読めた時 { ok:true, payload:{ bpm, s, e, so, dur, t, a, f, v } }
 *                  読めない時 { ok:false, why:"notNoriRun" | "newer" | "broken", v }
 *                      notNoriRun … ノリRun の QR ではない(ほかのアプリの QR・ただの文字)
 *                      newer      … 新しい版のノリRun が作ったデータ(このアプリでは読み方が分からない)
 *                      broken     … ノリRun の印はあるが、数字がおかしい
 */
function parseNoriSharePayload(text){

    let data = null;

    /*
    JSON.parse は、JSON の文字をデータに戻す命令です。JSON でない文字だと失敗する(エラーを投げる)ので、
    try で受け止めて「ノリRun の QR ではない」にします。
    */
    try{ data = JSON.parse(String(text)); }
    catch(error){ return { ok:false, why:"notNoriRun" }; }

    if(!data || typeof data !== "object" || data.app !== NORI_SHARE_APP_MARK || typeof data.v !== "number"){
        return { ok:false, why:"notNoriRun" };
    }

    if(data.v > NORI_SHARE_FORMAT_VERSION){
        return { ok:false, why:"newer", v:data.v };
    }

    const bpm = Number(data.bpm);
    const s   = Number(data.s);
    const e   = Number(data.e);
    const dur = Number(data.dur);

    /*
    BPM は 0 より大きく 1000 より小さい・1拍目は 0 以上・接続点は 1拍目より後ろ、を確かめます
    (ノリ注入の画面が保存する値の形と同じ。js/nori-share.js の buildNoriSharePayload が作る形)。
    */
    if(!(isFinite(bpm) && bpm > 0 && bpm < 1000) || !(isFinite(s) && s >= 0) || !(isFinite(e) && e > s)){
        return { ok:false, why:"broken", v:data.v };
    }

    return {
        ok      : true,
        payload : {
            v   : data.v,
            bpm : bpm,
            s   : s,
            e   : e,
            so  : (data.so === 1) ? 1 : 0,
            dur : (isFinite(dur) && dur > 0) ? dur : 0,
            t   : cutNoriShareText(typeof data.t === "string" ? data.t : ""),
            a   : cutNoriShareText(typeof data.a === "string" ? data.a : ""),
            f   : String(typeof data.f === "string" ? data.f : "").slice(0,8)
        }
    };

}

/**
 * 送った曲と、この曲の長さを比べます。
 *
 * @return {Object} { known:比べられたか, diff:差(秒。絶対値), same:NORI_SHARE_SAME_SONG_SEC 以下か }
 */
function compareNoriShareDuration(payload,track){

    const theirs = Number(payload && payload.dur) || 0;
    const mine   = Number(track && track.duration) || 0;

    if(!(theirs > 0) || !(mine > 0)){ return { known:false, diff:0, same:false }; }

    const diff = Math.abs(theirs - mine);

    return { known:true, diff:diff, same:diff <= NORI_SHARE_SAME_SONG_SEC };

}

/**
 * 秒を「分:秒」の文字にします(例:334.06 → "5:34"、小数2桁なら 20.8542 → "0:20.85")。
 *
 * @param {number} sec      … 秒
 * @param {number} decimals … 秒の小数の桁(0 なら切り捨てて整数)
 */
function formatNoriShareClock(sec,decimals){

    const value = Math.max(0,Number(sec) || 0);

    const minutes = Math.floor(value / 60);
    const rest    = value - minutes * 60;

    const secText = (decimals > 0) ? rest.toFixed(decimals) : String(Math.floor(rest));

    // 秒が1桁の時は前に 0 を足します(5:04 のように)。小数があっても整数の部分で見ます
    const padded = (Math.floor(rest) < 10) ? "0" + secText : secText;

    return minutes + ":" + padded;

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
    v298(段1)は 🕺 の曲だけでした。v300(段2)から 🛌 の曲も長押しで「QR」が開きます
    (🛌 は送るデータが無いので、QR の画面はすぐカメラになって、相手の QR を読む)。
    ⚠️ 除外した曲のボタンは disabled なので、上の !button.disabled で受け付けていません。
    */
    if(!track){ return; }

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

    // (v300)前のカメラが残っていたら止めます(ふつうは閉じる時に止まっている。念のため。特大表示のカメラと同じ考え方)
    stopNoriShareCamera();

    /*
    (v300)🛌 の曲は送るデータが無いので、すぐカメラを開いて相手の QR を読みます。
    */
    if(!track.is_analyzed){

        openNoriShareCamera();

        return;

    }

    const payload = buildNoriSharePayload(track);

    if(!payload){

        setNoriShareMessage(["この曲は、","ノリ注入のデータが","そろっていません。","\n","ノリ注入をやり直すと、","QR を作れます。"]);

        console.log("ノリ注入データの QR を作れませんでした : " + track.file_name +
                    "(BPM・1拍目・接続点がそろっていない。ノリ注入をやり直すと作れます)");

        return;

    }

    const text = encodeNoriSharePayload(payload);

    try{

        const qr = makeNoriShareQr(text);

        setNoriShareMode("show");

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

        setNoriShareMessage(["QR を","作れませんでした。"]);

        console.error("ノリ注入データの QR を作れませんでした :",track.file_name,error && (error.message || error));

    }

}

/**
 * (v300)QR の画面に何を出すかを切り替えます。部品の出し入れとボタンを決めるのは、ここ1か所だけです
 * (上の noriShareMode の説明)。
 *
 * @param {string} mode … "show" / "camera" / "result" / "message"
 */
function setNoriShareMode(mode){

    noriShareMode = mode;

    noriShareCanvasEl.style.display  = (mode === "show")    ? "" : "none";
    noriShareVideoEl.style.display   = (mode === "camera")  ? "" : "none";
    noriShareHintEl.style.display    = (mode === "camera")  ? "" : "none";
    noriShareResultEl.style.display  = (mode === "result")  ? "" : "none";
    noriShareMessageEl.style.display = (mode === "message") ? "" : "none";

    // カメラの間は枠の中を黒にします(映像が来るまで白く光らないように。特大表示のカメラと同じ)
    noriShareFrameEl.classList.toggle("nori-share-frame-camera",mode === "camera");

    /*
    📷 は、カメラで探している間だけ隠します(探している最中に押しても意味が無いため)。
    ⚠️ 消す(display:none)と ✕ が真ん中へ動きますが、ボタンの行は「真ん中寄せ」なので、
       2つの時も1つの時も画面の芯をはさんで左右対称に並びます(特大表示と同じ決まり)。
    */
    if(noriShareReadBtnEl){

        noriShareReadBtnEl.style.display = (mode === "camera") ? "none" : "";
        noriShareReadBtnEl.title = (mode === "result") ? "もう一度読む" : "相手の QR を読む";

    }

}

/**
 * (v300)文を「意味の塊」ごとの span に分けて、要素に入れます(竹弘の決まり「文言は意味の塊で改行」)。
 * "\n" の所では改行(<br>)を入れます。
 *
 * ⚠️ 文字は textContent で入れます(QR から読んだ曲名などが来ても、HTML として読まれないように)。
 *
 * @param {HTMLElement} el     … 入れる先
 * @param {string[]}    chunks … 塊の並び
 */
function fillNoriShareChunks(el,chunks){

    el.textContent = "";

    for(const chunk of chunks){

        if(chunk === "\n"){

            el.appendChild(document.createElement("br"));

            continue;

        }

        const span = document.createElement("span");
        span.className = "text-chunk";
        span.textContent = chunk;

        el.appendChild(span);

    }

}

/**
 * (v300)枠の中に一言だけ出します(QR を作れない・カメラが使えない など)。
 */
function setNoriShareMessage(chunks){

    fillNoriShareChunks(noriShareMessageEl,chunks);

    setNoriShareMode("message");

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

    /*
    ⚠️⚠️ (v300)カメラを必ず止めます。ここを忘れると、画面を閉じてもカメラのランプが点いたままになり、
       電池を食い続けます(特大表示のカメラ v212 と同じ決まり)。
    */
    stopNoriShareCamera();

    noriSharePanelEl.style.display = "none";

    // 絵を捨てます(大きさを 0 にすると、中の絵のメモリが返る)
    noriShareCanvasEl.width  = 0;
    noriShareCanvasEl.height = 0;

    noriShareTrackId = null;
    noriShareMode = "";

    // (v306)読めたデータの控えも捨てます(次に開いた画面で、前の曲のデータを保存しないように)
    noriShareReceivedPayload = null;
    noriShareReceivedText = "";

}

/**
 * (v306)読めた結果の画面の「🕺 この曲に保存」が押された時(冒頭の【受け取って保存する仕組み】)。
 *
 * 枠の中に確認(「保存しますか?」/「上書きしますか?」と「保存する」「やめる」)を出します。
 *
 * ⚠️ ブラウザの確認の小窓(confirm・alert)は使いません。小窓が出ている間は JavaScript が丸ごと止まり、
 *    曲を鳴らしながら受け取った時に、カチッや曲の繋ぎの処理まで止まってしまうためです
 *    (v129 からアプリ全体で使わない方針。js/tap.js の showTapToast のコメント)。
 */
function takeNoriSharePayload(){

    const trackId = noriShareTrackId;
    const payload = noriShareReceivedPayload;

    const track = (trackId && typeof libraryMap !== "undefined") ? libraryMap[trackId] : null;

    if(!track || !payload){ return; }

    const match = compareNoriShareDuration(payload,track);

    const box = noriShareResultEl;

    box.textContent = "";

    const addLine = function(className,chunks){
        const line = document.createElement("div");
        line.className = className;
        fillNoriShareChunks(line,chunks);
        box.appendChild(line);
    };

    // 曲名は「外から来た文字」ではない(この端末の曲)が、ほかと同じく textContent で入れます
    const myTitle = (typeof buildTitleText === "function") ? buildTitleText(track) : (track.title || track.file_name || "");

    addLine("nori-share-result-title",[track.is_analyzed ? "🕺 上書きしますか?" : "🕺 保存しますか?"]);

    addLine("nori-share-confirm-song",[myTitle]);

    addLine("nori-share-confirm-text",track.is_analyzed
        ? ["この曲のノリ注入のデータを、","受け取ったデータで","上書きします。"]
        : ["受け取ったノリ注入のデータを、","この曲に保存します。"]);

    // 長さが違う・比べられない時は、知った上で選んでもらいます(竹弘 OK 2026-11-29)
    if(!match.known){
        addLine("nori-share-judge nori-share-judge-warn",["⚠️ 曲の長さを","比べられません"]);
    }
    else if(!match.same){
        addLine("nori-share-judge nori-share-judge-warn",["⚠️ 長さが " + match.diff.toFixed(1) + "秒 違います","(別の版かもしれません)"]);
    }

    const row = document.createElement("div");
    row.className = "nori-share-confirm-row";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "nori-share-take-btn";
    saveBtn.textContent = track.is_analyzed ? "上書きする" : "保存する";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "nori-share-cancel-btn";
    cancelBtn.textContent = "やめる";

    saveBtn.addEventListener("click",function(event){

        event.stopPropagation();

        saveBtn.disabled = true;
        cancelBtn.disabled = true;

        finishNoriShareSave(track,payload,match);

    });

    cancelBtn.addEventListener("click",function(event){

        event.stopPropagation();

        console.log("QR で受け取ったデータの保存をやめました : " + track.file_name);

        // 読めた結果の画面に戻します(📷 で読み直す・✕ で閉じる・もう一度「🕺 この曲に保存」を選べる)
        showNoriShareResult(payload,noriShareReceivedText);

    });

    row.appendChild(cancelBtn);
    row.appendChild(saveBtn);

    box.appendChild(row);

}

/**
 * (v306)確認で「保存する / 上書きする」が押された時。保存して、QR の画面を閉じ、一言を出します。
 * 保存できなかった時は、枠の中に一言を出します(📷 で読み直せる)。
 */
async function finishNoriShareSave(track,payload,match){

    const saved = await saveNoriSharePayload(track,payload,match);

    if(!saved){

        setNoriShareMessage(["保存に","失敗しました。","\n","もう一度","お試しください。"]);

        return;

    }

    closeNoriSharePanel();

    // 一言のお知らせ(ノリ注入の画面と同じ部品。js/tap.js の showTapToast。メインメニューの上でも出せる)
    if(typeof showTapToast === "function"){

        showTapToast("ノリ注入のデータを保存しました BPM " + Number(payload.bpm).toFixed(2));

    }

}

/**
 * (v306)QR で受け取ったノリ注入のデータを、この曲に保存します。
 *
 * ⚠️ ノリ注入の確定保存と同じ形にしています(js/tap.js の saveTapResult と confirmTapPhase の保存の後)。
 *    あちらを変える時は、こちらも見ること。
 *
 *     ① BPM・1拍目・接続点・表打ちの答えを書き、再生ピッチ(userBPM)を消す(元ピッチから鳴らすため。v254 と同じ理由)
 *     ② 🛌 → 🕺 の印と注入日時(js/nori.js の markNoriInjected。中で DB に書く)
 *     ③ 曲一覧のその行を描き直す(refreshRow)/ 今かかっている曲なら新しい BPM を当て直す(applyTrackTempo。v253 と同じ理由)
 *
 * ⚠️ 書くのに失敗した時は、書き換える前の値に戻します(画面と DB が食い違わないように)。
 *
 * @return {Promise<boolean>} 保存できたら true
 */
async function saveNoriSharePayload(track,payload,match){

    const before = {
        manualBPM: track.manualBPM,
        startTS: track.startTS,
        endTS: track.endTS,
        strideOffsetBeats: track.strideOffsetBeats,
        userBPM: track.userBPM
    };

    try{

        track.manualBPM = payload.bpm;
        track.startTS = payload.s;
        track.endTS = payload.e;
        track.strideOffsetBeats = (payload.so === 1) ? 1 : 0;
        track.userBPM = null;

        await idbPut(STORE_MUSIC,track);

    }
    catch(error){

        track.manualBPM = before.manualBPM;
        track.startTS = before.startTS;
        track.endTS = before.endTS;
        track.strideOffsetBeats = before.strideOffsetBeats;
        track.userBPM = before.userBPM;

        console.error("QR で受け取ったノリ注入のデータを保存できませんでした :",track.file_name,error && error.name,error && error.message);

        return false;

    }

    // ② 🛌 → 🕺(値を書けた後に印を付ける。逆にすると「🕺 なのにデータが無い曲」ができる。js/tap.js と同じ順番)
    if(typeof markNoriInjected === "function"){ await markNoriInjected(track.track_id); }

    console.log(
        "QR で受け取ったノリ注入のデータを保存しました : " + track.file_name +
        " / BPM " + Number(payload.bpm).toFixed(4) +
        " / 1拍目 " + Number(payload.s).toFixed(3) + "s" +
        " / 接続点 " + Number(payload.e).toFixed(3) + "s" +
        " / 表打ち(2拍に1回) " + track.strideOffsetBeats +
        " / 送った曲 " + (payload.t || "?") +
        " / 長さの差 " + (match && match.known ? match.diff.toFixed(2) + "秒" + (match.same ? "" : "(⚠️ 違う)") : "比べられない") +
        " / 前のデータ " + (typeof before.manualBPM === "number" ? "BPM " + before.manualBPM.toFixed(4) + "(上書きしました)" : "なし") +
        " / 再生ピッチ " + (before.userBPM ? before.userBPM + " → 元ピッチに戻しました" : "無し(元ピッチのまま)")
    );

    // ③ 曲一覧のその行(🛌 → 🕺)と、今の曲の速さ
    if(typeof refreshRow === "function"){ refreshRow(track.track_id); }

    if(typeof currentTrackId !== "undefined" && track.track_id === currentTrackId && typeof applyTrackTempo === "function"){

        applyTrackTempo(track);

    }

    return true;

}


// ==========================================================
// 6-2. カメラで相手の QR を読む(v300 = 段2)
// ==========================================================
/**
 * カメラを開いて、相手の QR を探し始めます(🛌 の曲を開いた時・📷 が押された時)。
 *
 * 【流れ】
 *     ① 枠をカメラの見た目にして「カメラを準備しています…」
 *     ② QR を見つける道具(BarcodeDetector)を用意する。無い端末なら「この端末では QR を読めません」
 *     ③ カメラを借りる(外カメラ・音は借りない)。断られたら理由を出す
 *     ④ 映像を枠に流し、0.25秒ごとに QR を探す(scanNoriShareFrame)
 *
 * ⚠️ ②③ は待つ(await)ので、その間に閉じられることがあります。戻ってくるたびに番号
 *    (noriShareCameraRequestNo)を確かめ、変わっていたら何もせずに終わります。借りた後に気づいた時は、
 *    すぐ返します(誰も見ていないのにカメラが動き続けないように)。
 */
async function openNoriShareCamera(){

    stopNoriShareCamera();

    noriShareCameraRequestNo++;

    const requestNo = noriShareCameraRequestNo;

    noriShareLastSkipped = "";

    setNoriShareMode("camera");

    setNoriShareHint(["カメラを","準備しています…"]);

    // ---- ② QR を見つける道具 ----
    const why = await prepareNoriShareDetector();

    if(requestNo !== noriShareCameraRequestNo){ return; }

    if(why){

        console.log("QR を読めません : " + why);

        setNoriShareMessage(["この端末では、","QR を読めません。"]);

        return;

    }

    /*
    navigator.mediaDevices は、安全な接続(https)でないと存在しません(特大表示のカメラと同じ確かめ)。
    */
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){

        console.log("QR を読めません : この環境ではカメラを使えません(navigator.mediaDevices が無い)");

        setNoriShareMessage(["この端末では、","カメラを使えません。"]);

        return;

    }

    // ---- ③ カメラを借りる ----
    let stream = null;

    try{

        /*
        ⚠️⚠️ audio:false を必ず書きます(特大表示のカメラと同じ)。マイクまで借りると、曲が止まる恐れがあります。
        facingMode:"environment" は外カメラ(画面と反対側)。ideal なので、無い端末では内カメラに譲ります。
        */
        stream = await navigator.mediaDevices.getUserMedia({
            video : {
                facingMode : { ideal:"environment" },
                width      : { ideal:NORI_SHARE_CAMERA_WIDTH },
                height     : { ideal:NORI_SHARE_CAMERA_HEIGHT }
            },
            audio : false
        });

    }
    catch(error){

        if(requestNo !== noriShareCameraRequestNo){ return; }

        console.log("QR を読むカメラを開けませんでした :",error && error.name);

        // 竹弘が「許可しない」を選んだ時(か、前に断ったまま覚えられている時)は、それと分かる言葉にします
        const denied = (error && error.name === "NotAllowedError");

        setNoriShareMessage(denied ? ["カメラの使用が","許可されていません。"] : ["カメラを","使えませんでした。"]);

        return;

    }

    if(requestNo !== noriShareCameraRequestNo){

        stopNoriShareTracks(stream);

        return;

    }

    noriShareCameraStream = stream;

    // ---- ④ 映像を流して、QR を探す ----
    /*
    ⚠️ playsInline(HTML の playsinline)と muted は、c014.html の <video> に書いてあります。
       playsInline が無いと、映像が画面いっぱいに乗っ取られ、枠の中に収まりません。
    */
    noriShareVideoEl.srcObject = stream;

    const playPromise = noriShareVideoEl.play();

    /*
    ⚠️ AbortError は🐛に出しません。映像が流れ始める前にカメラを止めた時(すぐ読めた・すぐ閉じた)に、
       ブラウザが「再生を取りやめました」と返すだけで、困ることは何も起きていないためです。
    */
    if(playPromise && typeof playPromise.catch === "function"){
        playPromise.catch(function(error){
            if(error && error.name === "AbortError"){ return; }
            console.log("QR を読むカメラの映像を流せませんでした :",error && error.name);
        });
    }

    setNoriShareHint(["相手の QR を、","枠の中に","写してください"]);

    const videoTrack = stream.getVideoTracks()[0];
    const settings = (videoTrack && typeof videoTrack.getSettings === "function") ? videoTrack.getSettings() : {};

    console.log(
        "QR を読むカメラを開きました : 映像 " + (settings.width || "?") + "×" + (settings.height || "?") +
        " / 読み取り BarcodeDetector(qr_code)・" + NORI_SHARE_SCAN_INTERVAL_MS + "ms ごと"
    );

    scanNoriShareFrame(requestNo);

}

/**
 * QR を見つける道具(BarcodeDetector)を用意します。一度作ったら使い回します。
 *
 * @return {Promise<string>} 使えれば ""。使えない時は理由(🐛 に出すため文字で返す)
 */
async function prepareNoriShareDetector(){

    if(noriShareDetector){ return ""; }

    if(typeof window.BarcodeDetector !== "function"){
        return "この Chrome には BarcodeDetector がありません";
    }

    try{

        /*
        getSupportedFormats は「この端末で見つけられるバーコードの種類」の一覧を返す命令です。
        "qr_code" が入っていなければ、QR は見つけられません(Chrome の説明が勧める確かめ方)。
        */
        const formats = await window.BarcodeDetector.getSupportedFormats();

        if(!formats || formats.indexOf("qr_code") < 0){
            return "BarcodeDetector が QR に対応していません(対応 : " + (formats || []).join(",") + ")";
        }

        noriShareDetector = new window.BarcodeDetector({ formats:["qr_code"] });

        return "";

    }
    catch(error){

        return "BarcodeDetector を用意できませんでした : " + (error && error.name) + " " + (error && error.message);

    }

}

/**
 * 映像の今のひとコマから QR を探します。見つからなければ、NORI_SHARE_SCAN_INTERVAL_MS 後にもう一度。
 *
 * ⚠️ 番号(requestNo)が変わっていたら(閉じた・止めた・開き直した)、そこで終わります。
 * ⚠️ 映像がまだ届いていない間(readyState が 2 より小さい)は探しません(探しても見つからない)。
 *    readyState 2 は「今のひとコマはある」の印です。
 */
async function scanNoriShareFrame(requestNo){

    if(requestNo !== noriShareCameraRequestNo){ return; }

    if(noriShareDetector && noriShareVideoEl.readyState >= 2){

        let codes = [];

        try{

            // detect は、見つけたバーコードの一覧を返します(rawValue が中の文字)
            codes = await noriShareDetector.detect(noriShareVideoEl);

        }
        catch(error){

            if(requestNo === noriShareCameraRequestNo){
                console.log("QR を探せませんでした(探し続けます) :",error && error.name,error && error.message);
            }

        }

        if(requestNo !== noriShareCameraRequestNo){ return; }

        for(const code of (codes || [])){

            if(code && typeof code.rawValue === "string" && code.rawValue !== ""){

                if(handleNoriShareScanned(code.rawValue)){ return; }

            }

        }

    }

    noriShareScanTimer = setTimeout(function(){ scanNoriShareFrame(requestNo); },NORI_SHARE_SCAN_INTERVAL_MS);

}

/**
 * 見つけた QR の文字を確かめて、どうするかを決めます(冒頭の【QR を読む仕組み】)。
 *
 * @return {boolean} 探すのをやめたら true(読めた・読めないと決まった)。探し続けるなら false
 */
function handleNoriShareScanned(text){

    const parsed = parseNoriSharePayload(text);

    if(parsed.ok){

        stopNoriShareCamera();

        showNoriShareResult(parsed.payload,text);

        return true;

    }

    if(parsed.why === "newer"){

        stopNoriShareCamera();

        console.log("新しい版のノリRun のデータなので読めません : 版 " + parsed.v + "(このアプリは版 " + NORI_SHARE_FORMAT_VERSION + " まで)");

        setNoriShareMessage(["新しいノリRun の","データです。","\n","アプリを新しくしてから、","読んでください。"]);

        return true;

    }

    if(parsed.why === "broken"){

        stopNoriShareCamera();

        console.log("ノリRun の QR ですが、数字がおかしいので読めません : " + Array.from(String(text)).slice(0,80).join(""));

        setNoriShareMessage(["ノリ注入のデータを","読み取れませんでした。"]);

        return true;

    }

    // ---- ノリRun の QR ではない(ほかのアプリの QR)→ 一言出して、探し続ける ----
    if(text !== noriShareLastSkipped){

        noriShareLastSkipped = text;

        console.log("ノリRun の QR ではないので読み飛ばしました : " + Array.from(String(text)).slice(0,40).join(""));

    }

    flashNoriShareHint(["ノリRun の QR では","ありません"]);

    return false;

}

/**
 * 読めたデータを枠の中に出します(段2 は出すだけ。保存しない)。
 *
 * ⚠️ 曲名などは QR から読んだ「外から来た文字」です。必ず textContent で入れます。
 *
 * @param {Object} payload … parseNoriSharePayload の payload
 * @param {string} text    … QR の中の文字(🐛 に出すため)
 */
function showNoriShareResult(payload,text){

    const track = (typeof libraryMap !== "undefined") ? libraryMap[noriShareTrackId] : null;

    const match = compareNoriShareDuration(payload,track);

    const box = noriShareResultEl;

    box.textContent = "";

    const addLine = function(className,chunks){
        const line = document.createElement("div");
        line.className = className;
        fillNoriShareChunks(line,chunks);
        box.appendChild(line);
        return line;
    };

    const addRow = function(label,value){
        const row = document.createElement("div");
        row.className = "nori-share-row";
        const k = document.createElement("span");
        k.className = "nori-share-k";
        k.textContent = label;
        const v = document.createElement("span");
        v.className = "nori-share-v";
        v.textContent = value;
        row.appendChild(k);
        row.appendChild(v);
        box.appendChild(row);
    };

    addLine("nori-share-result-title",["📥 ノリ注入のデータ"]);

    const theirTitle = (payload.t || "(曲名なし)") + (payload.a ? " / " + payload.a : "");
    const myTitle = track
        ? ((typeof buildTitleText === "function") ? buildTitleText(track) : (track.title || track.file_name || ""))
        : "";

    addRow("送った曲",theirTitle + (payload.dur ? "(" + formatNoriShareClock(payload.dur,0) + ")" : ""));
    addRow("この曲",myTitle + (track && track.duration ? "(" + formatNoriShareClock(track.duration,0) + ")" : ""));

    if(!match.known){

        addLine("nori-share-judge nori-share-judge-warn",["⚠️ 曲の長さを","比べられません"]);

    }
    else if(match.same){

        addLine("nori-share-judge nori-share-judge-ok",["✅ 長さが同じです","(差 " + match.diff.toFixed(1) + "秒)"]);

    }
    else{

        addLine("nori-share-judge nori-share-judge-warn",["⚠️ 長さが " + match.diff.toFixed(1) + "秒 違います。","別の版かもしれません"]);

    }

    addRow("BPM",payload.bpm.toFixed(2));
    addRow("1拍目",formatNoriShareClock(payload.s,2));
    addRow("接続点",formatNoriShareClock(payload.e,2));

    /*
    ---- (v306)「🕺 この曲に保存」(冒頭の【受け取って保存する仕組み】)----
    押した時に使う値を控えておきます(押すまでの間に、画面の中身は変わらないため)。
    QR の文字も控えます(確認の「やめる」で、この画面に戻す時に使う)。
    */
    noriShareReceivedPayload = payload;
    noriShareReceivedText = text;

    const takeBtn = document.createElement("button");
    takeBtn.type = "button";
    takeBtn.className = "nori-share-take-btn";
    takeBtn.textContent = "🕺 この曲に保存";

    takeBtn.addEventListener("click",function(event){

        // 押した合図が画面まで上がって、画面が閉じる処理と重ならないようにします(📷 と同じ)
        event.stopPropagation();

        takeNoriSharePayload();

    });

    box.appendChild(takeBtn);

    if(track && track.is_analyzed){

        // 🕺 の曲に受け取る(上書き)時は、そう伝えます(押すと確認も出る)
        addLine("nori-share-note",["今のノリ注入のデータに","上書きします"]);

    }
    else{

        addLine("nori-share-note",["保存した後に 🕺 をタップすると、","耳で確かめられます"]);

    }

    setNoriShareMode("result");

    console.log(
        "ノリ注入のデータを読み取りました : この曲 " + (track ? track.file_name : "?") +
        " / 送った曲 " + (payload.t || "?") +
        " / 長さの差 " + (match.known ? match.diff.toFixed(2) + "秒" + (match.same ? "(同じ曲のよう)" : "(⚠️ 違う)") : "比べられない") +
        " / 中身 : " + Array.from(String(text)).slice(0,400).join("")
    );

}

/**
 * 枠の下の一言を入れます(カメラの間だけ見えます)。
 */
function setNoriShareHint(chunks){

    clearTimeout(noriShareHintTimer);

    fillNoriShareChunks(noriShareHintEl,chunks);

}

/**
 * 枠の下に一言を NORI_SHARE_HINT_FLASH_MS だけ出し、その後「相手の QR を…」に戻します。
 */
function flashNoriShareHint(chunks){

    setNoriShareHint(chunks);

    noriShareHintTimer = setTimeout(function(){
        setNoriShareHint(["相手の QR を、","枠の中に","写してください"]);
    },NORI_SHARE_HINT_FLASH_MS);

}

/**
 * カメラを止めます(閉じる時・読めた時・アプリが裏へ回った時・開き直す時)。
 *
 * 番号を1つ進めるので、許可を待っている途中・QR を探している途中の処理は、戻ってきた時に気づいて終わります。
 */
function stopNoriShareCamera(){

    noriShareCameraRequestNo++;

    clearTimeout(noriShareScanTimer);
    clearTimeout(noriShareHintTimer);

    if(noriShareCameraStream){

        stopNoriShareTracks(noriShareCameraStream);

        noriShareCameraStream = null;

    }

    if(noriShareVideoEl){ noriShareVideoEl.srcObject = null; }

}

/**
 * 映像の流れを止めます(カメラのランプを消す)。
 */
function stopNoriShareTracks(stream){

    if(!stream || typeof stream.getTracks !== "function"){ return; }

    for(const track of stream.getTracks()){ track.stop(); }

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

/*
(v300)枠の中のタップ。QR を出している時("show")は、今までどおり画面を閉じます。
カメラ・読めた結果・一言の時は閉じません(構え直す時や読む時に、枠に指が触れて閉じないように。
特大表示のカメラ v262 と同じ考え方)。閉じたい時は ✕ か、枠の外のグレーの所を押します。
*/
if(noriShareFrameEl){

    noriShareFrameEl.addEventListener("click",function(event){

        if(noriShareMode !== "show"){ event.stopPropagation(); }

    });

}

/*
(v300)📷(相手の QR を読む / もう一度読む)。
⚠️ 頭で stopPropagation() を呼びます。呼ばないと、押した合図が画面まで上がって、画面が閉じます。
*/
if(noriShareReadBtnEl){

    noriShareReadBtnEl.addEventListener("click",function(event){

        event.stopPropagation();

        if(!noriShareTrackId){ return; }

        openNoriShareCamera();

    });

}

/*
(v300)アプリが裏へ回ったら(ほかのアプリに切り替えた・画面を消した)、カメラを止めます。
裏で借りたままにしないためです(電池・ほかのアプリがカメラを使えなくなる)。戻ったら 📷 で読み直せます。
*/
document.addEventListener("visibilitychange",function(){

    if(document.hidden && noriShareCameraStream){

        stopNoriShareCamera();

        console.log("アプリが裏へ回ったので、QR を読むカメラを止めました");

        setNoriShareMessage(["カメラを止めました。","\n","📷 で、もう一度","読めます。"]);

    }

});
