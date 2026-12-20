/*
======================================================================
 【開発用・調査専用】debug-log.js ── 🐛 のログの記録係

----------------------------------------------------------------------

【このファイルの役割】

 ブラウザ・スマホの側で起きたこと(画面が消えた・凍結された・音の出口が止まった)と、
 同期モードの実測(みんなの拍とのずれ)を、🐛 のログに書きます。再生には何も影響しません。

 自前の画面は持ちません。console.log に書けば、c014.html の末尾の「開発用デバッグログパネル」
 (左上の 🐛)が横取りして表示します。**どの行を出すかは、あちらの表(LOG_ALWAYS・LOG_MODES)で決まります。**
 ここで新しい行を書いても、表に合わなければ 🐛 には出ません。

 始まりは2026-08-22 の「画面ロック中に音楽が止まる」件の調査(v130〜v133。今は直っている)。
 その後、音の出口の調べ(v313〜v318)が加わり、v328 で作り直しました。

----------------------------------------------------------------------

【v328 で作り直した形(竹弘の要望 2026-12-17「試験に必要な物だけ」「監視中の物も欲張らず」)】

 v327 までは、10秒ごとに長い1行(心拍。約310字)を書いていて、ログ全体の 52〜66% を占めていました。
 ほとんどが「いつもと同じ」の行で、解析に使うのはそのうちの数行だけでした。

     10秒ごとに様子を見る(watchDebugPulse)のは同じ。ただし **おかしい時だけ1行**:
         ⚠️ アプリが約◯秒 動いていませんでした   … 画面が見えているのに、見張りが遅れた
         ⚠️ 画面が描き直されていません           … JS は動いているのに画面が止まっている(XPERIA がたまに固まる件)
         ⚠️ 曲が進んでいません                   … 鳴っているはずなのに、曲の位置が進まない
         音の出口の遅れが変わりました            … Bluetooth の道が開き直された時など(S26 の 456 → 200ms)
     5分に1回と、🐛 を開いた時に「様子」を1行(logDebugNow。曲の位置・音の出口・メモリ)
     同期モードで走っている間は、止めるたびに「★実測」を1行(下の「区間の実測」)
     (v329)★実測 の行の後ろに、Chrome の遅れ・出口まで・出口が動き出してからのつまずき を足した
            (XPERIA の「隠れた約0.1秒」の調べ。「区間の実測」の後の v329 の節)

 あわせて、ログを localStorage(端末に残る小さな帳面)へ写すのをやめました。1行ごとに、直近300行を全部
 読み出して書き直していた(約9万字)のに、それを見る画面が無かったためです。

----------------------------------------------------------------------

【何を記録しているか】

   ・visibilitychange … 画面が見えなくなった/見えるようになった瞬間
   ・pagehide / pageshow … ページが裏に回った/戻ってきた瞬間
   ・freeze / resume … Chromeが明示的にページを凍結/復帰させた瞬間
     (Chrome 68+ の専用イベント。これが記録されていれば「ブラウザが
      意図的に止めた」ことの動かぬ証拠になる)
   ・audio要素の play/pause/ended/stalled/waiting/suspend/abort/error
     (v199から、デッキA・Bの**両方**を記録。下のコメント参照)
   ・js/player.js・js/queue.js・js/media-session.js・js/keep-awake.js からの logDebugEvent()
   (どれも書いてはいるが、v328 からは 🐛 の表に合う行だけが見える。ほかの行は Chrome の開発者ツールに出る)

----------------------------------------------------------------------

【★本番リリース前に必ず削除すること★】

 これは調査専用の一時的な機能です。次のすべてを削除してください
 (CLAUDE.mdの「本番リリース前に削除するもの」に登録済み)。

   ・このファイル(js/debug-log.js)
   ・c014.html内の対応するscriptタグ
   ・sw.jsのASSETSへの登録
   ・js/player.js・js/queue.jsに足した logDebugEvent(...) の行

 ※ console.log/console.errorを横取りする「開発用デバッグログパネル」自体は、
   このファイルより前からある別物です(あちらも本番前に消す)。
======================================================================
*/


// ==========================================================
// ログを書き残す
// ==========================================================

/**
 * 出来事を記録します。
 *
 * 「開発用デバッグログパネル」(c014.html の 🐛)が console.log を横取りして画面に表示してくれるので、
 * ここでは console.log を呼ぶだけです。時刻はあちらが全部の行に付けます(v328)。
 * 頭の「[調査]」は、Chrome の開発者ツールで見た時に記録係の行だと分かる印です(🐛 では外して出す)。
 *
 * js/player.js・js/queue.js・js/media-session.js・js/keep-awake.js からも呼ばれます。
 *
 * @param {string} message - 記録したい内容
 */
function logDebugEvent(message){

    console.log("[調査] " + message);

}

/*
(v328)v327 まで使っていた帳面(直近300行の写し)を消して、場所を空けます。もう読み書きしません。
この1行は、試験の端末が全部 v328 以上になったら消してよい。
*/
try{ localStorage.removeItem("norirun_debug_log"); }catch(error){ /* 帳面が使えない時は、何もしなくてよい */ }


// ==========================================================
// ブラウザ・OS側の合図を記録する
// ==========================================================

// 画面が見えなくなった/見えるようになった瞬間(画面ロックの合図)
document.addEventListener("visibilitychange",function(){
    logDebugEvent("visibilitychange → " + document.visibilityState);
});

// ページが裏に回った/戻ってきた瞬間(persistedはBFCacheに保存されたかどうか)
window.addEventListener("pagehide",function(event){
    logDebugEvent("pagehide (persisted=" + event.persisted + ")");
});

window.addEventListener("pageshow",function(event){
    logDebugEvent("pageshow (persisted=" + event.persisted + ")");
});

/*
Chromeが「もうこのページのJavaScriptを動かさない」と明示的に
判断した時に発火する専用イベントです(Chrome 68+のPage Lifecycle API)。
これがログに記録されていれば、「ブラウザが意図的にページを凍結した」
ことの動かぬ証拠になります。
*/
document.addEventListener("freeze",function(){
    logDebugEvent("★ document 'freeze' イベント発火(ブラウザがページを凍結しました)");
});

document.addEventListener("resume",function(){
    logDebugEvent("★ document 'resume' イベント発火(凍結から復帰しました)");
});

/*
audio要素の細かい状態変化です。再生が途切れる過程を追うために、
成功時の play/pause/ended だけでなく、データ待ちや中断を示す
stalled/waiting/suspend/abort/error もまとめて記録します。

==========================================================
 ⚠️⚠️ v199で、デッキA・Bの**両方**を記録するように直しました
==========================================================

【v198までの穴(2026-09-13にのりが気づいた)】

v167で <audio> が2枚(デッキA・B)になった後も、ここは

    audioPlayer.addEventListener(...)

のままでした。audioPlayer は「いま主役のデッキ」を指す変数ですが、
addEventListener は**呼んだ瞬間に指していた1枚**にしか耳を付けません。
このファイルは起動時に1回だけ読まれるので、耳はデッキAに固定でした。

    play/pause/ended/abort/waiting … デッキAの分しか記録されていなかった
    心拍(10秒おき)                  … 主役を正しく追っていた

竹弘の報告「デッキ交代の時に先行曲が途切れる(20回に1回くらい)」の
ログに異常が見当たらなかったのは、**証拠の半分(デッキBの出来事)が
そもそも記録されていなかった**可能性があります。

【⚠️ bindDeckEvent(js/deck.js)を使わなかった理由】

bindDeckEvent は2枚に耳を付けてくれますが、**「主役ではないデッキからの
知らせは聞き流す」という関所**が付いています。再生の処理にはその関所が
正しいのですが(裏で終わった曲の ended で次へ飛ばないため)、

    今回いちばん見たいのは、交代した後の先行曲
    = **もう主役ではなくなった方** に何が起きたか

です。関所を通すと、まさにその知らせが捨てられてしまいます。
→ ここでは関所を通さず、2枚それぞれに直接耳を付けます。
   記録するだけで再生には何も影響しないので、聞き流す必要がありません。

【ログの形】

どちらのデッキか、その瞬間に主役だったか裏だったかも一緒に書きます。

    audio 'pause' デッキB(裏) (currentTrackId=…)
*/

/**
 * デッキの名前("A" / "B")を返します(v199)。
 *
 * ログを読む時に、どちらのデッキの出来事かを見分けるためです。
 *
 * @param  {HTMLAudioElement} deck - deckAudioA か deckAudioB
 * @return {string} "A" または "B"
 */
function getDebugDeckName(deck){

    return (deck === deckAudioA) ? "A" : "B";

}

[deckAudioA,deckAudioB].forEach(function(deck){

    ["play","pause","ended","stalled","waiting","suspend","abort","error"].forEach(function(eventName){

        deck.addEventListener(eventName,function(){

            /*
            主役か裏かは、**知らせが来た瞬間に**判定します。
            耳を付けた時点で決めてしまうと、交代した後に食い違います
            (v198までの穴とまったく同じ間違いになるため)。
            */
            const role = (deck === audioPlayer) ? "主役" : "裏";

            logDebugEvent(
                "audio '" + eventName + "' デッキ" + getDebugDeckName(deck) +
                "(" + role + ") (currentTrackId=" + currentTrackId + ")"
            );

        });

    });

});

logDebugEvent("=== ページ読み込み ===");


// ==========================================================
// (v328)10秒ごとの見張り(おかしい時だけ1行)と、いまの様子(5分に1行)
// ==========================================================
/*
v327 までの「心拍ログ」(10秒ごとに約310字)の置き換えです。理由は、このファイルの頭の【v328 で作り直した形】。

心拍の始まりは竹弘の報告(2026-08-22)「ログだと最後の行で再生開始と出ているのに、実際は鳴っていない」。
play/pause などの「変わった瞬間」の知らせだけでは、この食い違いが分からないので、10秒ごとに様子を見ています。
見るのは今も10秒ごと。書くのを、おかしい時だけにしました。

【XPERIA(SO-05K)がたまに固まる件(竹弘 2026-11-07・12-17)】
固まった時、v263 の心拍は時間どおりに出ていた = JavaScript は動いていた。竹弘の調べでは、電源ボタンで
画面を消して、つけ直すと戻ることがある(同じ機種で報告が多い。メモリ 4GB が小さいためらしい)。
→ 「アプリが動いていない」のか「動いているのに、画面が描き直されていない」のかを見分けられるようにしました。

    requestAnimationFrame は「次に画面を描き直す時に、この係を呼んで」と頼む命令です。画面が見えていれば
    ふつう 1/60 秒で呼ばれます。10秒たっても呼ばれなければ、画面の描き直しが止まっています。

⚠️ 画面を消している間・ほかのアプリを見ている間は、Chrome が見張りの間隔を延ばし、描き直しも止めるのが
   ふつうなので、**前の回からずっと画面が見えていた時だけ**判断します(debugPulseHiddenSeen)。
*/

