/*
================================================================
 js/pointer-bridge.js ── 指の知らせの橋渡し(v331)
================================================================

【何のためのファイルか】

Chrome が「指が触れた瞬間」の知らせ(pointerdown)を出さなくなった時に、
同じ指の touch の知らせ(touchstart・touchmove・touchend)から pointer の知らせを作り、
指が触れた部品へ渡します。部品の側は何も変えずに、ふだんどおり動きます。
ふつうの時(Chrome が本物の pointerdown を出している時)は、何もしません。

【起きたこと】

    2026-11-23 … ご飯の間(画面が消えていた)の後、🐇 と ↕ だけが反応しなくなった。
                 行のタップ(click)は効いた。アプリを閉じて起動し直すと直った(CLAUDE.md の v292 の項目)
    2026-12-19 … S20 で、同期モードの ① の定規が動かず、② の盤を叩いても測り始めない。
                 ✕ で閉じて入り直しても同じ。🐛 の「これまでの知らせ」が
                 pointerdown 141・touchstart 290・click 195(ふつうは pointerdown と touchstart が同じ数)

    どちらも、その少し前に同期モードをロック画面のスライドで終えていた
    (関係があるかは、まだ分からない。下の【🐛】で手がかりを残す)。

【Chrome の決まり(Chromium の pointer_event_manager.cc で確かめた形)】

    画面のスクロールが始まると、Chrome は触れている指の pointer の知らせを打ち切り(pointercancel)、
    「すべての指が離れるまで」、新しく触れた指にも pointer の知らせを出しません
    (Chrome の中の印 non_hovering_pointers_canceled_)。touch の知らせ(touchstart …)と click は
    別の道なので、そのまま届きます。

    この決まりは、見えない Chrome に DevTools で指を送って再現できた(2026-12-19。
    sandbox/test-pointer-bridge-real-v331.html の B5・B6:1本目の指でスクロールして離さずにいる間に2本目が触れると、
    2本目の touchstart は来るのに pointerdown は来ない。全部の指を離して触り直すと、また来る)。

    → 離れた知らせが一度でも届かなかった指があると、Chrome は「まだ指が1本残っている」と思い続け、
      ページを読み込み直すまで pointerdown を出さない。これが、のりの見立て(S20 の実機ではまだ確かめていない)。
      アプリの側から Chrome のこの印を戻す方法は無いので、届いている touch の知らせで代わりを作る。

【pointer の知らせで動く部品(この状態で止まるもの)】

    js/ruler.js        … 同期モードの ① の定規(createSwipeRuler)
    js/sync.js         … ② ③ の盤(handleSyncPadPress・handleSyncClockPad)
    js/sync-lock.js    … ロック画面のスライド(setupSyncLockSlide)・メニューを閉じるのを延ばす所
    js/jump.js         … 🐇
    js/drag-sort.js    … ↕
    js/tap.js          … ノリ注入のタップ
    js/jacket.js・js/jacket-camera.js … 特大表示・カメラのピンチ
    js/nori-share.js   … ノリ注入のボタンの長押しのメニュー

    ⚠️ 上半分の定規(js/pitch.js)と初期設定の定規(js/setup.js)は touch の知らせで動くので、この状態でも動く。

【しくみ】

    1. window で「いちばん先に」(capture)知らせを受け取る。受け取るだけで、止めたり変えたりはしない(passive)。
    2. Chrome は、同じ指について、pointerdown を touchstart より先に、同じ処理の中で続けて出す。
       → touchstart が来た時、その直前に本物の pointerdown が来ていなければ、「Chrome が出さなかった指」。
    3. その指に限り pointerdown を作り、指が触れた部品(Touch.target)へ渡す。
       その後の touchmove → pointermove、touchend → pointerup、touchcancel → pointercancel も、同じ指だけ作る。
    4. 本物が来ている指には何もしない(二重にならない)。

【作らない時】

    ほかの指が今まさに動いている時(POINTER_BRIDGE_FRESH_MS 以内に知らせが来た指がある時)。
    これは Chrome の決まりどおりの「スクロールしている最中に増えた指」なので、作ると、スクロールしながら
    別の指で ↕ を掴む、のような Chrome がわざと止めている操作を通してしまう。
    離れた知らせが来ないまま長く動いていない指(Chrome の中に残ったままの指)は、「動いている指」に数えない。

    ⚠️ そのため、1本目の指でスクロールした後、その指を 1.5秒より長く止めたまま2本目で触ると、Chrome の中に
       残った指と見分けがつかないので作る(試験B の B6)。2本目で触った部品が動くだけ(Chrome の決まりが
       無ければ、もともとそう動く)なので、害は無いと判断した。この時の🐛の ⚠️ の行は、残っている指が
       「◯秒 知らせなし」の数秒になる(Chrome の中に取り残された指なら、何分・何時間になる)。

【作った知らせの中身】

    ・時刻(timeStamp)は、元の touch の知らせの時刻にする。② ③ とノリ注入は「指が触れた瞬間の時刻」を
      event.timeStamp で使うため。作った瞬間の時刻だと、指が触れてから処理が回ってくるまでの遅れ
      (数ms〜数十ms)だけ遅く数えてしまう
    ・pointerId(指の番号)は POINTER_BRIDGE_ID_BASE から。本物の番号(1 から順に増える小さな数)と重ならない
    ・setPointerCapture(「この指の知らせを、離すまで私に届けて」と Chrome に頼む命令)は、本物の指が無いので
      Chrome に頼むとエラーになる。作った指の番号の時だけ、この係が「どの部品が捕まえたか」を覚え、
      後の知らせをその部品へ渡す(下の 5.)。🐇 と ↕ はこの命令を try で包んでいないので、
      エラーになると、その後ろの処理が動かない
    ・指を動かして画面がスクロールし始めたら、本物と同じく pointercancel を作り、その指の橋渡しをやめる。
      スクロールが始まったかは、touchmove が「取り消せない形」(cancelable が false)で来たかで見る
      (Chrome はスクロールの最中の touchmove を取り消せない形で出す)。
      touch-action:none の部品の上ではスクロールしないので、やめない

【🐛】

    橋渡しを始めた時に ⚠️ を1行(触った部品・Chrome がまだ触れているとする指・最後に届いた本物の
    pointerdown と pointercancel)。Chrome がまた pointerdown を出すようになったら1行。
    どこで止まったかの手がかりにする(竹弘がログをくれれば、原因を絞れる)。
    c014.html の🐛の「指の届き方」にも、作った数を出す(describePointerBridge)。

⚠️ この係は本番の処理(開発用ではない)。走っている途中でこの状態になると、ロック画面のスライドで
   止める・終えることができなくなるため。
⚠️ 新しく pointer の知らせで動く部品を作ったら、上の一覧に足す。作った知らせで動くかは
   sandbox/test-pointer-bridge-v331.html(試験A。touch の知らせだけを送って、止まった状態をまねる)の形で確かめる
   (本物の指の番号が無い・時刻は touch の時刻・setPointerCapture はこの係が受け持つ)。
   ふつうの状態で二重に作らないかは、sandbox/test-pointer-bridge-real-v331.html(試験B。同じ所の .ps1 で、
   見えない Chrome に DevTools で本物の指の操作を送る)で確かめる。
   試験B で確かめた Chrome の順番:同じ指の pointerdown は touchstart より先に、同じ時刻(timeStamp の差 0ms)・同じ位置で届く。
⚠️ 読み込む順番は問わない(window で受け取るだけで、ほかのファイルの関数を使わない)。c014.html では opening.js の次。
================================================================
*/


