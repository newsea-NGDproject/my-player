/*
======================================================================
 【開発用・調査専用】debug-log.js ── 画面ロック中に音楽が止まる
 不具合を調査するための一時的なログ記録

----------------------------------------------------------------------

【このファイルの役割】

 竹弘の報告(2026-08-22): スマホの電源ボタンを1回押して画面ロック
 (時計やカレンダーが出る節電状態)にすると、曲が何曲か鳴った後に
 完全に止まる。これまでに試した対策(Media Session API・alertの撤去・
 バッテリー制限の変更)はどれも効果が無かった。

 このアプリには既にc014.html末尾に「開発用デバッグログパネル」
 (console.log/console.errorを横取りして画面に表示する仕組み、左上の
 🐛アイコン)があるので、**そのパネルの中身を増やすだけ**にする。

 【v130の失敗、v131で作り直した経緯】
 最初は自分専用の別パネルを新設したが、既存パネルとHTMLのID
 (id="debug-log-panel")が重複し、画面が壊れてしまった(竹弘の報告)。
 既存のパネルがすでに console.log を横取りして表示してくれるので、
 このファイルは logDebugEvent() から console.log を呼ぶだけの
 薄い作りに直した。新しい画面は増やさない。

----------------------------------------------------------------------

【何を記録しているか】

 竹弘が何も操作していないのに音楽が止まるので、アプリ自身のコード
 より「ブラウザ/OSが裏で何をしたか」を疑っている。そこで、

   ・visibilitychange … 画面が見えなくなった/見えるようになった瞬間
   ・pagehide / pageshow … ページが裏に回った/戻ってきた瞬間
   ・freeze / resume … Chromeが明示的にページを凍結/復帰させた瞬間
     (Chrome 68+ の専用イベント。これが記録されていれば「ブラウザが
      意図的に止めた」ことの動かぬ証拠になる)
   ・audio要素の play/pause/ended/stalled/waiting/suspend/abort/error
     (v199から、デッキA・Bの**両方**を記録。下のコメント参照)

 を記録する。あわせて js/player.js と js/queue.js にも、この
 logDebugEvent() を呼ぶ行を数か所だけ足してある(権限確認・
 play()呼び出しの前後など)。

 localStorageにも同じ内容を残しているのは保険です。万が一ページが
 完全に再読み込みされて既存パネルの表示が消えてしまっても、
 「止まる直前に何が起きていたか」の記録自体は端末に残ります。

----------------------------------------------------------------------

【★本番リリース前に必ず削除すること★】

 これは調査専用の一時的な機能です。原因が判明したら、次のすべてを
 削除してください(CLAUDE.mdの「本番リリース前に削除するもの」に
 登録済み)。

   ・このファイル(js/debug-log.js)
   ・c014.html内の対応するscriptタグ
   ・sw.jsのASSETSへの登録
   ・js/player.js・js/queue.jsに足した logDebugEvent(...) の行

 ※ console.log/console.errorを横取りする既存の「開発用デバッグログ
   パネル」自体は、このファイルより前からある別物なので触らないこと。
======================================================================
*/


// ==========================================================
// ログを書き残す
// ==========================================================

const DEBUG_LOG_KEY = "norirun_debug_log";

// 増えすぎてlocalStorageを圧迫しないよう、直近300行だけ残します
const DEBUG_LOG_MAX = 300;

/**
 * 出来事を記録します。
 *
 * 既存の「開発用デバッグログパネル」がconsole.logを横取りして
 * 画面に表示してくれるので、ここではconsole.logを呼ぶだけです。
 * あわせてlocalStorageにも同じ内容を保険として残します。
 *
 * js/player.js・js/queue.js からも呼ばれます。
 *
 * @param {string} message - 記録したい内容
 */