// 様子を見る間隔(ms)
const DEBUG_PULSE_MS = 10000;

// 見張りがこれより遅れたら「動いていなかった」とする(ms)
const DEBUG_PULSE_LATE_MS = 3000;

// 何回に1回、「様子」を1行書くか(10秒 × 30回 = 5分)
const DEBUG_PULSE_REPORT_EVERY = 30;

// 音の出口の遅れ(outputLatency)がこれ以上変わったら1行書く(ms)。書いたら、次は最低1分あける
const DEBUG_OUT_CHANGE_MS = 30;
const DEBUG_OUT_CHANGE_GAP_MS = 60000;

// 前の回の様子(null = まだ無い)。{ perfMs, deck, trackId, songSec, paused }
let debugPulseLast = null;

let debugPulseCount = 0;

// 前の回から今までに、画面が隠れたことがあるか・曲が止まったことがあるか
let debugPulseHiddenSeen = false;
let debugPulsePauseSeen = false;

// 頼んだ描き直しがまだ来ていないか。来ていない間は、頼んだ時刻(指の時計 ms)。null = 待っていない
let debugDrawAskedMs = null;

// 「描き直されていません」を書いたか(直った時に「戻りました」と書くため)
let debugDrawStopLogged = false;

// 最後に書いた、音の出口の遅れ(ms)と、その時刻
let debugOutNotedMs = null;
let debugOutLineAtMs = null;

document.addEventListener("visibilitychange",function(){

    if(document.visibilityState === "hidden"){ debugPulseHiddenSeen = true; }

});

[deckAudioA,deckAudioB].forEach(function(deck){

    deck.addEventListener("pause",function(){ debugPulsePauseSeen = true; });

});

/**
 * 10秒ごとに呼ばれ、おかしい所があれば1行ずつ書きます(v328)。
 */
function watchDebugPulse(){

    const nowMs = performance.now();

    const visible = (document.visibilityState === "visible");

    const now = {
        perfMs: nowMs,
        deck: audioPlayer,
        trackId: currentTrackId,
        songSec: audioPlayer.currentTime,
        paused: audioPlayer.paused
    };

    const last = debugPulseLast;

    // ① アプリが動いていなかったか・② 画面が描き直されているか(ずっと画面が見えていた時だけ)
    if(last && visible && !debugPulseHiddenSeen){

        const lateMs = nowMs - last.perfMs - DEBUG_PULSE_MS;

        if(lateMs > DEBUG_PULSE_LATE_MS){

            logDebugEvent("⚠️ アプリが約 " + (lateMs / 1000).toFixed(1) + "秒 動いていませんでした(画面は見えていた)");

        }

        if(debugDrawAskedMs !== null && nowMs - debugDrawAskedMs > DEBUG_PULSE_MS - 1000 && !debugDrawStopLogged){

            debugDrawStopLogged = true;

            logDebugEvent("⚠️ 画面が描き直されていません(アプリは動いている = 画面だけが固まった形)/ " + describeDebugMemory());

        }

    }

    // ③ 鳴っているはずの曲が進んでいるか(10秒の間に、止めた・曲が替わった時は見ない)
    if(last && !last.paused && !now.paused && !debugPulsePauseSeen &&
       last.deck === now.deck && last.trackId === now.trackId &&
       Math.abs(now.songSec - last.songSec) < 0.5){

        logDebugEvent("⚠️ 曲が進んでいません(" + now.songSec.toFixed(1) + "秒のまま)/ 画面 " + document.visibilityState);

    }

    watchDebugOutLatency(nowMs);

    debugPulseLast = now;
    debugPulseHiddenSeen = !visible;
    debugPulsePauseSeen = false;

    // 次の回までに描き直されるかを見るため、1回だけ頼んでおく(前に頼んだものがまだ来ていなければ、待ち続ける)
    if(visible && debugDrawAskedMs === null){ askDebugDraw(nowMs); }

    // 5分に1行。ただし、止まっていて画面も見えていない間は書かない(ポケットの中で行が増えないように)
    debugPulseCount++;

    if(debugPulseCount % DEBUG_PULSE_REPORT_EVERY === 0 && (visible || !now.paused)){ logDebugNow("5分ごと"); }

}

/**
 * 「次に画面を描き直す時に知らせて」と頼みます(v328)。
 *
 * @param {number} askedMs - 頼んだ時刻(指の時計 ms)
 */
function askDebugDraw(askedMs){

    debugDrawAskedMs = askedMs;

    requestAnimationFrame(function(){

        debugDrawAskedMs = null;

        if(debugDrawStopLogged){

            debugDrawStopLogged = false;

            logDebugEvent("⚠️ 画面の描き直しが戻りました(約 " + Math.round((performance.now() - askedMs) / 1000) + "秒ぶり)");

        }

    });

}

/**
 * 音の出口の遅れ(outputLatency。音の時計から耳までの見込み)が変わったら1行書きます(v328)。
 *
 * v323・v325・v326 の実機で、S26 が最初に止めた後に 456 → 200ms と変わっていた(Bluetooth の道が開き直された形)。
 * 10秒ごとの心拍を見比べて見つけていたので、変わった時だけ書く形にしました。
 *
 * @param {number} nowMs - いまの指の時計(ms)
 */
function watchDebugOutLatency(nowMs){

    if(typeof deckAudioCtx === "undefined" || !deckAudioCtx || deckAudioCtx.state !== "running"){ return; }

    const outMs = Math.round(deckAudioCtx.outputLatency * 1000);

    // 動き出したばかりの時は 0、読めない Chrome では NaN(数でない)になる。どちらも見ない
    if(!(outMs > 0)){ return; }

    if(debugOutNotedMs === null){ debugOutNotedMs = outMs; return; }

    if(Math.abs(outMs - debugOutNotedMs) < DEBUG_OUT_CHANGE_MS){ return; }

    if(debugOutLineAtMs !== null && nowMs - debugOutLineAtMs < DEBUG_OUT_CHANGE_GAP_MS){ return; }

    logDebugEvent("音の出口の遅れが変わりました : " + debugOutNotedMs + " → " + outMs + "ms");

    debugOutNotedMs = outMs;
    debugOutLineAtMs = nowMs;

}

/**
 * アプリが使っているメモリを文字にします(v328)。
 *
 *     JS 41MB
 *
 * performance.memory.usedJSHeapSize … JavaScript の物(曲の一覧・画面の部品の控えなど)が使っている量。
 * ⚠️ これは**一部だけ**です。ほどいた曲の波形・画像・Chrome そのものの分は入りません(ページからは測れない)。
 *    全体は、スマホの「設定 → アプリ → Chrome(またはノリRun)→ メモリ」で見ます。
 *
 * @return {string}
 */
function describeDebugMemory(){

    const memory = performance.memory;

    return "メモリ JS " + (memory ? Math.round(memory.usedJSHeapSize / 1048576) + "MB" : "?");

}

/**
 * いまの様子を1行書きます(v328)。5分ごとと、🐛 を開いた時(c014.html)に呼ばれます。
 *
 *     様子(5分ごと) : デッキA 123.4秒 鳴っている / 画面 visible / 出口の止まり 0回(0ms)・… / つまずき 1回(101ms) /
 *     ゆとり 大きめ(base 101ms・out 224ms) / Chrome の遅れ 275ms(直近 274・275・276)/ メモリ JS 41MB
 *     (「Chrome の遅れ」は v332 から)
 *
 * @param {string} why - なぜ書いたか
 */
function logDebugNow(why){

    const parts = [
        "デッキ" + getDebugDeckName(audioPlayer) + " " + audioPlayer.currentTime.toFixed(1) + "秒 " +
        (audioPlayer.paused ? "止まっている" : "鳴っている"),
        "画面 " + document.visibilityState
    ];

    // 音の出口は、最初の曲を鳴らすまで無い
    if(typeof deckAudioCtx !== "undefined" && deckAudioCtx){

        const stats = readDebugPlaybackStats();

        parts.push(describeDebugOutputTotals());

        if(stats){ parts.push("つまずき " + stats.events + "回(" + Math.round(stats.durationSec * 1000) + "ms)"); }

        parts.push(describeDebugOutputRoom());

        // (v332)いまの Chrome の遅れ(js/deck.js の 3-5)。同期モードの「Chrome の遅れの差」の元の値
        if(typeof describeDeckChromeLatency === "function"){ parts.push("Chrome の遅れ " + describeDeckChromeLatency()); }

    }

    parts.push(describeDebugMemory());

    logDebugEvent("様子(" + why + ") : " + parts.join(" / "));

}

setInterval(watchDebugPulse,DEBUG_PULSE_MS);