// ==========================================================
// 1. 決まった数
// ==========================================================

// 作った指の番号の始まり(本物の pointerId は 1 から順に増える小さな数なので、重ならない大きな数にする。上限は約21億)
const POINTER_BRIDGE_ID_BASE = 1900000000;

// ほかの指が「今まさに動いている」とみなす長さ(ミリ秒)。この間に知らせが来た指があれば、作らない
const POINTER_BRIDGE_FRESH_MS = 1500;

/*
本物の pointerdown を、次の touchstart と組にするまで覚えておく長さ(ミリ秒)。
Chrome は同じ処理の中で続けて出すので、ふつうは 0ms。これより古いものは、組にせずに捨てる(念のための上限)。
*/
const POINTER_BRIDGE_REAL_DOWN_KEEP_MS = 1000;

// 覚えておく指の数の上限(離れた知らせが来ない指が、溜まり続けないように)
const POINTER_BRIDGE_TOUCH_MAX = 20;


// ==========================================================
// 2. 状態
// ==========================================================

/*
Map は「名前(キー)→ 中身」の組をしまう箱です。ここでは touch の指の番号(Touch.identifier)をキーにしています。
WeakSet は「この物を見たことがあるか」だけを覚える箱で、中の物が要らなくなれば自動で消えます
(作った知らせを全部覚えても、メモリが溜まらない)。
*/
const pointerBridge = {

    // 直前の touchstart の後に届いた本物の pointerdown({ x, y, atMs })。touchstart のたびに使い切る
    realDowns: [],

    // 触れている指(touch の番号 → { startedText, lastAtMs, target })。ほかの指が動いているかを見るため
    touches: new Map(),

    // 橋渡しをしている指(touch の番号 → 下の startPointerBridge の entry)
    bridged: new Map(),

    // この係が作った知らせ(本物と見分けるため)
    madeEvents: new WeakSet(),

    // 次に作る指の番号の連番
    nextNumber: 0,

    // 今、橋渡しが続いているか({ sinceMs, sinceText, count })。null なら続いていない
    episode: null,

    // これまでに橋渡しをした指の数(🐛 用)
    totalBridged: 0,

    // 最後に届いた本物の pointerdown({ atText, target, pointerId, ended })と pointercancel({ atText, target })
    lastRealDown: null,
    lastRealCancel: null

};