function logDebugEvent(message){

    /*
    時刻を付けています(v133で追加)。前回、既存パネル(console.log
    横取り)にはタイムスタンプが出ず、イベントの前後関係を追うのに
    苦労したための改善です。
    */
    const timestamp = formatDebugTimestamp();

    console.log("[調査ログ " + timestamp + "] " + message);

    try{

        const stored = localStorage.getItem(DEBUG_LOG_KEY);
        const lines = stored ? JSON.parse(stored) : [];

        lines.push(timestamp + " | " + message);

        // 古い行から間引きます(shiftは配列の先頭を1つ取り除く命令です)
        while(lines.length > DEBUG_LOG_MAX){
            lines.shift();
        }

        localStorage.setItem(DEBUG_LOG_KEY,JSON.stringify(lines));

    }
    catch(error){

        // 記録自体の失敗で再生を止めては本末転倒なので、ここは黙って諦めます
        console.error("デバッグログの記録に失敗 :",error.name,error.message);

    }

}

/**
 * 「時:分:秒.ミリ秒」の形で、今の時刻の文字列を返します。
 *
 * ミリ秒まで出しているのは、複数のイベントが起きた前後関係を
 * 細かく追うためです。
 */
function formatDebugTimestamp(){

    const now = new Date();

    function pad(value,length){
        return String(value).padStart(length || 2,"0");
    }

    return pad(now.getHours()) + ":" +
           pad(now.getMinutes()) + ":" +
           pad(now.getSeconds()) + "." +
           pad(now.getMilliseconds(),3);

}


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

/**
 * そのデッキが今、音程維持(WSOLA)を回しているかを返します(v200)。
 *
 * ------------------------------------------------------------
 * 【何を見るためのものか】
 *
 * 音程維持(preservesPitch)は、再生速度を変えても声の高さを
 * 変えないための仕組みです。とても重い計算(WSOLA)なので、
 * **聞こえていない音のためには切る**ようにしてあります。
 *
 *     入 … 計算を回している(耳に届く音。正しい)
 *     切 … 計算を止めている(音量0で聞こえない音。軽い)
 *
 * v200で「接続が終わって音量0になった先行曲」も切るようにしました。
 * ここが狙いどおり動いているかを、心拍ログで見られるようにします。
 *
 * ------------------------------------------------------------
 * 【読み方 ―― 竹弘へ】
 *
 * 🕺ノリノリRunで曲が繋がった後、**裏デッキが「音程維持=切」に
 * なっていれば成功**です。接続の直後は先行曲もまだ聞こえているので
 * 「入」のままで、フェードが終わった数秒後に「切」へ変わります。
 *
 *     繋いだ直後      裏デッキB … 音程維持=入   ← まだ聞こえている
 *     8秒くらい後     裏デッキB … 音程維持=切   ← ★これが出れば成功
 *
 * ⚠️ 主役のデッキは**いつでも「入」**でなければいけません。
 *    主役が「切」になっていたら、その曲は声が甲高く(または低く)
 *    鳴っているはずです。その時はログを見せてください。
 *
 * ⚠️ メインメニューでは曲を繋がないので、裏デッキはずっと
 *    「入」のままです(何も載っていないデッキなので、これで正常)。
 *
 * @param  {HTMLAudioElement} deck - 調べたいデッキ
 * @return {string} "入" または "切"
 */