// ==========================================================
// (v328)区間の実測:カチッと曲が、みんなの拍から実際に何ms ずれているか
// ==========================================================
/*
【なぜ作ったか】
v326・v327 の実機で、XPERIA だけが一時停止 → 再開の後に「タタン」となることがある(なる時と、ならない時がある)。
ところが「再開位置の実測」(js/sync.js の measureSyncAlignment。曲の位置だけを、再開の直後に1.5秒ほど測る)は、
ずれて聞こえた区間も、合って聞こえた区間も、同じ −17〜−27ms だった = **今までのログには違いが写っていなかった**。

竹弘が聞き比べているのは、曲ではなくノリノリアシストの**カチッ**なので、カチッが鳴る時刻そのものを測ります。

【のりの見立て(2026-12-17。まだ確かめていない)】
js/metronome.js の scheduleMetronomeBeats は、カチッの時刻を「いまの音の時計(deckAudioCtx.currentTime)+ 次の拍まで」で
決めます。音の時計は、Chrome が音を束で用意するたびに飛び飛びに進む(ゆとり 大きめなら約0.1秒ずつの「のこぎり」。
CLAUDE.md「Chrome・Android の決まり」16)ので、読んだ瞬間によって最大0.1秒近く前後しうる。②・③・🎯 は「差のいちばん大きい値」を
使ってならしているが、アシストはならしていない。

    カチッの幅(最小〜最大)が広い・平均が区間ごとに変わる → アシストの時刻の決め方が原因
    カチッも曲もどの区間も同じなのに、耳ではずれる       → 音の出口から先(Chrome が申告しない遅れ)が原因

【測り方】(約0.24秒ごとの tickDebugClockWatch から呼ばれる)
  みんなの拍の瞬間 = 基準(syncAnchorPerfMs)+ 1拍 × 整数
  カチッが耳に届く瞬間 = カチッの予約(音の時計)を指の時計に直した時刻 + ② で測った遅れ(syncState.latencyMs)
      音の時計 → 指の時計 は、前後 DEBUG_SEG_WINDOW_SEC 秒で測った差のいちばん大きい値で直す(②・③・🎯 と同じ物差し)
      (v332)+ ② を測った時と今の「Chrome の遅れ」の差(js/sync.js の getSyncChromeFix。いまの値)。
      v331 までは足していなかったので、XPERIA の「隠れた約70ms」が入った・入らないの違いが ★実測 に写りませんでした
      (v328 の「○の区間も△の区間も同じ値」)。v332 からは、走っている間に Chrome の遅れが変わった分も写ります
  曲の拍が耳に届く瞬間 = いまの曲の位置から求めた直前の拍 + 伸び縮みの部品の遅れ + ② で測った遅れ(+ v332 の差)
  ずれ = みんなの拍の瞬間 − 届く瞬間(1拍の半分より近い方で比べる)。**プラスは早い・マイナスは遅い**(今までのログと同じ向き)

【いつ書くか】
  曲が止まった・合わせ直しに入った・同期モードを終えた時に、その区間を1行。長く走り続けている時は2分ごとに1行。
  区間の番号は、同期スタートで 1 から(竹弘が試験の時に書く「停止回数」の表と並べられる)。

      ★実測 区間3(0:32) : カチッ 78回 平均 -35ms(-88〜+4) / 曲 平均 -18ms(-27〜-9) / 出口の遅れ 216〜224ms / 時計の揺れ 96ms

⚠️ 読むだけです。カチッの予約(metronomeScheduled)には、数えた印(debugSeen)を付けるほかは触りません。
⚠️ 原因が分かって直したら、この節と tickDebugClockWatch の中の tickDebugSegment の2行を消してよい。
*/

/*
カチッの時刻を指の時計に直す時、前後何秒の測った値を使うか。
音の時計は0.1秒ずつの「のこぎり」なので、約0.24秒おきに読むと、山の頂上に当たる回は多くありません。
試験(sandbox/test-debug-log-v328.html)では、前後3秒だと頂上を拾い損ねて最大 −20ms ずれて出ました。
8秒なら数ms に収まります。長くしすぎると、途中で音の出口が止まった時(⚠️ の行が出る)に、前の時計が混ざります。
⚠️ 10秒より短い区間では、測った数が足りないので、カチッの平均が 5〜15ms くらい遅い側に出ることがあります
*/
const DEBUG_SEG_WINDOW_SEC = 8;

// 走り続けている時に、何msごとに1行書くか
const DEBUG_SEG_REPORT_MS = 120000;

// いまの区間(null = 走っていない・止まっている・合わせ直している)と、区間の番号
let debugSegment = null;
let debugSegmentNo = 0;

/*
【開発用調査ログ】(v329)XPERIA の「隠れた約0.1秒」の調べ

v328 の実機(2026-12-19)で分かったこと:XPERIA で止めて再開した時、竹弘の耳で「合った」のは、止めた後に
音の出口を起こした直後に「⚠️ 音の出口がつまずきました +101ms」が出た2回だけだった(7回中2回。ほかの5回は出ていない)。
開始(合った)の前にも、音の出口を作った直後に +101ms が1回。★実測(カチッも曲も)は、合った区間も合わなかった区間も同じ値。

のりの見立て:XPERIA は音の出口が動き出すたびに、「つまずく(約0.1秒の隠れた遅れが入る)」か「つまずかない」かのどちらかになり、
その遅れはアプリから見えない(outputLatency は 224ms のまま)。② は「つまずいた」状態で測ったので、つまずかずに起きた再開では
約0.1秒 早く鳴った。同期の一時停止では、js/deck.js の sleepDeckAudioSoon が0.5秒後に出口を休ませ、寝ずの番(js/keep-awake.js)が
1.5秒後に起こすので、止めるたびに状態が選び直しになる。

そこで ★実測 の行の後ろに、次の3つを足します。

    Chrome の遅れ … AudioContext.playbackStats の averageLatency・minimumLatency・maximumLatency
                     (Chrome が「音を作ってから出るまで」として数えている値。区間の始まりで resetLatency して、その区間の分だけ)
    出口まで     … AudioContext.getOutputTimestamp から求めた「いまの音の時計 − いま出口に出ている音の時計」の中央値
                     (音の時計は0.1秒ずつの「のこぎり」なので、中央値と幅で書く)
    出口が動き出してから … 最後に出口が動き出した時(作った時・起こした時)から、つまずきが何回・何ms あったか

  → 「つまずきあり」の区間と「なし」の区間で、Chrome の遅れ・出口まで が約100ms 違えば、アプリから隠れた遅れが見える
    = v330 で自動で足し引きできる。どちらも同じなら、隠れた遅れは Chrome の数字にも出ない(→ 出口を休ませない形で直す)

⚠️ 読むだけです(resetLatency は数え直すだけで、音には何も影響しない)。原因が分かって直したら、この節の変数・関数と、
   tickDebugSegment・reportDebugSegment・watchDebugAudioContext の「(v329)」の行を消してよい。

(v332)v329・v330 の実機で、Chrome の遅れに違いが写りました(合った区間 344ms・合わなかった区間 275ms)。
v332 から js/sync.js がその差で自動で直すので、Chrome の遅れを2秒ごとに測る係は js/deck.js の 3-5 に移しました。
★実測 の「Chrome の遅れ」は、その区切り(getDeckChromeLatencyLast)を区間の分だけ集めて書きます
(v329〜v331 は、ここで区間の始まりに resetLatency していた。数え直しを2か所で呼ぶと、互いの平均を短く切ってしまうため、やめた)。
行の後ろの「直し」は、その区間のスタート・再開で使った差です(js/sync.js の syncChromeFixApplied)。

(v333)「Chrome の遅れ 平均 503ms(450〜556・自身 47・申告 456)」の形にしました。自身 = Chrome の遅れ − スマホの申告(outputLatency)。
v333 から直すのは自身の分の差だけなので(js/deck.js の 3-5【v333 …】)、「直し」の「② の時」も自身の分です。
画面が消えている間の区切りは js/deck.js が控えないので、画面を消したまま走った区間は「まだ」になることがあります。
*/

/*
最後に音の出口が動き出した時の控え。null = まだ出口ができていない。
    atMs  … 動き出した時刻(指の時計 ms)
    why   … "作った時" / "起こした時"
    stats … その時のつまずきの合計 { events, durationSec }(readDebugPlaybackStats の形)
*/
let debugOutputStart = null;

/**
 * 区間の入れ物を作ります(v328)。
 *
 * @param  {number} nowMs - 区間の始まり(指の時計 ms)
 * @return {Object}
 *     startMs / reportedMs … 区間の始まり / 前の行を書いた所(長い区間の2行目からは、そこからの分を書く)
 *     samples   … 測った「音の時計 − 指の時計」 [{ ctxSec, offsetSec }](カチッの時刻を直すのに使う)
 *     waiting   … 予約されていて、まだ鳴っていないカチッ
 *     rung      … 鳴ったカチッの時刻(音の時計の秒)で、まだずれを求めていないもの
 *     clickErrs / songErrs … 求めたずれ(ms。プラスは早い)
 *     outMinMs / outMaxMs  … 音の出口の遅れ(outputLatency)の幅
 *     outAheadMs … (v329)getOutputTimestamp から求めた「音の時計 − 出口に出ている音の時計」(ms)の一覧
 *     chromeWindows … (v332)この区間に入ってきた、Chrome の遅れの区切り(js/deck.js の getDeckChromeLatencyLast の形)
 *     chromeLastNo  … (v332)最後に拾った区切りの番号(区間の始まりでは、その時いちばん新しい区切りの番号 = それより後だけ拾う)
 */
function createDebugSegment(nowMs){

    // typeof で確かめるのは、js/deck.js の古い版・検証ページでも止まらないためです
    const last = (typeof getDeckChromeLatencyLast === "function") ? getDeckChromeLatencyLast() : null;

    return {
        startMs: nowMs,
        reportedMs: nowMs,
        samples: [],
        waiting: [],
        rung: [],
        clickErrs: [],
        songErrs: [],
        outMinMs: Infinity,
        outMaxMs: -Infinity,
        outAheadMs: [],
        chromeWindows: [],
        chromeLastNo: last ? last.no : 0
    };

}

/**
 * Chrome の遅れの新しい区切りが来ていたら、区間に拾います(v332)。
 *
 * 区切りは2秒ごと・ここは約0.24秒ごとなので、ふつうは1回に1つまでです。画面を消して見回りが間引かれた時は、
 * 間の区切りを拾い損ねることがあります(いちばん新しい区切りだけを拾う。記録だけなので、それで十分)。
 *
 * @param {Object} seg - 区間の入れ物
 */
function collectDebugChromeWindow(seg){

    if(typeof getDeckChromeLatencyLast !== "function"){ return; }

    const last = getDeckChromeLatencyLast();

    if(!last || last.no <= seg.chromeLastNo){ return; }

    seg.chromeLastNo = last.no;

    seg.chromeWindows.push(last);

}

/**
 * いま「みんなの拍に合わせて走っている最中」かどうか(v328)。
 *
 * 名前を typeof で確かめるのは、js/sync.js などを読まない検証ページでも止まらないためです。
 */
function isDebugSegmentLive(){

    if(typeof syncState === "undefined" || !syncState.running || syncState.latencyMs === null){ return false; }

    if(syncAnchorPerfMs === null || !isNoriRunMode || audioPlayer.paused){ return false; }

    // 止めている間・合わせ直している間・スタートの準備中(js/sync.js の isSyncWarmingUp)
    return !isSyncWarmingUp();

}

/**
 * 約0.24秒ごとに呼ばれ、区間の始まりと終わりを見分けて、ずれを測ります(v328)。
 *
 * @param {number}      perfMs    - いまの指の時計(ms)
 * @param {number|null} offsetSec - 音の時計 − 指の時計(秒)。音の出口が休んでいる時は null
 */