// ==========================================================
// 3. 小さな道具
// ==========================================================

// 時刻を「21:39:52.3」の形に(🐛 のほかの行と同じく、0.1秒まで)
function formatPointerBridgeClock(date){

    const two = function(n){ return String(n).padStart(2,"0"); };

    return two(date.getHours()) + ":" + two(date.getMinutes()) + ":" + two(date.getSeconds()) + "." +
           Math.floor(date.getMilliseconds() / 100);

}

/*
部品を「canvas.swipe-ruler-canvas」のような短い名前にします(🐛 用)。
className は、SVG の部品では文字ではないことがあるので、文字の時だけ使います。
*/
function describePointerBridgeTarget(el){

    if(!el || !el.tagName){ return "なし"; }

    let name = el.tagName.toLowerCase();

    if(el.id){ name += "#" + el.id; }

    if(typeof el.className === "string" && el.className.trim() !== ""){
        name += "." + el.className.trim().split(/\s+/).slice(0,3).join(".");
    }

    return name;

}

/**
 * この係が作った知らせかを返します(c014.html の🐛も使う)。
 *
 * @param  {Event} event
 * @return {boolean}
 */
function isPointerBridgeEvent(event){

    return !!event && pointerBridge.madeEvents.has(event);

}

// 作った指の番号から、橋渡しをしている指を探します(無ければ null)
function findPointerBridgeEntry(pointerId){

    for(const entry of pointerBridge.bridged.values()){
        if(entry.pointerId === pointerId){ return entry; }
    }

    return null;

}

/*
その部品の上で指を動かした時に、画面がスクロールしうるかを返します。

touch-action は「この上での指の動きを、ブラウザのスクロールや拡大に使わせるか」の CSS の指定です。
親と子の「両方が許したものだけ」が効くので、自分か先祖のどれかが none なら、スクロールしません
(getComputedStyle は、最終的に効いている見た目を返す命令)。
*/
function canPointerBridgePan(el){

    for(let node = el; node && node.nodeType === 1; node = node.parentElement){

        if(getComputedStyle(node).touchAction === "none"){ return false; }

    }

    return true;

}