function getDebugPitchState(deck){

    /*
    preservesPitch は、古いブラウザでは webkitPreservesPitch という
    別の名前で用意されていました。どちらかが false なら「切」と
    見なします(js/deck.js は両方に同じ値を入れています)。
    */
    const preserve = (deck.preservesPitch !== false)
                  && (deck.webkitPreservesPitch !== false);

    /*
    (v313)新しい伸び縮み(v312。js/stretch.js)を使っている時は、どのデッキも音程維持を切り、
    音の高さは部品が戻しています。その時は「切」ではなく「部品」と出します
    (上の「主役が切なら甲高い」の心配は、部品を使っている間は当てはまらないため)。
    */
    if(!preserve && typeof isDeckStretchOn === "function" && isDeckStretchOn()){ return "部品"; }

    return preserve ? "入" : "切";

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
// 定期的に再生状態を記録する(心拍ログ)
// ==========================================================
/*
竹弘の報告(2026-08-22):「ログだと最後の行で再生開始と出ているのに、
実際は鳴っていない」

これは重要な手がかりです。audioPlayer.play() は成功した(エラーが
出ていない)のに、実際の音は出ていない、という状態を意味します。
play/pause/endedなどの「変化した瞬間」のイベントだけでは、
この食い違いを捉えられません。

そこで10秒おきに、今の状態をまるごと記録します。

    currentTime   … 今何秒目を再生していることになっているか。
                    これが時間とともに進んでいれば「ブラウザの中では
                    ちゃんと再生が進んでいる」ことになり、鳴らない原因は
                    もっと下(OS側の音声出力)にあると分かります。
                    逆に増えていなければ、再生そのものが止まっています。
    paused        … 一時停止中かどうか
    muted         … ミュート状態かどうか(意図せずミュートされていないか)
    volume        … 音量(0になっていないか)
    readyState    … データがどこまで読み込めているか(0〜4の数値)
    networkState  … データの取得状況(0〜3の数値)
    visibilityState … 画面がロック中かどうか(同時に見比べるため)
*/
setInterval(function(){

    /*
    v199で、**裏のデッキの様子**も同じ行の後ろに足しました。

    曲を繋いでいる最中は、2曲が同時に鳴っています。主役だけを見ていると
    「交代した後の先行曲(=裏)が、最後まで鳴りきらずに止まって
    いないか」が分かりません。

        paused=true になっている    … 裏で止まっている
        currentTime が進んでいない  … 止まっている(または読み込み待ち)

    getIdleDeck() は js/deck.js にある「主役ではない方を返す」関数です。
    ⚠️ メインメニューでは交代が起きないので、裏はずっと
       「paused=true / currentTime=0.00」のままです(これは正常)。
    */
    const idleDeck = getIdleDeck();

    logDebugEvent(
        "心拍: デッキ" + getDebugDeckName(audioPlayer) +
        " currentTime=" + audioPlayer.currentTime.toFixed(2) +
        " paused=" + audioPlayer.paused +
        " muted=" + audioPlayer.muted +
        " volume=" + audioPlayer.volume +
        " readyState=" + audioPlayer.readyState +
        " networkState=" + audioPlayer.networkState +
        " 音程維持=" + getDebugPitchState(audioPlayer) +
        " visibility=" + document.visibilityState +
        " / 裏デッキ" + getDebugDeckName(idleDeck) +
        " currentTime=" + idleDeck.currentTime.toFixed(2) +
        " paused=" + idleDeck.paused +
        " 音程維持=" + getDebugPitchState(idleDeck) +
        /*
        v247:寝ずの番(レイヤー5。js/keep-awake.js)の様子も後ろに足します
        (止めている間に、聞こえない曲が本当に進んでいるか・音の出口が起きているかを
        見るため)。js/keep-awake.js が無い時は何も足しません。
        */
        (typeof describeKeepAwakeForLog === "function" ? " / " + describeKeepAwakeForLog() : "") +
        /*
        (v313)音の出口の様子(下の「音の出口のつまずき」の節)。音量回路がまだ無い時は何も足しません。
        */
        describeDebugAudioOutput()
    );

},10000);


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
画面が見えているかを一緒に書きます。心拍の行の後ろにも、合計と「音の時計」(10秒の間に
AudioContext の時計が何秒進んだか。つまずいた後に取り戻そうとすると、ずれが出る)を足します。

    ⚠️ 音の出口がつまずきました : +3回・+42ms(合計 5回・61ms)/ 画面 hidden / 聞こえている曲 2(…)

⚠️ 記録するだけで、再生には何も影響しません。原因が分かって直したら、この節ごと消してよい
   (CLAUDE.md の「本番リリース前に削除するもの」に登録済み。このファイルごと消す時も一緒に消える)。
*/

// 前の1秒の時点の、つまずきの合計(回数・秒)。null = まだ一度も読んでいない
let debugUnderrunLast = null;

// 「この Chrome では数えられません」を1回だけ出すための印
let debugPlaybackStatsMissingLogged = false;

// 前の心拍の時点の、AudioContext の時計と指の時計(performance.now)
let debugHeartbeatClock = null;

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
 * 心拍の行の後ろに足す、音の出口の様子(v313)。
 *
 *     / 音の時計 10.00秒(指の時計 10.00秒)/ つまずき 合計 5回(61ms)
 *
 * @return {string} 音量回路がまだ無い時は ""
 */
function describeDebugAudioOutput(){

    if(typeof deckAudioCtx === "undefined" || !deckAudioCtx){ return ""; }

    const now  = { ctxSec: deckAudioCtx.currentTime, perfMs: performance.now() };
    const last = debugHeartbeatClock;

    debugHeartbeatClock = now;

    let text = "";

    // 前の心拍からの、AudioContext の時計と指の時計の進み方。ふつうは同じ(10.00秒 と 10.00秒)
    if(last){
        text += " / 音の時計 " + (now.ctxSec - last.ctxSec).toFixed(2) + "秒" +
                "(指の時計 " + ((now.perfMs - last.perfMs) / 1000).toFixed(2) + "秒)";
    }

    const stats = readDebugPlaybackStats();

    if(stats){
        text += " / つまずき 合計 " + stats.events + "回(" + Math.round(stats.durationSec * 1000) + "ms)";
    }

    // (v316)音の出口の止まり・進みすぎの合計(ページを開いてから。見張りの節の describeDebugOutputTotals)
    text += " / " + describeDebugOutputTotals();

    // (v314)音の出口のゆとり(🐛 のスイッチ)と、Chrome が実際に用意している量
    text += " / " + describeDebugOutputRoom();

    return text;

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
// 【開発用調査ログ】(v314・v316)音の出口の止まりの見張り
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

(v316)竹弘の GO(2026-12-06「その作りでv316お願いします」)で、比べ方を替えました:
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
     数えるだけにして、1分たったら「この1分のまとめ」を1行。乱れが続いても1分に1行まで。合計は心拍の行の後ろに足す(行は増えない)。
  ⚠️ 音の出口を休ませている間(竹弘が止めた時など。state が "running" でない)は見ません。起こした直後の2回
     (DEBUG_OUTPUT_SETTLE_POLLS)も、出口が落ち着くまで基準を取るだけにします(起こした時の揺れを、止まりと間違えないため)。
  ⚠️ スマホが深く眠って指の時計だけが止まる端末では「進みすぎ」と出ることがあります(「Chrome・Android の決まり」8)。

あわせて、音の出口の状態が変わった時(statechange)・音の出口のエラー(error)・音の出力機器が変わった時
(devicechange。イヤホンをつないだ・外れた)も1行出します(v314)。止まった瞬間の前後に何があったかを見るためです。

    ⚠️ 音の出口が止まりました : 約 120ms / 画面 visible / 聞こえている曲 1(…)/ ゆとり 大きめ(…)
    ⚠️ 音の出口の止まり(この1分のまとめ): ほかに 止まり 3回(計 280ms)・進みすぎ 0回 / 画面 hidden

⚠️ 記録するだけで、再生には何も影響しません。原因が分かったら、この節ごと消してよい
   (CLAUDE.md の「本番リリース前に削除するもの」に登録済み。このファイルごと消す時も一緒に消える)。
*/

// 何秒動いたら書くか(v316)。ずれ の揺れは数ms なので、0.05秒あれば「本当に止まった」と言える
const DEBUG_OUTPUT_JUMP_SEC = 0.05;

// 小さな動きに付いていく割合(1回の見張りで、食い違いの1割だけ基準を寄せる)。v316
const DEBUG_OUTPUT_FOLLOW = 0.1;

// 1行出したら、次に1行出すまで最低これだけあける(1分)。v316
const DEBUG_OUTPUT_LINE_GAP_MS = 60000;

// 音の出口を起こした直後、基準を取るだけにする見張りの回数。v316
const DEBUG_OUTPUT_SETTLE_POLLS = 2;

// 比べる基準の ずれ(秒)。null = まだ無い(音の出口が止まっていた・作ったばかり)。v316
let debugOutputBaseSec = null;

// あと何回、基準を取るだけにするか。v316
let debugOutputSettleLeft = DEBUG_OUTPUT_SETTLE_POLLS;

// ページを開いてからの合計(心拍の行に出す)と、まだ書いていない分(1分のまとめに出す)。v316
const debugOutputTotals  = { stallCount: 0, stallMs: 0, fastCount: 0, fastMs: 0 };
let   debugOutputPending = { stallCount: 0, stallMs: 0, fastCount: 0, fastMs: 0 };

// 最後に1行出した時刻(指の時計 ms)。null = まだ出していない。v316
let debugOutputLastLineMs = null;

// 「この Chrome では見張れません」を1回だけ出すための印。v316
let debugOutputTimestampMissingLogged = false;

// statechange・error の耳を付けた AudioContext(同じ物に2回付けないため)
let debugWatchedAudioCtx = null;

/**
 * いま耳(出口)に出ている音の ずれ(秒)を読みます(v316)。
 *
 * getOutputTimestamp は Chrome 57 から。まだ音が出始めていない時は performanceTime が 0 なので読めない扱い。
 *
 * @return {number|null} ずれ = contextTime − performanceTime ÷ 1000。読めない時は null
 */
function readDebugOutputOffsetSec(){

    if(typeof deckAudioCtx.getOutputTimestamp !== "function"){

        if(!debugOutputTimestampMissingLogged){
            debugOutputTimestampMissingLogged = true;
            logDebugEvent("音の出口の止まりの見張り : この Chrome では見張れません(AudioContext.getOutputTimestamp が無い)");
        }

        return null;

    }

    const stamp = deckAudioCtx.getOutputTimestamp();

    if(!stamp || !(stamp.performanceTime > 0)){ return null; }

    return stamp.contextTime - stamp.performanceTime / 1000;

}

/**
 * 基準と比べて、止まった・進みすぎたかを調べます(v316)。
 *
 * 小さな動きなら基準を少しだけ寄せ、DEBUG_OUTPUT_JUMP_SEC より動いていたら、その大きさを返して基準を取り直します。
 * 外のものを読まない(引数だけで決まる)ので、試験ページから作り物の数で確かめられます。
 *
 * @param  {number|null} baseSec   - 基準の ずれ(秒)。null なら、いまの値を基準にするだけ
 * @param  {number}      offsetSec - いまの ずれ(秒)
 * @return {{jumpSec:number, nextBaseSec:number}} jumpSec が 0 でなければ、マイナス = 止まり・プラス = 進みすぎ
 */
function findDebugOutputJump(baseSec,offsetSec){

    if(baseSec === null){ return { jumpSec: 0, nextBaseSec: offsetSec }; }

    const diffSec = offsetSec - baseSec;

    if(Math.abs(diffSec) < DEBUG_OUTPUT_JUMP_SEC){
        return { jumpSec: 0, nextBaseSec: baseSec + diffSec * DEBUG_OUTPUT_FOLLOW };
    }

    return { jumpSec: diffSec, nextBaseSec: offsetSec };

}

/**
 * 止まり・進みすぎを1つ数え、書いてよければ1行出します(v316)。
 *
 * 前に1行出してから1分たっていなければ、まとめ用に数えるだけにします。
 *
 * @param {number} jumpSec - マイナス = 止まり・プラス = 進みすぎ(秒)
 * @param {number} nowMs   - いまの指の時計(ms)
 */
function recordDebugOutputJump(jumpSec,nowMs){

    const ms = Math.round(Math.abs(jumpSec) * 1000);
    const isStall = jumpSec < 0;

    if(isStall){ debugOutputTotals.stallCount++; debugOutputTotals.stallMs += ms; }
    else{ debugOutputTotals.fastCount++; debugOutputTotals.fastMs += ms; }

    if(debugOutputLastLineMs === null || nowMs - debugOutputLastLineMs >= DEBUG_OUTPUT_LINE_GAP_MS){

        debugOutputLastLineMs = nowMs;

        logDebugEvent(
            "⚠️ 音の出口が" + (isStall ? "止まりました" : "進みすぎました") + " : 約 " + ms + "ms" +
            " / 画面 " + document.visibilityState +
            " / " + describeDebugAudibleDecks() +
            " / " + describeDebugOutputRoom()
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
 * 1秒おきの見張りの中で、音の出口の止まりを見ます(v316)。
 */
function watchDebugOutputClock(){

    const nowMs = performance.now();

    if(deckAudioCtx.state !== "running"){

        // 休ませている間は見ない。起こした後は、落ち着くまで基準を取るだけにする
        debugOutputBaseSec = null;
        debugOutputSettleLeft = DEBUG_OUTPUT_SETTLE_POLLS;

    }else{

        const offsetSec = readDebugOutputOffsetSec();

        if(offsetSec !== null){

            if(debugOutputSettleLeft > 0){

                debugOutputSettleLeft--;
                debugOutputBaseSec = offsetSec;

            }else{

                const result = findDebugOutputJump(debugOutputBaseSec,offsetSec);

                debugOutputBaseSec = result.nextBaseSec;

                if(result.jumpSec !== 0){ recordDebugOutputJump(result.jumpSec,nowMs); }

            }

        }

    }

    flushDebugOutputPending(nowMs);

}

/**
 * 心拍の行の後ろに足す、止まり・進みすぎの合計(v316)。
 *
 * @return {string} 例「出口の止まり 2回(160ms)・進みすぎ 0回(0ms)」
 */
function describeDebugOutputTotals(){

    return "出口の止まり " + debugOutputTotals.stallCount + "回(" + debugOutputTotals.stallMs + "ms)" +
           "・進みすぎ " + debugOutputTotals.fastCount + "回(" + debugOutputTotals.fastMs + "ms)";

}

/**
 * 音の出口(AudioContext)に、状態の変化とエラーの耳を付けます(v314)。
 * 音の出口は最初の曲を鳴らす時に作られるので、1秒おきの見張りの中で「できていたら付ける」形にしています。
 */
function watchDebugAudioContext(){

    if(debugWatchedAudioCtx === deckAudioCtx){ return; }

    debugWatchedAudioCtx = deckAudioCtx;

    deckAudioCtx.addEventListener("statechange",function(){
        logDebugEvent("音の出口の状態 : " + deckAudioCtx.state + " / 画面 " + document.visibilityState);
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
1秒おきの見張りは止められません(心拍の10秒おきが、画面を消しても出続けているのと同じ)。
*/
setInterval(function(){

    if(typeof deckAudioCtx === "undefined" || !deckAudioCtx){ return; }

    /*
    (v314)音の出口の状態の変化・エラーの耳。(v316)音の出口の止まりの見張り(上の節)。
    つまずきの数より先に見ます(つまずきの数が読めない Chrome でも、こちらは動くように)。
    v314 の「音の時計が止まりました」(1秒の進み方の比べ方。0.2秒より大きい時だけ)は、v316 でこちらに置き換えた。
    */
    watchDebugAudioContext();
    watchDebugOutputClock();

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