function tickDebugSegment(perfMs,offsetSec){

    if(offsetSec === null || !isDebugSegmentLive()){

        if(debugSegment){ finishDebugSegment(perfMs); }

        // 同期モードを終えたら、次のスタートはまた区間1から
        if(typeof syncState === "undefined" || !syncState.running){ debugSegmentNo = 0; }

        return;

    }

    if(!debugSegment){

        debugSegmentNo++;
        debugSegment = createDebugSegment(perfMs);

        // (v329〜v331 は、ここで Chrome の遅れを数え直していた。v332 から js/deck.js の区切りを集める = collectDebugChromeWindow)

    }

    const seg = debugSegment;

    // (v332)Chrome の遅れの新しい区切り
    collectDebugChromeWindow(seg);

    const ctxNowSec = perfMs / 1000 + offsetSec;

    // 音の時計 − 指の時計。古いものは捨てる(カチッの前後に使う分だけ残す)
    seg.samples.push({ ctxSec: ctxNowSec, offsetSec: offsetSec });

    while(seg.samples[0].ctxSec < ctxNowSec - DEBUG_SEG_WINDOW_SEC * 3){ seg.samples.shift(); }

    const outMs = deckAudioCtx.outputLatency * 1000;

    if(outMs > 0){
        seg.outMinMs = Math.min(seg.outMinMs,outMs);
        seg.outMaxMs = Math.max(seg.outMaxMs,outMs);
    }

    // (v329)出口まで(getOutputTimestamp)
    const aheadMs = readDebugOutputAheadMs(perfMs,ctxNowSec);

    if(aheadMs !== null){ seg.outAheadMs.push(aheadMs); }

    noteDebugSongError(seg);
    collectDebugClicks(seg,ctxNowSec);

    // 鳴ってから DEBUG_SEG_WINDOW_SEC たったカチッ(前後の測った値がそろったもの)のずれを求める
    seg.rung = seg.rung.filter(function(atSec){

        if(ctxNowSec - atSec < DEBUG_SEG_WINDOW_SEC){ return true; }

        noteDebugClickError(seg,atSec);

        return false;

    });

    if(perfMs - seg.reportedMs >= DEBUG_SEG_REPORT_MS){

        reportDebugSegment(seg,perfMs,"・つづく");

        seg.reportedMs = perfMs;
        seg.clickErrs = [];
        seg.songErrs = [];

        // (v329)次の行は、次の2分の分だけ(v332 から Chrome の遅れも、区切りを集め直す)
        seg.outAheadMs = [];
        seg.chromeWindows = [];

    }

}

/**
 * 予約されたカチッ(js/metronome.js の metronomeScheduled)から、鳴ったものを拾います(v328)。
 *
 * カチッは2秒先まで予約され、鳴り終わると一覧から消えます。取り消された時も消えます。
 * まだ鳴る時刻になっていないのに一覧から消えていたら、取り消されたとみなして捨てます。
 */
function collectDebugClicks(seg,ctxNowSec){

    if(typeof metronomeScheduled === "undefined"){ return; }

    metronomeScheduled.forEach(function(entry){

        if(entry.debugSeen){ return; }

        entry.debugSeen = true;
        seg.waiting.push(entry);

    });

    seg.waiting = seg.waiting.filter(function(entry){

        // まだ鳴っていない:一覧に残っていれば待ち続ける
        if(entry.atCtxSec > ctxNowSec){ return metronomeScheduled.indexOf(entry) >= 0; }

        seg.rung.push(entry.atCtxSec);

        return false;

    });

}

/**
 * みんなの拍からのずれを返します(v328。ms。プラスは早い・マイナスは遅い)。
 *
 * (v332)耳に届く瞬間に、② を測った時と今の「Chrome の遅れ」の差(いまの値)も足します(上の【測り方】)。
 * 送り出しはその差だけ早めているので、直しが合っていれば 0 の近く・走っている間に変わったら、その分だけ写ります。
 *
 * @param {number} soundPerfMs - このスマホが音を送り出した時刻(指の時計 ms。② の遅れを足す前)
 */
function getDebugGroupErrorMs(soundPerfMs){

    const beatMs = getBeatSec() * 1000;

    // typeof で確かめるのは、js/sync.js の古い版・検証ページでも止まらないためです
    const chromeFixMs = (typeof getSyncChromeFix === "function") ? getSyncChromeFix().fixMs : 0;

    const lateMs = soundPerfMs + syncState.latencyMs + chromeFixMs - syncAnchorPerfMs;

    // いちばん近い拍との差(−半拍〜+半拍)。Math.round は「いちばん近い整数」= いちばん近い拍の番号
    return -(lateMs - beatMs * Math.round(lateMs / beatMs));

}

/** 鳴ったカチッ1つの、みんなの拍からのずれを求めて控えます(v328) */
function noteDebugClickError(seg,atSec){

    let offsetMaxSec = -Infinity;

    seg.samples.forEach(function(sample){

        if(Math.abs(sample.ctxSec - atSec) <= DEBUG_SEG_WINDOW_SEC && sample.offsetSec > offsetMaxSec){

            offsetMaxSec = sample.offsetSec;

        }

    });

    if(offsetMaxSec === -Infinity){ return; }

    seg.clickErrs.push(getDebugGroupErrorMs((atSec - offsetMaxSec) * 1000));

}

/** いまの曲の位置の、みんなの拍からのずれを求めて控えます(v328) */
function noteDebugSongError(seg){

    const track = libraryMap[currentTrackId];

    if(!track){ return; }

    const beat0Sec = getBeat0AtSec(track);
    const rate = getTrackRate(track);

    const songSec = audioPlayer.currentTime;
    const perfMs = performance.now();

    if(!isFinite(beat0Sec) || !(rate > 0)){ return; }

    // 0拍目からの時間(実時間 ms)。1拍で割った余りが「直前の拍からの時間」なので、0拍目の瞬間に戻しても同じ
    const sinceBeat0Ms = (songSec - beat0Sec) / rate * 1000;

    const stretchMs = (typeof getDeckStretchLatencySec === "function") ? getDeckStretchLatencySec() * 1000 : 0;

    seg.songErrs.push(getDebugGroupErrorMs(perfMs - sinceBeat0Ms + stretchMs));

}

/** 区間が終わった時に、残りのカチッのずれを求めて1行書きます(v328) */
function finishDebugSegment(nowMs){

    const seg = debugSegment;

    debugSegment = null;

    seg.rung.forEach(function(atSec){ noteDebugClickError(seg,atSec); });

    reportDebugSegment(seg,nowMs,"");

}

/**
 * 区間の1行を書きます(v328)。
 *
 * @param {Object} seg   - 区間の入れ物
 * @param {number} nowMs - いまの指の時計(ms)
 * @param {string} note  - 区間がまだ続いている時の印(「・つづく」)。終わった時は ""
 */
function reportDebugSegment(seg,nowMs,note){

    // 一瞬だけの区間(スタートの直後に止めたなど)は書かない
    if(seg.songErrs.length < 4){ return; }

    // 区間の始まりからの時間「0:32」。2行目からは「2:00〜2:32」
    const clock = function(ms){

        const sec = Math.round((ms - seg.startMs) / 1000);

        return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2,"0");

    };

    const spanText = (seg.reportedMs > seg.startMs ? clock(seg.reportedMs) + "〜" : "") + clock(nowMs);

    const offsets = seg.samples.map(function(sample){ return sample.offsetSec; });
    const wobbleMs = (Math.max.apply(null,offsets) - Math.min.apply(null,offsets)) * 1000;

    console.log(
        "★実測 区間" + debugSegmentNo + "(" + spanText + note + ")" +
        " : カチッ " + describeDebugErrors(seg.clickErrs) +
        " / 曲 " + describeDebugErrors(seg.songErrs) +
        " / 出口の遅れ " + (seg.outMaxMs > 0 ? Math.round(seg.outMinMs) + "〜" + Math.round(seg.outMaxMs) + "ms" : "?") +
        " / 時計の揺れ " + Math.round(wobbleMs) + "ms" +
        // (v329)XPERIA の隠れた約0.1秒の調べ(上の節の説明)
        " / Chrome の遅れ " + describeDebugPlaybackLatency(seg) +
        // (v332)この区間のスタート・再開で使った「Chrome の遅れの差」
        " / " + describeDebugChromeFixApplied() +
        " / 出口まで " + describeDebugMedian(seg.outAheadMs) +
        " / " + describeDebugOutputStart()
        // (v330)v329 の「🔌 止めても休ませない」の印は、スイッチごと外した(同期スタート後はいつも休ませない。js/deck.js)
    );

}

/*
(v329〜v331)ここに、区間の始まりで Chrome の遅れを数え直す係 resetDebugPlaybackLatency がありました。
v332 から数え直すのは js/deck.js の 3-5 だけにしたので、外しました(上の節の (v332))。
*/

/**
 * Chrome の遅れを「平均 312ms(298〜330)」の形にします(v329。v332 から区切りを集めた形)。
 *
 *     平均 … 区間に入ってきた区切り(2秒ごと)の平均の、平均
 *     (〜)… その中の、いちばん短い・いちばん長い(minimumLatency・maximumLatency)
 *
 * 読めない端末では「?」、区間が短くて区切りがまだ1つも来ていない時は「まだ」と書きます。
 *
 * @param  {Object} seg - 区間の入れ物
 * @return {string}
 */
function describeDebugPlaybackLatency(seg){

    if(typeof getDeckChromeLatencyLast !== "function" || (typeof deckChromeLatency !== "undefined" && deckChromeLatency.missing)){ return "?"; }

    const windows = seg.chromeWindows;

    if(windows.length === 0){ return "まだ"; }

    let sumMs = 0;
    let minMs = Infinity;
    let maxMs = -Infinity;

    // (v333)スマホの申告(outMs)が読めた区切りの、申告と Chrome 自身の分(avgMs − outMs)の合計
    let outSumMs = 0;
    let ownSumMs = 0;
    let outCount = 0;

    windows.forEach(function(w){

        sumMs += w.avgMs;
        minMs = Math.min(minMs,w.minMs);
        maxMs = Math.max(maxMs,w.maxMs);

        // v332 の区切りには outMs が無い(undefined)ので、数の時だけ数えます
        if(typeof w.outMs === "number"){

            outSumMs += w.outMs;
            ownSumMs += w.avgMs - w.outMs;
            outCount++;

        }

    });

    return "平均 " + Math.round(sumMs / windows.length) + "ms(" + Math.round(minMs) + "〜" + Math.round(maxMs) +
           (outCount > 0 ? "・自身 " + Math.round(ownSumMs / outCount) + "・申告 " + Math.round(outSumMs / outCount) : "") +
           ")";

}