/*
指の位置などを控えておきます(touchend の後や、Chrome が指を忘れた時に、最後の位置で pointercancel を作るため)。
Touch の中身は、その知らせが終わった後に読んでも同じ値ですが、念のため数字だけを写しておきます。
*/
function copyPointerBridgeTouch(touch){

    return {
        identifier : touch.identifier,
        clientX    : touch.clientX,
        clientY    : touch.clientY,
        screenX    : touch.screenX,
        screenY    : touch.screenY,
        radiusX    : touch.radiusX,
        radiusY    : touch.radiusY,
        force      : touch.force
    };

}


// ==========================================================
// 4. 知らせを作って渡す
// ==========================================================

/**
 * pointer の知らせを1つ作り、指が触れた部品(捕まえた部品があればそちら)へ渡します。
 *
 * new PointerEvent(種類, 中身) は、ブラウザが出すのと同じ形の知らせを、プログラムで作る命令です。
 * dispatchEvent で部品に渡すと、本物と同じように、部品の受け口が呼ばれ、親へ伝わり(bubbles)、
 * window まで届きます。
 *
 * 作った知らせは、本物と1つだけ違います:isTrusted(ブラウザが出したか)が false。
 * ノリRun の部品は isTrusted を見ていないので、そのまま動きます。
 *
 * @param {string} type        - "pointerdown" / "pointermove" / "pointerup" / "pointercancel"
 * @param {Object} entry       - 橋渡しをしている指(startPointerBridge の entry)
 * @param {Object} touch       - 指の位置(Touch か、copyPointerBridgeTouch の写し)
 * @param {number} timeStamp   - 元の touch の知らせの時刻(event.timeStamp)
 */
function dispatchPointerBridgeEvent(type,entry,touch,timeStamp){

    // 指が画面に付いているか(押している間の pointerdown・pointermove だけ)
    const pressing = (type === "pointerdown" || type === "pointermove");

    const made = new PointerEvent(type,{
        bubbles    : true,
        cancelable : type !== "pointercancel",   // pointercancel は取り消せない知らせ(決まり)
        composed   : true,
        view       : window,
        clientX    : touch.clientX,
        clientY    : touch.clientY,
        screenX    : touch.screenX,
        screenY    : touch.screenY,
        pointerId  : entry.pointerId,
        pointerType: "touch",
        isPrimary  : entry.isPrimary,
        width      : Math.max(1,(touch.radiusX || 0) * 2),
        height     : Math.max(1,(touch.radiusY || 0) * 2),
        pressure   : pressing ? (touch.force > 0 ? touch.force : 0.5) : 0,
        button     : (type === "pointerdown" || type === "pointerup") ? 0 : -1,
        buttons    : pressing ? 1 : 0
    });

    /*
    時刻を、元の touch の知らせの時刻にします(このファイルの頭の【作った知らせの中身】)。
    timeStamp は、ふつうは書き換えられない値(読むだけの決まり)ですが、Object.defineProperty で
    「この1つの知らせだけの値」を上に重ねると、読んだ時にこちらが返ります。
    うまくいかなくても、作った瞬間の時刻になるだけなので、エラーは捨てます。
    */
    try{
        Object.defineProperty(made,"timeStamp",{ value: timeStamp });
    }
    catch(error){
        // 時刻だけ作った瞬間のものになる
    }

    pointerBridge.madeEvents.add(made);

    // 捕まえた部品があれば、そちらへ(本物の setPointerCapture と同じ。下の 5.)
    const to = (entry.captureEl && entry.captureEl.isConnected) ? entry.captureEl : entry.target;

    /*
    ⚠️ 部品の受け口の中でエラーが起きても、dispatchEvent はエラーを投げ返しません
       (ブラウザが「誰も受け止めなかったエラー」として🐛へ出す)。だから try は要りません。
    */
    to.dispatchEvent(made);

}

/**
 * Chrome が pointerdown を出さなかった指の、橋渡しを始めます。
 *
 * @param {Touch}  touch      - その指
 * @param {number} timeStamp  - touchstart の時刻
 */