/**
 * この区間のスタート・再開で使った「Chrome の遅れの差」を短い文字にします(v332)。
 *
 *     「直し −69ms(② の時 117)」 / 「直し なし(② の時の値が無い)」 / 「直し なし(いまの値がまだ)」 / 「直し ?」
 *     (v333 から「② の時」は Chrome 自身の分。js/sync.js の getSyncChromeFix)
 *
 * ⚠️ syncChromeFixApplied は js/sync.js の変数です(5-2a 節)。typeof で確かめるのは、古い版・検証ページでも止まらないためです。
 *
 * @return {string}
 */
function describeDebugChromeFixApplied(){

    if(typeof syncChromeFixApplied === "undefined" || !syncChromeFixApplied){ return "直し ?"; }

    const fix = syncChromeFixApplied;

    if(fix.fromMs === null){ return "直し なし(② の時の値が無い)"; }

    if(fix.nowMs === null){ return "直し なし(いまの値がまだ)"; }

    return "直し " + (fix.fixMs > 0 ? "+" : "") + Math.round(fix.fixMs) + "ms(② の時 " + fix.fromMs + ")";

}

/**
 * 「いまの音の時計 − いま出口に出ている音の時計」を返します(v329。ms)。
 *
 * getOutputTimestamp() は「いま出口に出ている音は、音の時計で何秒目か(contextTime)」と
 * 「それが出ていたのは指の時計で何ms か(performanceTime)」の組を返します。
 * そこから「指の時計の perfMs に、出口に出ている音の時計」を求め、いまの音の時計(ctxNowSec)と比べます。
 * Chrome が見込んでいる「音を作ってから出口に出るまで」の長さにあたります。
 *
 * ⚠️ v316 で、Bluetooth だとこの値が数百ms 行ったり来たりすると分かっています(だから中央値で見る)。
 *
 * @param  {number} perfMs    - いまの指の時計(ms)
 * @param  {number} ctxNowSec - その瞬間の音の時計(秒)
 * @return {number|null} 読めない時は null
 */
function readDebugOutputAheadMs(perfMs,ctxNowSec){

    if(typeof deckAudioCtx.getOutputTimestamp !== "function"){ return null; }

    let stamp = null;

    try{ stamp = deckAudioCtx.getOutputTimestamp(); }
    catch(error){ return null; }

    // 出口が動き出したばかりの時などは 0 が返るので、使いません
    if(!stamp || !(stamp.contextTime > 0) || !(stamp.performanceTime > 0)){ return null; }

    const outNowSec = stamp.contextTime + (perfMs - stamp.performanceTime) / 1000;

    return (ctxNowSec - outNowSec) * 1000;

}

/** 数の一覧を「中央値 312ms(250〜350)」の形にします(v329。空なら「?」) */
function describeDebugMedian(values){

    if(values.length === 0){ return "?"; }

    // slice で写しを作ってから並べる(元の一覧の順番は変えない)。sort に渡す関数は「小さい順」の決まり文句
    const sorted = values.slice().sort(function(a,b){ return a - b; });

    return "中央値 " + Math.round(sorted[Math.floor(sorted.length / 2)]) + "ms(" +
           Math.round(sorted[0]) + "〜" + Math.round(sorted[sorted.length - 1]) + ")";

}

/**
 * 最後に音の出口が動き出してからの、つまずきを文字にします(v329)。
 *
 *     出口が動き出してから(起こした時 13:37:25)つまずき 1回・101ms
 *     出口が動き出してから(作った時 13:23:48)つまずき なし
 */
function describeDebugOutputStart(){

    if(!debugOutputStart){ return "出口が動き出してから ?"; }

    const head = "出口が動き出してから(" + debugOutputStart.why + " " + formatDebugClockAt(debugOutputStart.atMs) + ")つまずき ";

    const now = readDebugPlaybackStats();

    if(!now){ return head + "?(数えられない Chrome)"; }

    const events = now.events - debugOutputStart.stats.events;
    const ms = Math.round((now.durationSec - debugOutputStart.stats.durationSec) * 1000);

    return head + (events > 0 ? events + "回・" + ms + "ms" : "なし");

}

/**
 * 音の出口が動き出したことを控えます(v329。上の debugOutputStart)。
 *
 * @param {string}  why       - "作った時" / "起こした時"
 * @param {boolean} fromZero  - true = つまずきの合計を 0 から数える(作った時。Chrome の合計は作った時からなので)
 */
function noteDebugOutputStart(why,fromZero){

    debugOutputStart = {
        atMs: performance.now(),
        why: why,
        stats: fromZero ? { events: 0, durationSec: 0 } : (readDebugPlaybackStats() || { events: 0, durationSec: 0 })
    };

}

/** ずれの一覧を「78回 平均 -35ms(-88〜+4)」の形にします(v328) */
function describeDebugErrors(errors){

    if(errors.length === 0){ return "なし"; }

    const signed = function(ms){ return (Math.round(ms) >= 0 ? "+" : "") + Math.round(ms); };

    const mean = errors.reduce(function(sum,e){ return sum + e; },0) / errors.length;

    return errors.length + "回 平均 " + signed(mean) + "ms(" +
           signed(Math.min.apply(null,errors)) + "〜" + signed(Math.max.apply(null,errors)) + ")";

}


// ==========================================================
// 【開発用調査ログ】(v313)音の出口のつまずき
// ==========================================================
/*
竹弘の実機報告(2026-12-06。v312):XPERIA で画面を消している時だけ、曲を繋ぐと
「後続曲が止まったり、再生されたり、再生スピードも変になります。その時メトロノームも拍を刻まないで
乱れます。接続が終わると元に戻ります」(先行曲もたまに乱れる)。S20・S26 では起きない。

【のりの見立て】
新しい伸び縮みの部品(Signalsmith Stretch)は、入力が無音の間はほとんど計算しません
(sandbox/stretch/test-silence-load.html で測った:音量0の音なら、聞こえる音の約1/20)。

    助走の間      後続曲は音量0 → 計算は1曲ぶん
    重ねている間  2曲とも聞こえる → 計算は2曲ぶん   ← ここだけ乱れる
    重ね終えた後  先行曲は音量0で最後まで鳴る → 1曲ぶん

部品は Web Audio の音を作る係(1本の糸 = スマホの芯1つ)の上で動きます。2曲ぶんの計算が、
画面を消して遅くなった XPERIA の芯1つに収まらず、音の出口へ音を渡すのが間に合わない
(つまずく)と見ています。Web Audio の音はすべてこの係が作るので、つまずくと曲もカチッも
一緒に乱れます(竹弘の「メトロノームも乱れる」と合う)。
v311 までの Chrome の音程維持は、<audio> ごとの別の係で計算していたので、この形にならなかった。

【何を記録するか】
Chrome 156 からの AudioContext.playbackStats(音の出口が音を受け取れなかった回数と長さ)を
1秒おきに見て、増えた時だけ1行出します。その時に聞こえている曲の数(= 計算している部品の数)と、
画面が見えているかを一緒に書きます。合計は「様子」の行(logDebugNow)にも出ます。
(v327 までは心拍の行に「音の時計」〔10秒の間に AudioContext の時計が何秒進んだか〕も出していた。
 v318 の止まりの見張りが同じことをもっと細かく見ているので、v328 で心拍と一緒に外した)

    ⚠️ 音の出口がつまずきました : +3回・+42ms(合計 5回・61ms)/ 画面 hidden / 聞こえている曲 2(…)

⚠️ 記録するだけで、再生には何も影響しません。原因が分かって直したら、この節ごと消してよい
   (CLAUDE.md の「本番リリース前に削除するもの」に登録済み。このファイルごと消す時も一緒に消える)。
*/

// 前の1秒の時点の、つまずきの合計(回数・秒)。null = まだ一度も読んでいない
let debugUnderrunLast = null;

// 「この Chrome では数えられません」を1回だけ出すための印
let debugPlaybackStatsMissingLogged = false;

/**
 * 音の出口のつまずきの合計を読みます(v313)。
 *
 * @return {{events:number,durationSec:number}|null} 読めない時は null
 */
function readDebugPlaybackStats(){

    if(typeof deckAudioCtx === "undefined" || !deckAudioCtx){ return null; }

    /*
    playbackStats は「生きている」物で、Chrome が約1秒ごとに中身を新しくします。
    underrunEvents   … 音の出口が音を受け取れなかった回数(AudioContext を作ってからの合計)
    underrunDuration … その長さの合計(秒)
    */
    const stats = deckAudioCtx.playbackStats;

    if(!stats || typeof stats.underrunEvents !== "number"){ return null; }

    return { events: stats.underrunEvents, durationSec: stats.underrunDuration || 0 };

}

/**
 * いま聞こえている曲の数と、2枚のデッキの音量を文字にします(v313)。
 *
 * 新しい伸び縮みを使っている時は、聞こえている曲の数 = 計算している部品の数です
 * (音量0のデッキの部品は、ほとんど計算しないため)。
 *
 * @return {string}
 */
function describeDebugAudibleDecks(){

    let audibleCount = 0;

    const parts = [deckAudioA,deckAudioB].map(function(deck){

        // デッキの音量つまみ(js/deck.js の deckGains)。回路が無い時は <audio> の音量
        const gain = deckGains.get(deck);
        const volume = gain ? gain.gain.value : deck.volume;

        if(!deck.paused && volume > 0.0001){ audibleCount++; }

        return "デッキ" + getDebugDeckName(deck) + " " + (deck.paused ? "止まっている" : "音量 " + volume.toFixed(2));

    });

    return "聞こえている曲 " + audibleCount + "(" + parts.join("・") + ")";

}

/**
 * 音の出口のゆとりを文字にします(v314)。
 *
 *     ゆとり ふつう(base 10ms・out 43ms)
 *
 * base … baseLatency。Chrome が音を用意しておく量(ゆとりを大きめにすると増える)
 * out  … outputLatency。そこから耳(イヤホン)に届くまでにかかる見込み(Bluetooth だと大きい)
 * 古い Chrome で読めない値は「?」にします。
 *
 * @return {string}
 */
function describeDebugOutputRoom(){

    const roomyText = (typeof isDeckOutputRoomy === "function" && isDeckOutputRoomy()) ? "大きめ" : "ふつう";

    function toMs(sec){ return isFinite(sec) ? Math.round(sec * 1000) + "ms" : "?"; }

    return "ゆとり " + roomyText + "(base " + toMs(deckAudioCtx.baseLatency) + "・out " + toMs(deckAudioCtx.outputLatency) + ")";

}


// ==========================================================
// 【開発用調査ログ】(v314・v316・v318)音の出口の止まりの見張り
// ==========================================================
/*
v313 のログで分かったこと(2026-12-06):
  ① XPERIA で画面を消して曲を重ねている間(新しい伸び縮みの部品あり)は、音の時計が 10秒で最大 0.93秒 進みすぎた。
     「つまずき」の数(playbackStats)は 0 のまま → 見張るなら、つまずきの数より音の時計の進み方
  ② 音全体が約0.5秒止まった形跡が2回(S26 13:37・XPERIA 13:53)。竹弘も先週から「たまに一瞬音が止まる」
     (イヤホンの時。v312 の部品より前から)。10秒おきの心拍では、いつ止まったかが10秒の幅でしか分からない

v314 は1秒おきに、音の時計(AudioContext.currentTime)と指の時計(performance.now)の進み方を比べていました。
ただ音の時計は、Chrome が音を束で用意するたびに飛び飛びに進む(ゆとり 大きめなら 0.1秒ずつ)ので、0.2秒より
大きい食い違いしか拾えず、XPERIA の約0.1秒の「ジジジ」(v315 の実機。スピーカーでも・部品なしでも出る)はログに出ませんでした。

(v316)竹弘の GO(2026-12-06「その作りでv316お願いします」)で、比べ方を替えました
(⚠️ この getOutputTimestamp の比べ方は、v318 で外した。下の (v318) が今の形。1分に1行の決まり・合計は残っている):
  AudioContext.getOutputTimestamp() は「いま耳(出口)に出ている音は、音の時計で何秒目か(contextTime)」と
  「それが出ているのは指の時計で何ms か(performanceTime)」の組を返します。音が途切れずに出ている間は、
      ずれ = contextTime − performanceTime ÷ 1000
  がほとんど変わりません(数ms)。音の出口が止まると、止まった分だけ ずれ が小さくなり(止まり)、
  Chrome が遅れを取り戻そうとして音を捨てると大きくなります(進みすぎ)。1秒おきに ずれ を見て、
  DEBUG_OUTPUT_JUMP_SEC(0.05秒)より動いた時だけ1行出します。

  ⚠️ 音の出口と指の時計は、別々の水晶で動いているので、1時間で 0.1秒くらいまで少しずつずれていくことがあります。
     そのため比べる基準は固定にせず、小さな動きには少しずつ付いていきます(DEBUG_OUTPUT_FOLLOW)。
     止まりが1秒の見張りの境目をまたいで2つに分かれても、基準がすぐには動かないので、合わせた大きさで拾えます。
  ⚠️ ログを増やさない(竹弘「他の試験がしにくくなるのが怖いです」):1行出したら、次の1分(DEBUG_OUTPUT_LINE_GAP_MS)は
     数えるだけにして、1分たったら「この1分のまとめ」を1行。乱れが続いても1分に1行まで。合計は「様子」の行に足す(v327 までは心拍の行)。
  ⚠️ 音の出口を休ませている間(竹弘が止めた時など。state が "running" でない)は見ません。起こした直後の2回
     (DEBUG_OUTPUT_SETTLE_POLLS)も、出口が落ち着くまで基準を取るだけにします(起こした時の揺れを、止まりと間違えないため)。
  ⚠️ スマホが深く眠って指の時計だけが止まる端末では「進みすぎ」と出ることがあります(「Chrome・Android の決まり」8)。

(v318)v316 の実機で、getOutputTimestamp は当てにならないと分かったので、また比べ方を替えました
(竹弘 OK「v316 の見張りの作り直しをお願いします」2026-12-06):
  XPERIA × Bluetooth(15分で 止まり 230回・進みすぎ 384回)と、GALAXY の曲を重ねている間(止まり 8回・進みすぎ 6回)で、
  「止まり」と「進みすぎ」が同じ大きさの組で出た。心拍の音の時計(currentTime の10秒の進み方)は正常だった
  = 耳に出ている位置の見込み(Bluetooth の遅れの見積もり)が揺れていただけで、音は止まっていない。
  本当に止まった XPERIA の 18:02(約0.26秒)は、心拍の音の時計(9.74秒)にきちんと跡が残っていた。

  → 音の時計(AudioContext.currentTime)そのもので比べます。
      ずれ = currentTime − performance.now() ÷ 1000
  ⚠️ ただし currentTime は、Chrome が音を束で用意するたびに飛び飛びに進みます(ゆとり 大きめなら 0.1秒ずつ。
     束を用意した直後がいちばん大きく、次の束の直前がいちばん小さい「のこぎり」の形)。1回ずつ比べると、
     いつ測ったかで 0.1秒 違ってしまう(v314 が 0.2秒より小さい止まりを拾えなかった理由)。そこで:
      ① 約0.24秒おきに ずれ を測る(間隔をわざと 0.20〜0.28秒でばらつかせ、のこぎりのいろいろな所を測る。
         PC の本物の出口〔ゆとり 大きめ〕で測ると、のこぎりの段差は 72〜100ms だった)
      ② 8秒ごとに区切り、区切りの中で上から3番目の値を「上の端」とする(= 束を用意した直後の値。
         いちばん上でなく3番目にするのは、Bluetooth が音をまとめて吸い込んだ時の飛び出た1回に引きずられないため)
      ③ 上の端が基準より 0.05秒 以上動き、**次の区切りでも戻らなかった時だけ**「本当に止まった/進みすぎた」として1行
         (DEBUG_CLOCK_CONFIRM_BLOCKS。2つの区切りの動きの平均も 0.05秒 以上。行に書く大きさもこの平均)。
         すぐ戻ったものは揺れとして数えるだけ(「様子」の行の「揺れ ◯回」)
     本当に止まった時は、音の時計が止まった分だけ遅れたまま戻らない(XPERIA の 18:02 も、次の心拍からは正常)ので、
     戻らないことを確かめれば、揺れと見分けられます。
  ⚠️ 確かめるのに区切り2つ分かかるので、1行が出るのは止まってから 8〜24秒後です。だから行には、止まった時刻の
     見込み(「18:02:13 ごろ」)と、**止まった頃**の画面・聞こえている曲を書きます(v328。v327 までは見つけた時の様子だった)。
  ⚠️ 拾えるのは 0.1秒くらいより大きい止まり。0.06秒くらいだと、Bluetooth の不規則な出口では半分も拾えません
     (DEBUG_CLOCK_BLOCK_MS のコメント。誤報を出さないことを優先した)。
  ⚠️ 測る数が足りない区切り(画面を消して止めている間など、Chrome が見張りの間隔を間引いた時)は、判断に使いません。
     1分より長く続いたら、基準を取り直します(その間に2つの時計が少しずれても、止まりと間違えないため)。

あわせて、音の出口の状態が変わった時(statechange)・音の出口のエラー(error)・音の出力機器が変わった時
(devicechange。イヤホンをつないだ・外れた)も1行出します(v314)。止まった瞬間の前後に何があったかを見るためです。

    ⚠️ 音の出口が止まりました : 約 260ms(18:02:13 ごろ)/ 画面 visible / 聞こえている曲 1(…)/ ゆとり 大きめ(…)
    ⚠️ 音の出口の止まり(この1分のまとめ): ほかに 止まり 3回(計 280ms)・進みすぎ 0回 / 画面 hidden

⚠️ 記録するだけで、再生には何も影響しません。原因が分かったら、この節ごと消してよい
   (CLAUDE.md の「本番リリース前に削除するもの」に登録済み。このファイルごと消す時も一緒に消える)。
*/

// 何秒動いたら「止まった/進みすぎた」の候補にするか(v316 から同じ値)。上の端の揺れは、束 0.1秒の素直な出口で 0.01秒 くらい
// (不規則な出口だと 0.02〜0.04秒 揺れるので、2区切りで確かめる)
const DEBUG_CLOCK_JUMP_SEC = 0.05;

// 小さな動きに付いていく割合(1区切りで、食い違いの1割だけ基準を寄せる。2つの時計の水晶のずれ = 1時間 0.1〜0.4秒 に付いていく)
const DEBUG_CLOCK_FOLLOW = 0.1;

// 測る間隔(ms)。0.20〜0.28秒でばらつかせ、のこぎりのいろいろな所を測る(v318)
const DEBUG_CLOCK_TICK_MIN_MS    = 200;
const DEBUG_CLOCK_TICK_SPREAD_MS = 80;

/*
1つの区切りの長さ(ms)。8秒で約33回測る(v318)。
区切りの長さ・上から何番目・何区切りで確かめるかは、sandbox/test-output-watch-v318-tune.html で作り物の音の時計に
流して比べて決めた(2026-12-06):8秒・3番目・2区切りなら、Bluetooth のような不規則な出口(束 0.1秒・0.2秒)で10時間流して
誤報 0回・0.1秒と 0.26秒の止まりは 20回中 20回 拾う(遅れは最大 24秒)。5秒にすると、束 0.2秒の不規則な出口で1時間に約2回の誤報が出た。
⚠️ 0.06秒くらいの小さな止まりは、不規則な出口では半分も拾えない(上の端の揺れと同じくらいの大きさのため)。
*/
const DEBUG_CLOCK_BLOCK_MS = 8000;

// 区切りの中で測れた数がこれより少なければ、その区切りは判断に使わない(Chrome が間隔を1秒おきに間引くと 8回。v318)
const DEBUG_CLOCK_BLOCK_MIN_SAMPLES = 20;

// 上の端に使うのは、区切りの中で上から何番目の値か(v318)
const DEBUG_CLOCK_TOP_RANK = 3;

// 何区切り続けて動いたままなら本物とするか(見つけた区切り + 次の区切り。v318)
const DEBUG_CLOCK_CONFIRM_BLOCKS = 2;

// 音の出口を起こした直後・作った直後に、基準を取るだけにする区切りの数(起こした時の揺れを、止まりと間違えないため。v318)
const DEBUG_CLOCK_SETTLE_BLOCKS = 2;

// 判断に使えない区切りがこれより長く続いたら、基準を取り直す(ms。v318)
const DEBUG_CLOCK_INVALID_RESET_MS = 60000;

// 1行出したら、次に1行出すまで最低これだけあける(1分)。v316
const DEBUG_OUTPUT_LINE_GAP_MS = 60000;

// ページを開いてからの合計(「様子」の行に出す)と、まだ書いていない分(1分のまとめに出す)。v316(揺れの数は v318)
const debugOutputTotals  = { stallCount: 0, stallMs: 0, fastCount: 0, fastMs: 0, wobbleCount: 0 };
let   debugOutputPending = { stallCount: 0, stallMs: 0, fastCount: 0, fastMs: 0 };