function startPointerBridge(touch,timeStamp){

    const target = touch.target;

    // 指が触れた部品が、もう画面から外されていたら何もしない(本物でも、外された部品には届かない)
    if(!target || !target.isConnected){ return; }

    pointerBridge.nextNumber = (pointerBridge.nextNumber + 1) % 100000000;

    const entry = {
        pointerId : POINTER_BRIDGE_ID_BASE + pointerBridge.nextNumber,
        target    : target,
        captureEl : null,                              // setPointerCapture で捕まえた部品(下の 5.)
        isPrimary : pointerBridge.bridged.size === 0,  // いちばん先に触れた指か(ピンチの2本目は false)
        canPan    : canPointerBridgePan(target),       // この上で画面がスクロールしうるか
        cancelled : false,                             // スクロールが始まって、橋渡しをやめたか
        lastTouch : copyPointerBridgeTouch(touch)
    };

    pointerBridge.bridged.set(touch.identifier,entry);

    pointerBridge.totalBridged++;

    if(pointerBridge.episode){ pointerBridge.episode.count++; }

    dispatchPointerBridgeEvent("pointerdown",entry,touch,timeStamp);

}

/**
 * 橋渡しをしている指を、pointercancel を作って終えます(Chrome がその指を忘れた時・画面が隠れた時)。
 *
 * @param {number} identifier - touch の指の番号
 * @param {number} timeStamp
 */
function cancelPointerBridge(identifier,timeStamp){

    const entry = pointerBridge.bridged.get(identifier);

    if(!entry){ return; }

    if(!entry.cancelled){

        entry.cancelled = true;

        dispatchPointerBridgeEvent("pointercancel",entry,entry.lastTouch,timeStamp);

    }

    pointerBridge.bridged.delete(identifier);

}


// ==========================================================
// 5. setPointerCapture を、作った指の時だけ受け持つ
// ==========================================================

/*
setPointerCapture・releasePointerCapture・hasPointerCapture は、すべての部品(Element)が持っている命令です。
その元(Element.prototype)を、ここで包み直します。

    作った指の番号 … この係が「どの部品が捕まえたか」を覚えるだけ(Chrome には頼まない)
    それ以外       … 今までどおり Chrome の命令をそのまま呼ぶ(本物の指は何も変わらない)

本物の指が無い番号で Chrome に頼むと「その番号の指はありません」(NotFoundError)のエラーになり、
try で包んでいない 🐇(js/jump.js)と ↕(js/drag-sort.js)は、その後ろの処理が動かなくなるためです。
部品の側を書き換えずに済むよう、ここで1か所で受け持ちます。

call(this, …) は「元の命令を、この部品の命令として呼ぶ」書き方です。
*/
(function wrapPointerCaptureForBridge(){

    const proto = (typeof Element !== "undefined") ? Element.prototype : null;

    if(!proto || typeof proto.setPointerCapture !== "function"){ return; }

    const originalSet = proto.setPointerCapture;
    const originalRelease = proto.releasePointerCapture;
    const originalHas = proto.hasPointerCapture;

    proto.setPointerCapture = function(pointerId){

        const entry = findPointerBridgeEntry(pointerId);

        if(entry){
            entry.captureEl = this;
            return;
        }

        return originalSet.call(this,pointerId);

    };

    if(typeof originalRelease === "function"){

        proto.releasePointerCapture = function(pointerId){

            const entry = findPointerBridgeEntry(pointerId);

            if(entry){
                if(entry.captureEl === this){ entry.captureEl = null; }
                return;
            }

            return originalRelease.call(this,pointerId);

        };

    }

    if(typeof originalHas === "function"){

        proto.hasPointerCapture = function(pointerId){

            const entry = findPointerBridgeEntry(pointerId);

            if(entry){ return entry.captureEl === this; }

            return originalHas.call(this,pointerId);

        };

    }

})();


// ==========================================================
// 6. 🐛 への記録
// ==========================================================