// 最後に1行出した時刻(指の時計 ms)。null = まだ出していない。v316
let debugOutputLastLineMs = null;

// statechange・error の耳を付けた AudioContext(同じ物に2回付けないため)
let debugWatchedAudioCtx = null;

/*
見張りの中身(v318)。区切りの途中の測った値と、基準・確かめ中の候補を1つの入れ物に持ちます。
下の createDebugClockState / addDebugClockSample / judgeDebugClockBlock は、外のもの(音の出口・画面)を読まず
入れ物と引数だけで決まるので、試験ページから作り物の時計で1時間ぶんを一瞬で確かめられます
(sandbox/test-output-watch-v318.html)。
*/
let debugClockState = null;

/*
(v328)測った時の様子(画面・聞こえている曲・ゆとり)の控え [{ perfMs, text }]。
止まりの1行が出るのは止まってから 8〜24秒後なので、その時の様子を書くと「画面を消していた間の止まり」なのに
「画面 visible」と出ることがありました(v318 の実機)。止まった頃の様子を書くために、直前の DEBUG_MOMENT_KEEP_MS を控えます。
*/
let debugClockMoments = [];

const DEBUG_MOMENT_KEEP_MS = 60000;

/**
 * 見張りの入れ物を、まっさら(基準なし)で作ります(v318)。
 *
 * @return {Object}
 *     blockStartMs   … いまの区切りを始めた指の時計(ms)。null = 次に測った時から始める
 *     samples        … いまの区切りで測った値 [{perfMs, offsetSec}]
 *     prevSamples    … 1つ前の区切りの値(止まった時刻の見込みを探すため)
 *     baseSec        … 比べる基準(上の端の ずれ。秒)。null = まだ無い
 *     settleLeft     … あと何区切り、基準を取るだけにするか
 *     pending        … 確かめ中の候補(null = 無い)。{ oldBaseSec, dir(−1 止まり / +1 進みすぎ), shifts(区切りごとの動き), atPerfMs, context }
 *     invalidSinceMs … 判断に使えない区切りが続き始めた時刻(ms)。null = 続いていない
 */
function createDebugClockState(){

    return {
        blockStartMs: null,
        samples: [],
        prevSamples: [],
        baseSec: null,
        settleLeft: DEBUG_CLOCK_SETTLE_BLOCKS,
        pending: null,
        invalidSinceMs: null
    };

}

/**
 * 測った ずれ を1つ入れ、区切りが終わったら判断します(v318)。
 *
 * @param  {Object} state     - createDebugClockState の入れ物
 * @param  {number} perfMs    - 測った時の指の時計(ms)
 * @param  {number} offsetSec - ずれ = currentTime − perfMs ÷ 1000(秒)
 * @return {Object|null} 区切りの判断(judgeDebugClockBlock の答え)。区切りの途中・判断に使えない区切りは null
 */
function addDebugClockSample(state,perfMs,offsetSec){

    if(state.blockStartMs === null){ state.blockStartMs = perfMs; }

    state.samples.push({ perfMs: perfMs, offsetSec: offsetSec });

    if(perfMs - state.blockStartMs < DEBUG_CLOCK_BLOCK_MS){ return null; }

    // 区切りが終わった。次に測った値から、新しい区切りを始める
    const samples = state.samples;

    state.samples = [];
    state.blockStartMs = null;

    /*
    測れた数が足りない区切り(Chrome が見張りの間隔を間引いた時)は、判断に使いません。
    のこぎりの同じ所ばかり測ってしまい、上の端が分からないためです。
    長く続いたら(1分より長い)、その間に2つの時計が少しずれていても止まりと間違えないよう、基準を取り直します。
    */
    if(samples.length < DEBUG_CLOCK_BLOCK_MIN_SAMPLES){

        if(state.invalidSinceMs === null){ state.invalidSinceMs = samples[0].perfMs; }

        if(perfMs - state.invalidSinceMs > DEBUG_CLOCK_INVALID_RESET_MS){ resetDebugClockState(state); }

        state.prevSamples = [];

        return null;

    }

    state.invalidSinceMs = null;

    const answer = judgeDebugClockBlock(state,samples);

    state.prevSamples = samples;

    return answer;

}

/**
 * 1つの区切りの上の端を、基準と比べて判断します(v318)。
 *
 * @param  {Object} state   - createDebugClockState の入れ物(基準・候補を書き換えます)
 * @param  {Array}  samples - この区切りで測った値
 * @return {Object|null}
 *     null                                   … ふつう(小さな動きなら基準を少し寄せた・基準を取っただけ)
 *     { type:"pending" }                     … 0.05秒 以上動いた。次の区切りで確かめる(呼ぶ側が、止まった頃の画面などを pending.context に書く)
 *     { type:"wobble" }                      … 確かめたら戻っていた(揺れ。数えるだけ)
 *     { type:"jump", jumpSec, atPerfMs, context } … 動いたまま戻らなかった(本物)。jumpSec(確かめた区切りの動きの平均)は
 *                                                マイナス = 止まり・プラス = 進みすぎ
 */
function judgeDebugClockBlock(state,samples){

    const topSec = pickDebugClockTop(samples);

    // 起こした直後・作った直後は、基準を取るだけ
    if(state.settleLeft > 0){

        state.settleLeft--;
        state.baseSec = topSec;
        state.pending = null;

        return null;

    }

    const pending = state.pending;

    if(pending){

        const shiftSec = topSec - pending.oldBaseSec;

        /*
        戻っていた(動いた分の半分より基準の近くへ戻った)・逆へ動いた → 揺れ。数えるだけで、行は出さない。
        逆へ大きく動いた時は、その値を新しい基準にする(次の区切りから、そこと比べる)。
        */
        const returned = Math.abs(shiftSec) < DEBUG_CLOCK_JUMP_SEC / 2;
        const flipped  = !returned && Math.sign(shiftSec) !== pending.dir;

        if(returned || flipped){

            state.pending = null;
            state.baseSec = flipped ? topSec : pending.oldBaseSec;

            return { type: "wobble" };

        }

        pending.shifts.push(shiftSec);

        if(pending.shifts.length >= DEBUG_CLOCK_CONFIRM_BLOCKS){

            /*
            確かめた区切りの動きの平均が 0.05秒 に届かなければ、揺れとする。
            束が大きく(0.2秒)不規則な出口では、上の端そのものが 0.03〜0.04秒 揺れることがあり、
            「1つ目は 0.05秒、2つ目は 0.03秒」のような揺れを本物と間違えないため(試験 A4 で見つけた)。
            */
            const averageSec = pending.shifts.reduce(function(sum,s){ return sum + s; },0) / pending.shifts.length;

            state.pending = null;

            if(Math.abs(averageSec) < DEBUG_CLOCK_JUMP_SEC){

                state.baseSec = pending.oldBaseSec;

                return { type: "wobble" };

            }

            state.baseSec = topSec;

            return { type: "jump", jumpSec: averageSec, atPerfMs: pending.atPerfMs, context: pending.context };

        }

        return null;

    }

    const diffSec = topSec - state.baseSec;

    if(Math.abs(diffSec) >= DEBUG_CLOCK_JUMP_SEC){

        const dir = Math.sign(diffSec);

        state.pending = {
            oldBaseSec: state.baseSec,
            dir: dir,
            shifts: [diffSec],
            atPerfMs: findDebugClockShiftAt(state.prevSamples,samples,state.baseSec,topSec,dir),
            context: ""
        };

        return { type: "pending" };

    }

    // 小さな動き(2つの時計の水晶のずれ)には、少しずつ付いていく
    state.baseSec += diffSec * DEBUG_CLOCK_FOLLOW;

    return null;

}

/**
 * 区切りの上の端(上から DEBUG_CLOCK_TOP_RANK 番目の ずれ)を返します(v318)。
 *
 * slice() で写しを作ってから並べるのは、元の並び(測った順)を崩さないためです。
 * sort の (a,b) => b − a は「大きい順」。
 */
function pickDebugClockTop(samples){

    const sorted = samples.map(function(s){ return s.offsetSec; }).slice().sort(function(a,b){ return b - a; });

    return sorted[Math.min(DEBUG_CLOCK_TOP_RANK,sorted.length) - 1];

}

/**
 * 止まった(進みすぎた)時刻の見込みを返します(v318)。
 *
 * 1つ前の区切りと、いまの区切りの値を時刻の順に並べ、「まだ前の基準の側にいた」最後の値の時刻を返します。
 * のこぎりの揺れがあるので、1〜2秒の幅のある見込みです(行には「ごろ」と書く)。
 *
 * @return {number} 指の時計(ms)
 */
function findDebugClockShiftAt(prevSamples,samples,oldBaseSec,newTopSec,dir){

    const all = prevSamples.concat(samples);
    const midSec = (oldBaseSec + newTopSec) / 2;

    for(let i = all.length - 1; i >= 0; i--){

        const onOldSide = (dir < 0) ? all[i].offsetSec >= midSec : all[i].offsetSec <= midSec;

        if(onOldSide){ return all[i].perfMs; }

    }

    return all[0].perfMs;

}

/**
 * 入れ物を、基準なしの状態に戻します(音の出口を休ませた時・判断に使えない区切りが長く続いた時。v318)。
 */
function resetDebugClockState(state){

    const fresh = createDebugClockState();

    Object.keys(fresh).forEach(function(key){ state[key] = fresh[key]; });

}

/**
 * 指の時計(ms)を、画面に出す時刻「18:02:13」にします(v318)。
 */
function formatDebugClockAt(perfMs){

    const date = new Date(Date.now() - (performance.now() - perfMs));

    function two(n){ return String(n).padStart(2,"0"); }

    return two(date.getHours()) + ":" + two(date.getMinutes()) + ":" + two(date.getSeconds());

}

/**
 * 止まり・進みすぎを1つ数え、書いてよければ1行出します(v316。v318 で、止まった時刻の見込みと、その頃の様子を足した)。
 *
 * 前に1行出してから1分たっていなければ、まとめ用に数えるだけにします。
 *
 * @param {number} jumpSec - マイナス = 止まり・プラス = 進みすぎ(秒)
 * @param {number} nowMs   - いまの指の時計(ms)
 * @param {string} atText  - 止まった時刻の見込み(「18:02:13」)
 * @param {string} context - 止まった頃の画面・聞こえている曲・ゆとり
 */