/*
橋渡しを始めた時の1行。原因の手がかりになるよう、次を書きます。

    触った所                         … 今触った部品
    Chrome がまだ触れているとする指 … この touchstart の touches(Chrome が「画面に付いている」とする指)のうち、
                                       今触れた指以外。見立てどおりなら、離れた知らせが届かなかった指がここに出る
    最後に届いた pointerdown        … 本物が最後に来た時刻と部品と、その指がどう終わったか
    最後の pointercancel            … スクロールなどで、Chrome が最後に pointer の知らせを打ち切った時刻と部品
*/
function logPointerBridgeStart(touch,others){

    const otherText = others.length === 0 ? "なし" : others.map(function(other){

        const info = pointerBridge.touches.get(other.identifier);

        if(!info){ return "番号 " + other.identifier + "(このページは、触れた知らせを受け取っていない)"; }

        return "番号 " + other.identifier + "(" + info.startedText + " に触れて、" +
               Math.round((performance.now() - info.lastAtMs) / 1000) + "秒 知らせなし・触った所 " +
               describePointerBridgeTarget(info.target) + ")";

    }).join("・");

    const realDown = pointerBridge.lastRealDown;
    const realCancel = pointerBridge.lastRealCancel;

    console.log(
        "⚠️ 指の知らせ : Chrome が「指が触れた瞬間」(pointerdown)を出していません。" +
        "touch の知らせから作って部品へ渡します(v331 橋渡し) / 触った所 " + describePointerBridgeTarget(touch.target) +
        " / Chrome がまだ触れているとする指 " + otherText +
        " / 最後に届いた pointerdown " +
        (realDown ? realDown.atText + "(" + realDown.target + (realDown.ended ? "・その後 " + realDown.ended : "・その後の知らせなし") + ")" : "なし") +
        " / 最後の pointercancel " +
        (realCancel ? realCancel.atText + "(" + realCancel.target + ")" : "なし")
    );

}

/**
 * 🐛 の「指の届き方」に添える文字を返します(c014.html の measureTouchReach から呼ぶ)。
 *
 * @return {string}
 */
function describePointerBridge(){

    const episode = pointerBridge.episode;

    if(episode){
        return "⚠️ 橋渡し中(" + episode.sinceText + " から " + episode.count + "本)・これまで " + pointerBridge.totalBridged + "本";
    }

    return "橋渡し " + (pointerBridge.totalBridged === 0 ? "なし" : pointerBridge.totalBridged + "本(今は本物が届いている)");

}


// ==========================================================
// 7. 知らせの受け口
// ==========================================================

/*
本物の pointerdown を覚えます(次の touchstart と組にするため)。
マウスは touch の知らせを出さないので数えません(ペンは数える。Android のペンは touch の知らせも出すため)。
橋渡しをしている最中に本物が来たら、Chrome が戻ったということなので、🐛 に1行書いて区切ります。
*/
function notePointerBridgeRealDown(event){

    if(isPointerBridgeEvent(event) || event.pointerType === "mouse"){ return; }

    pointerBridge.realDowns.push({ x: event.clientX, y: event.clientY, atMs: performance.now() });

    pointerBridge.lastRealDown = {
        atText    : formatPointerBridgeClock(new Date()),
        target    : describePointerBridgeTarget(event.target),
        pointerId : event.pointerId,
        ended     : ""
    };

    const episode = pointerBridge.episode;

    if(episode){

        console.log(
            "指の知らせ : Chrome がまた pointerdown を出すようになりました(" + episode.sinceText + " から " +
            Math.round((performance.now() - episode.sinceMs) / 1000) + "秒・橋渡し " + episode.count + "本)"
        );

        pointerBridge.episode = null;

    }

}

// 本物の pointerup・pointercancel(最後の pointerdown の指がどう終わったかと、最後の打ち切りを覚える)
function notePointerBridgeRealEnd(event){

    if(isPointerBridgeEvent(event) || event.pointerType === "mouse"){ return; }

    const realDown = pointerBridge.lastRealDown;

    if(realDown && realDown.pointerId === event.pointerId && !realDown.ended){ realDown.ended = event.type; }

    if(event.type === "pointercancel"){

        pointerBridge.lastRealCancel = {
            atText : formatPointerBridgeClock(new Date()),
            target : describePointerBridgeTarget(event.target)
        };

    }

}

/**
 * touchstart:Chrome が pointerdown を出さなかった指を見つけて、橋渡しを始めます。
 *
 * @param {TouchEvent} event
 */
function handlePointerBridgeTouchStart(event){

    const nowMs = performance.now();

    // 古すぎる本物の pointerdown は組にしない(ふつうは同じ処理の中なので 0ms)
    const realDowns = pointerBridge.realDowns.filter(function(down){
        return nowMs - down.atMs <= POINTER_BRIDGE_REAL_DOWN_KEEP_MS;
    });

    pointerBridge.realDowns = [];

    /*
    changedTouches … この知らせで新しく触れた指
    touches        … Chrome が「今、画面に付いている」とする指の全部
    Array.from は、こうした「並び」を、ふつうの配列に直す命令です。
    new Set(…) は「同じものを1つずつしまう箱」で、has(番号) で「その番号が入っているか」をすぐ答えます。
    */
    const changed = Array.from(event.changedTouches);
    const changedIds = new Set(changed.map(function(touch){ return touch.identifier; }));
    const activeTouches = Array.from(event.touches);
    const activeIds = new Set(activeTouches.map(function(touch){ return touch.identifier; }));

    /*
    Chrome がもう「画面に付いていない」とする指は、覚えている箱から外します。
    橋渡しをしていた指なら、離れた知らせが来なかったことになるので、pointercancel を作って終えます。
    */
    for(const id of Array.from(pointerBridge.touches.keys())){
        if(!activeIds.has(id)){ pointerBridge.touches.delete(id); }
    }

    for(const id of Array.from(pointerBridge.bridged.keys())){
        if(!activeIds.has(id)){ cancelPointerBridge(id,event.timeStamp); }
    }

    // 新しく触れた指を覚えます
    const startedText = formatPointerBridgeClock(new Date());

    changed.forEach(function(touch){
        pointerBridge.touches.set(touch.identifier,{ startedText: startedText, lastAtMs: nowMs, target: touch.target });
    });

    // 溜まりすぎたら、いちばん長く知らせの無い指から外します(念のため)
    while(pointerBridge.touches.size > POINTER_BRIDGE_TOUCH_MAX){

        let oldestId = null;
        let oldestMs = Infinity;

        pointerBridge.touches.forEach(function(info,id){
            if(info.lastAtMs < oldestMs){ oldestMs = info.lastAtMs; oldestId = id; }
        });

        pointerBridge.touches.delete(oldestId);

    }

    /*
    本物の pointerdown と組にします。指1本なら「来ていたか」だけ。同時に何本も触れた時は、
    いちばん近い位置の pointerdown と組にします(同じ指なら、位置はぴったり同じ)。
    */
    const missing = [];

    changed.forEach(function(touch){

        if(realDowns.length === 0){
            missing.push(touch);
            return;
        }

        let bestIndex = 0;
        let bestDistance = Infinity;

        realDowns.forEach(function(down,index){
            const distance = Math.hypot(down.x - touch.clientX,down.y - touch.clientY);
            if(distance < bestDistance){ bestDistance = distance; bestIndex = index; }
        });

        realDowns.splice(bestIndex,1);

    });

    // 全部の指に本物が来ていた = ふつうの時。何もしない
    if(missing.length === 0){ return; }

    /*
    今触れた指以外で、今まさに動いている指があれば作りません(このファイルの頭の【作らない時】)。
    Chrome の決まりどおりの「スクロールしている最中に増えた指」です。
    */
    const others = activeTouches.filter(function(touch){ return !changedIds.has(touch.identifier); });

    const someoneMoving = others.some(function(other){
        const info = pointerBridge.touches.get(other.identifier);
        return !!info && (nowMs - info.lastAtMs) < POINTER_BRIDGE_FRESH_MS;
    });

    if(someoneMoving){ return; }

    // 橋渡しの始まり(続いている間は書かない)
    if(!pointerBridge.episode){

        pointerBridge.episode = {
            sinceMs   : nowMs,
            sinceText : startedText,
            count     : 0
        };

        logPointerBridgeStart(missing[0],others);

    }

    missing.forEach(function(touch){ startPointerBridge(touch,event.timeStamp); });

}