function recordDebugOutputJump(jumpSec,nowMs,atText,context){

    const ms = Math.round(Math.abs(jumpSec) * 1000);
    const isStall = jumpSec < 0;

    if(isStall){ debugOutputTotals.stallCount++; debugOutputTotals.stallMs += ms; }
    else{ debugOutputTotals.fastCount++; debugOutputTotals.fastMs += ms; }

    if(debugOutputLastLineMs === null || nowMs - debugOutputLastLineMs >= DEBUG_OUTPUT_LINE_GAP_MS){

        debugOutputLastLineMs = nowMs;

        logDebugEvent(
            "⚠️ 音の出口が" + (isStall ? "止まりました" : "進みすぎました") + " : 約 " + ms + "ms" +
            "(" + atText + " ごろ)" + context
        );

        return;

    }

    if(isStall){ debugOutputPending.stallCount++; debugOutputPending.stallMs += ms; }
    else{ debugOutputPending.fastCount++; debugOutputPending.fastMs += ms; }

}

/**
 * 数えるだけにしていた分を、1分たったら「この1分のまとめ」として1行出します(v316)。
 *
 * @param {number} nowMs - いまの指の時計(ms)
 */
function flushDebugOutputPending(nowMs){

    const pending = debugOutputPending;

    if(pending.stallCount + pending.fastCount === 0){ return; }

    if(debugOutputLastLineMs !== null && nowMs - debugOutputLastLineMs < DEBUG_OUTPUT_LINE_GAP_MS){ return; }

    debugOutputLastLineMs = nowMs;
    debugOutputPending = { stallCount: 0, stallMs: 0, fastCount: 0, fastMs: 0 };

    logDebugEvent(
        "⚠️ 音の出口の止まり(この1分のまとめ): ほかに 止まり " + pending.stallCount + "回(計 " + pending.stallMs + "ms)" +
        "・進みすぎ " + pending.fastCount + "回(計 " + pending.fastMs + "ms)" +
        " / 画面 " + document.visibilityState
    );

}

/**
 * 約0.24秒おきに音の時計の ずれ を1回測り、区切りが終わっていたら判断します(v318)。
 *
 * 測るのは、音の出口が動いている間(state が "running")だけ。休ませている間は入れ物をまっさらに戻し、
 * 起こした後は DEBUG_CLOCK_SETTLE_BLOCKS 区切りぶん基準を取るだけにします。
 * 最後に、次に測る時刻を 0.20〜0.28秒後に予約します(setTimeout をつなぐ形。間隔をばらつかせるため setInterval は使わない)。
 */
function tickDebugClockWatch(){

    try{

        if(typeof deckAudioCtx !== "undefined" && deckAudioCtx){

            if(!debugClockState){ debugClockState = createDebugClockState(); }

            if(deckAudioCtx.state !== "running"){

                resetDebugClockState(debugClockState);

                // (v328)音の出口が休んでいる = 止めている間。区間の実測も、ここで1つ閉じる
                tickDebugSegment(performance.now(),null);

            }else{

                // 2つの時計を続けて読む(間に何も挟まないので、同じ瞬間とみなせる)
                const perfMs = performance.now();
                const offsetSec = deckAudioCtx.currentTime - perfMs / 1000;

                const answer = addDebugClockSample(debugClockState,perfMs,offsetSec);

                noteDebugMoment(perfMs);

                if(answer){ handleDebugClockAnswer(answer,perfMs); }

                // (v328)みんなの拍からのずれ(上の「区間の実測」の節)。測った2つの時計の差を、そのまま使い回す
                tickDebugSegment(perfMs,offsetSec);

            }

        }

    }catch(error){

        console.error("音の出口の止まりの見張りでエラー :",error.name,error.message);

    }

    setTimeout(tickDebugClockWatch,DEBUG_CLOCK_TICK_MIN_MS + Math.random() * DEBUG_CLOCK_TICK_SPREAD_MS);

}

/**
 * いまの様子を控えます(v328。上の debugClockMoments)。約0.24秒おきに呼ばれます。
 */
function noteDebugMoment(perfMs){

    debugClockMoments.push({
        perfMs: perfMs,
        text: " / 画面 " + document.visibilityState + " / " + describeDebugAudibleDecks() + " / " + describeDebugOutputRoom()
    });

    while(perfMs - debugClockMoments[0].perfMs > DEBUG_MOMENT_KEEP_MS){ debugClockMoments.shift(); }

}

/**
 * その時刻に近い様子の文字を返します(v328)。控えが無ければ空の文字。
 *
 * @param  {number} perfMs - 止まった時刻の見込み(指の時計 ms)
 * @return {string}
 */
function findDebugMomentText(perfMs){

    let best = null;

    debugClockMoments.forEach(function(moment){

        if(best === null || Math.abs(moment.perfMs - perfMs) < Math.abs(best.perfMs - perfMs)){ best = moment; }

    });

    return best ? best.text : "";

}

/**
 * 区切りの判断を受けて、数えたり1行出したりします(v318)。
 *
 * @param {Object} answer - judgeDebugClockBlock の答え
 * @param {number} nowMs  - いまの指の時計(ms)
 */
function handleDebugClockAnswer(answer,nowMs){

    if(answer.type === "pending"){

        // 止まった頃の様子を控えておく(1行が出るのは、次の区切りで確かめた後なので)。
        // v327 までは「見つけた時」の様子だった(v328 で、上の控えから止まった頃のものを探す形に)
        debugClockState.pending.context = findDebugMomentText(debugClockState.pending.atPerfMs);

        return;

    }

    if(answer.type === "wobble"){

        debugOutputTotals.wobbleCount++;

        return;

    }

    if(answer.type === "jump"){

        recordDebugOutputJump(answer.jumpSec,nowMs,formatDebugClockAt(answer.atPerfMs),answer.context);

    }

}

/**
 * 「様子」の行(logDebugNow)に足す、止まり・進みすぎの合計(v316。v318 で「揺れ」を足した)。
 *
 * 揺れ … 0.05秒 以上動いたが、次の区切りで戻っていたもの(行は出していない。多ければ、見張りの物差しが揺れている印)
 *
 * @return {string} 例「出口の止まり 2回(160ms)・進みすぎ 0回(0ms)・揺れ 3回」
 */
function describeDebugOutputTotals(){

    return "出口の止まり " + debugOutputTotals.stallCount + "回(" + debugOutputTotals.stallMs + "ms)" +
           "・進みすぎ " + debugOutputTotals.fastCount + "回(" + debugOutputTotals.fastMs + "ms)" +
           "・揺れ " + debugOutputTotals.wobbleCount + "回";

}

// 見張りを始めます(音の出口ができるまでは、測らずに次を予約するだけ)。v318
tickDebugClockWatch();

/**
 * 音の出口(AudioContext)に、状態の変化とエラーの耳を付けます(v314)。
 * 音の出口は最初の曲を鳴らす時に作られるので、1秒おきの見張りの中で「できていたら付ける」形にしています。
 */
function watchDebugAudioContext(){

    if(debugWatchedAudioCtx === deckAudioCtx){ return; }

    debugWatchedAudioCtx = deckAudioCtx;

    /*
    (v329)出口が動き出した時を控えます(★実測の「出口が動き出してから」。上の「区間の実測」の後の v329 の節)。
    この耳は、出口を作ってから1秒以内に付くので、作った時は「つまずきの合計 0 から」として控えます
    (Chrome の合計は作った時から数えている。作った直後のつまずきも漏らさないため)。
    */
    noteDebugOutputStart("作った時",true);

    deckAudioCtx.addEventListener("statechange",function(){

        logDebugEvent("音の出口の状態 : " + deckAudioCtx.state + " / 画面 " + document.visibilityState);

        // (v329)休んでいた出口が起きた(running に戻った)時
        if(deckAudioCtx.state === "running"){ noteDebugOutputStart("起こした時",false); }

    });

    // 音の出口のエラー(出力機器の不具合など)。この知らせを出さない Chrome では、何も起きないだけ
    deckAudioCtx.addEventListener("error",function(event){
        const error = event && event.error;
        logDebugEvent("⚠️ 音の出口のエラー : " + (error ? error.name + " " + error.message : "(中身なし)") + " / 画面 " + document.visibilityState);
    });

}

/*
音の出力機器が変わった時(イヤホンをつないだ・外れた・Bluetooth が切れた)。
navigator.mediaDevices が無い端末では何もしません。
*/
if(navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === "function"){

    navigator.mediaDevices.addEventListener("devicechange",function(){
        logDebugEvent("🎧 音の出力機器が変わりました(devicechange) / 画面 " + document.visibilityState);
    });

}

/*
1秒おきに、つまずきが増えていないかを見ます。

setInterval の 1000 は「1秒ごと」。画面を消している間も、音を鳴らしているページの
1秒おきの見張りは止められません(v327 までの心拍の10秒おきも、画面を消したまま出続けていた)。
*/
setInterval(function(){

    if(typeof deckAudioCtx === "undefined" || !deckAudioCtx){ return; }

    /*
    (v314)音の出口の状態の変化・エラーの耳。(v316)音の出口の止まりの「この1分のまとめ」(上の節)。
    つまずきの数より先に見ます(つまずきの数が読めない Chrome でも、こちらは動くように)。
    v314 の「音の時計が止まりました」(1秒の進み方の比べ方。0.2秒より大きい時だけ)は、v316 で置き換えた。
    (v318)止まりそのものの見張りは、この1秒おきではなく、約0.24秒おきの tickDebugClockWatch に移した。
    */
    watchDebugAudioContext();
    flushDebugOutputPending(performance.now());

    const stats = readDebugPlaybackStats();

    if(!stats){

        if(!debugPlaybackStatsMissingLogged){

            debugPlaybackStatsMissingLogged = true;

            logDebugEvent("音の出口のつまずき : この Chrome では数えられません(AudioContext.playbackStats が無い。Chrome 156 から)");

        }

        return;

    }

    const last = debugUnderrunLast;

    debugUnderrunLast = stats;

    // 初めて読んだ時は、比べる相手がいないので控えるだけ
    if(!last){ return; }

    if(stats.events <= last.events){ return; }

    logDebugEvent(
        "⚠️ 音の出口がつまずきました : +" + (stats.events - last.events) + "回・+" +
        Math.round((stats.durationSec - last.durationSec) * 1000) + "ms" +
        "(合計 " + stats.events + "回・" + Math.round(stats.durationSec * 1000) + "ms)" +
        " / 画面 " + document.visibilityState +
        " / " + describeDebugAudibleDecks()
    );

},1000);