/**
 * touchmove:橋渡しをしている指なら pointermove を作ります。スクロールが始まったら pointercancel。
 *
 * @param {TouchEvent} event
 */
function handlePointerBridgeTouchMove(event){

    const nowMs = performance.now();

    Array.from(event.changedTouches).forEach(function(touch){

        const info = pointerBridge.touches.get(touch.identifier);

        if(info){ info.lastAtMs = nowMs; }

        const entry = pointerBridge.bridged.get(touch.identifier);

        if(!entry || entry.cancelled){ return; }

        entry.lastTouch = copyPointerBridgeTouch(touch);

        /*
        取り消せない形の touchmove = 画面がスクロールしている最中(このファイルの頭の【作った知らせの中身】)。
        本物の Chrome もここで pointercancel を出し、その指の pointer の知らせを打ち切ります。
        */
        if(entry.canPan && !event.cancelable){

            entry.cancelled = true;

            dispatchPointerBridgeEvent("pointercancel",entry,touch,event.timeStamp);

            return;

        }

        dispatchPointerBridgeEvent("pointermove",entry,touch,event.timeStamp);

    });

}

/**
 * touchend・touchcancel:橋渡しをしている指なら pointerup・pointercancel を作って終えます。
 *
 * ⚠️ 知らせを渡してから、覚えている指を外します。🐇・↕ は pointerup の中で releasePointerCapture を
 *    呼ぶので、先に外すと、作った指の番号が分からず Chrome に頼んでエラーになるためです。
 *
 * @param {TouchEvent} event
 */
function handlePointerBridgeTouchEnd(event){

    Array.from(event.changedTouches).forEach(function(touch){

        pointerBridge.touches.delete(touch.identifier);

        const entry = pointerBridge.bridged.get(touch.identifier);

        if(!entry){ return; }

        if(!entry.cancelled){

            entry.cancelled = true;

            dispatchPointerBridgeEvent(
                event.type === "touchend" ? "pointerup" : "pointercancel",
                entry,touch,event.timeStamp
            );

        }

        pointerBridge.bridged.delete(touch.identifier);

    });

}

/*
画面が隠れた時は、橋渡しをしている指を全部 pointercancel で終えます。
本物の Chrome も、画面が隠れる時は触れている指を打ち切ります(touchcancel が後から来ても、もう覚えていないので二重にならない)。
*/
function handlePointerBridgeVisibility(){

    if(document.visibilityState !== "hidden"){ return; }

    const nowMs = performance.now();

    for(const id of Array.from(pointerBridge.bridged.keys())){ cancelPointerBridge(id,nowMs); }

}

/*
受け口を付けます。capture:true は「部品より先に、window で受け取る」、passive:true は
「止めたり取り消したりしない」という約束です(画面のスクロールを待たせない)。
*/
(function bindPointerBridge(){

    if(typeof window === "undefined" || typeof window.PointerEvent !== "function"){ return; }

    const options = { capture: true, passive: true };

    window.addEventListener("pointerdown",notePointerBridgeRealDown,options);
    window.addEventListener("pointerup",notePointerBridgeRealEnd,options);
    window.addEventListener("pointercancel",notePointerBridgeRealEnd,options);

    window.addEventListener("touchstart",handlePointerBridgeTouchStart,options);
    window.addEventListener("touchmove",handlePointerBridgeTouchMove,options);
    window.addEventListener("touchend",handlePointerBridgeTouchEnd,options);
    window.addEventListener("touchcancel",handlePointerBridgeTouchEnd,options);

    document.addEventListener("visibilitychange",handlePointerBridgeVisibility);

})();
