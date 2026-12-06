/* ======================================================================
   js/stretch.js ── 新しい伸び縮み(Signalsmith Stretch)を、デッキの音の通り道にはさむ係(v312。追加4)

   経緯 → CLAUDE.md の「追加4」(✅ 2026-12-06 段1)・試聴は sandbox/stretch/listen.html
   部品 → lib/signalsmith-stretch.js(MIT。npm signalsmith-stretch 1.3.2 の Web 版を1文字も変えずに。
          ライセンス全文は lib/signalsmith-stretch-LICENSE.md・docs/licenses.md)

   ----------------------------------------------------------------------
   【何をする係か】

   曲の速さを変える時、v311 までは Chrome の「音程維持」(preservesPitch。中身は WSOLA)に任せていました。
   WSOLA は 1.0倍の近くで周期的な雑音が出て、遅くするとにじみます(CLAUDE.md「Chrome・Android の決まり」14)。

   v312 からは、こう鳴らします:

       <audio> は音程維持を切って速さを変える(リサンプラー = テープを速く回す。音の高さも一緒に上がる)
         → 上がった(下がった)音の高さだけを、この部品で −12 × log2(速さ) 半音 戻す

   竹弘の試聴(2026-12-06):「劇的な改善でびっくりです」「標準の方が1段音がよいです」。
   XPERIA でも、2曲を重ねている間で芯1つの約 11%(試聴ページの「重さを測る」)。

   ⚠️ 曲の進む速さ(テンポ・currentTime)は今までと1ミリも変わりません。変わるのは「音の作り方」だけです
      (音程維持は時間の進み方に影響しない。v176 で実証済み)。接続・アシスト・同期モードの拍の計算はそのまま。

   ----------------------------------------------------------------------
   【音の通り道】(js/deck.js の ensureDeckAudioGraph が作った回路に、この係が1つずつはさむ)

       deckAudioA ─> MediaElementSource ─> 音量つまみ ─>【部品A】─┐
                                                                    ├─> 全体の音量つまみ ─> スピーカー
       deckAudioB ─> MediaElementSource ─> 音量つまみ ─>【部品B】─┘          ↑
                                         ノリノリアシストのカチッ(部品を通らない)┘

   ⚠️ 部品は「音量つまみの後ろ」に置きます。クロスフェード・助走の音量0・🎬 の無音明けなど、
      デッキの音量つまみへの予約は <audio> の時刻のまま効き、音全体がそのまま遅れて出るだけになります。
      だから接続のしくみ(js/connect.js)は触らずに済みました。

   ----------------------------------------------------------------------
   【遅れ:0.15秒、いつも同じ】

   部品は音を 120ms の窓で調べるので、通った音は 0.15秒(DECK_STRETCH_CONFIG の設定で 150ms)遅れて出ます。
   どの速さでも同じ(試験で ±0.5ms 以内)なので、曲に合わせて鳴らすものを、同じだけ後ろへずらせば済みます。
   ずらす量は getDeckStretchLatencySec() の1か所から取ります(部品を使っていない時は 0)。

       ノリノリアシストのカチッ   … js/metronome.js の予約の式に足す
       同期モードのスタート・再開 … js/sync.js で「Bluetooth の遅れ + この遅れ」だけ早く鳴らし始める
       同期モードの再開の音出し   … js/sync.js の raiseSyncResume で、全体の音量を上げるのもこの分遅らせる
                                     (部品の中には0.15秒前の音=頭出しする前の音が残っているため)
       ノリ注入・拍合わせのピッ   … 部品を通らないので、そのまま

   ⚠️ ちょうど 1.0倍の時も部品は通します(0 半音)。部品を外すと遅れが 0 になり、2枚のデッキで遅れが
      食い違って接続がずれるためです。遅れは起動している間、いつも同じにしておきます。

   ----------------------------------------------------------------------
   【用意の流れ】

     1. 最初に音の回路を作った時(js/deck.js の ensureDeckAudioGraph = 最初のタップ)に、部品を2つ用意し始める
        (startDeckStretch。XPERIA で約0.13秒)
     2. 用意できたら、2枚のデッキがどちらも止まっている時に、音の通り道へつなぐ(tryWireDeckStretch)
        ⚠️ 鳴っている途中ではつながない。つないだ瞬間に音が0.15秒途切れて、遅れが途中から変わるため。
           鳴っていたら、止まった時(pause・ended)につなぐ
     3. 最初の曲を鳴らす時は、用意ができるまで待つ(js/player.js の playTrack → waitDeckStretchReady。
        竹弘 OK 2026-12-06「最初の1回だけ、鳴り出しを少し待たせてよい」)。最大 DECK_STRETCH_WAIT_MAX_MS

   用意できなかった時(この端末で AudioWorklet・WebAssembly が使えない・メモリが足りない など)は、
   今までどおり Chrome の音程維持で鳴らします(v311 と同じ動き)。🐛 に理由を1行出します。

   【開発用のスイッチ】🐛 のパネルの「新しい伸び縮み」(c014.html の🐛のブロック)で「使わない」にすると、
   次の起動から今までどおりの鳴らし方になります(竹弘 OK 2026-12-06。実際に走って何かあった時に、すぐ戻せるように)。
   ⚠️ 本番リリース前に、スイッチ(🐛のブロック)と、下の isDeckStretchTurnedOff を消す(CLAUDE.md「本番リリース前に削除するもの」)

   ----------------------------------------------------------------------
   【部品の決まり(lib/signalsmith-stretch.js を読んで分かったこと)】
   ・SignalsmithStretch(音の作業台) は、部品の中身(AudioWorklet。WebAssembly は js の中に文字で入っている)を
     読み込み、準備ができたら AudioWorkletNode(Web Audio の部品の1つ)を返す。await で待つ
   ・node.configure({...}) … 設定。⚠️ 前の設定に「足し算」で上書きするので、毎回すべての項目を渡す
   ・node.start() … 動かし始める(これを呼ばないと、入ってきた音を捨てて無音を出す)
   ・node.schedule({ semitones, output }) … 「output の時刻から、音の高さを semitones 半音変える」
   ・node.latency() … 遅れ(秒)
   ・⚠️ 部品は一度作ると、つなぎを外しても裏で計算し続ける(部品の process() がいつも true を返す作り)。
      なので、起動している間は2つだけ作って使い回す。音の出口を休ませている間(v238)は、計算も止まる
====================================================================== */

/*
部品の設定(竹弘が試聴で選んだ「標準・計算を分ける」。2026-12-06)。
  blockMs    : 音を調べる窓の長さ。標準 120ms(軽い設定は 100ms。竹弘「標準の方が1段音がよい」)
  intervalMs : 窓をずらす間隔。標準 30ms(窓の 1/4)
  splitComputation : 重い計算を小分けにする(1回の音の処理に重い計算が固まると、スマホで音が途切れやすいため)。
                     遅れは 120ms → 150ms になる
⚠️ preset も書いているのは、部品の configure が「足し算」で上書きするため(上の【部品の決まり】)。
   blockMs が 0 でない時は blockMs・intervalMs が使われ、preset は使われない
*/
const DECK_STRETCH_CONFIG = { preset:"default", blockMs:120, intervalMs:30, splitComputation:true };

// 最初の曲を鳴らす時に、部品の用意を待つ長さの上限(ミリ秒)。XPERIA で約0.13秒なので、十分に長め
const DECK_STRETCH_WAIT_MAX_MS = 1500;

// 🐛 のスイッチの控え(localStorage の名前)。"1" なら「使わない」。c014.html の🐛のブロックと同じ名前にすること
const DECK_STRETCH_OFF_KEY = "norirun_stretch_off";

/*
いまの状態。
  "idle"    … まだ何もしていない(音の回路がまだ無い)
  "off"     … 🐛 のスイッチで「使わない」
  "loading" … 部品を用意している
  "ready"   … 用意できた。デッキが止まるのを待って、つなぐ
  "on"      … つないだ。音程維持を切って、部品で音の高さを戻している
  "failed"  … 用意できなかった(今までどおり Chrome の音程維持)
*/
let deckStretchState = "idle";

// デッキ → そのデッキの部品(Map の使い方は js/deck.js の deckObjectUrls の説明と同じ)
const deckStretchNodes = new Map();

// デッキ → 最後に部品へ伝えた半音(同じ値を何度も送らないため。定規を動かすたびに呼ばれるので)
const deckStretchSemitones = new Map();

// 部品の遅れ(秒)。つないだ後だけ使う(getDeckStretchLatencySec)
let deckStretchLatencySec = 0;

// 用意の約束(Promise)。最初の曲を鳴らす時に、これが終わるのを待つ
let deckStretchReadyPromise = null;

// 「鳴っている間はつながない」を🐛に出したか(1回だけ出すため)
let deckStretchWaitLogged = false;

/**
 * 🐛 のスイッチで「使わない」にしてあるかを返します(開発用)。
 *
 * localStorage は、アプリを閉じても残る小さな帳面です。開けない端末(設定で止められている等)では
 * エラーになるので、その時は「使う」として扱います。
 *
 * @return {boolean} true = 使わない
 */
function isDeckStretchTurnedOff(){

    try{
        return localStorage.getItem(DECK_STRETCH_OFF_KEY) === "1";
    }
    catch(error){
        return false;
    }

}

/**
 * 部品の用意を始めます(js/deck.js の ensureDeckAudioGraph が、音の回路を作った直後に1回だけ呼ぶ)。
 *
 * 用意そのものは裏で進みます(この関数はすぐ戻る)。終わったら tryWireDeckStretch でつなぎます。
 */
function startDeckStretch(){

    if(deckStretchState !== "idle"){ return; }

    if(isDeckStretchTurnedOff()){

        deckStretchState = "off";

        console.log("新しい伸び縮み : 🐛 のスイッチで「使わない」になっています。今までどおり Chrome の音程維持で鳴らします");

        return;

    }

    /*
    使えるかを先に確かめます。
      SignalsmithStretch … lib/signalsmith-stretch.js が読めたか
      audioWorklet       … この端末の Web Audio が AudioWorklet(自前の部品)を使えるか
      WebAssembly        … 部品の計算の中身(WASM)を動かせるか
    typeof は、まだ無い名前でもエラーにならず "undefined" を返す命令です。
    */
    const reasons = [];

    if(typeof SignalsmithStretch !== "function"){ reasons.push("部品のファイルを読めていない"); }
    if(!deckAudioCtx){ reasons.push("音の回路が無い"); }
    else if(!deckAudioCtx.audioWorklet){ reasons.push("AudioWorklet が使えない"); }
    if(typeof WebAssembly !== "object"){ reasons.push("WebAssembly が使えない"); }

    if(reasons.length > 0){

        deckStretchState = "failed";

        console.warn("新しい伸び縮み : この端末では使えません(" + reasons.join("・") + ")。今までどおり Chrome の音程維持で鳴らします");

        return;

    }

    deckStretchState = "loading";

    /*
    止まった時(pause・ended)につなげるよう、2枚のデッキに受け口を付けておきます。
    ⚠️ bindDeckEvent(js/deck.js)は使いません。あちらは「主役でないデッキの知らせは聞き流す」関所があり、
       裏のデッキが止まった知らせを捨ててしまうためです(CLAUDE.md「bindDeckEvent の関所」)。
    つないだ後は tryWireDeckStretch がすぐ戻るので、付けたままにしておきます。
    */
    [deckAudioA,deckAudioB].forEach(function(deck){

        deck.addEventListener("pause",tryWireDeckStretch);
        deck.addEventListener("ended",tryWireDeckStretch);

    });

    deckStretchReadyPromise = loadDeckStretchNodes(performance.now());

}

/**
 * 部品を2つ(デッキA・B の分)用意します。startDeckStretch から1回だけ呼ばれます。
 *
 * async(アシンク)は「途中で await(待つ)を使う関数」の印です。await は「その約束(Promise)が終わるまで、
 * この関数の続きを待たせる」命令で、待っている間もアプリのほかの処理は動き続けます。
 *
 * @param {number} startMs - 用意を始めた時刻(🐛 にかかった時間を出すため)
 * @return {Promise} 用意が終わったら(失敗しても)終わる約束
 */
async function loadDeckStretchNodes(startMs){

    try{

        for(const deck of [deckAudioA,deckAudioB]){

            const node = await SignalsmithStretch(deckAudioCtx);

            await node.configure(DECK_STRETCH_CONFIG);

            await node.start();

            deckStretchNodes.set(deck,node);

        }

        deckStretchLatencySec = await deckStretchNodes.get(deckAudioA).latency();

        deckStretchState = "ready";

        console.log(
            "新しい伸び縮み : 用意しました(" + Math.round(performance.now() - startMs) + "ms)",
            "/ 標準・計算を分ける / 遅れ " + Math.round(deckStretchLatencySec * 1000) + "ms"
        );

        tryWireDeckStretch();

    }
    catch(error){

        deckStretchNodes.clear();

        deckStretchState = "failed";

        console.warn(
            "新しい伸び縮み : 用意できませんでした(" + (error && error.name) + " : " + (error && error.message) + ")。",
            "今までどおり Chrome の音程維持で鳴らします"
        );

    }

}

/**
 * 用意できた部品を、デッキの音の通り道へつなぎます。
 *
 * ⚠️ 2枚のデッキがどちらも止まっている時だけつなぎます(上の【用意の流れ】2.)。
 *    鳴っていたら何もせずに戻り、デッキが止まった時(pause・ended の受け口)にもう一度呼ばれます。
 *    2枚を必ず同時につなぐのは、片方だけ遅れると、繋いだ瞬間に2曲が0.15秒ずれるためです
 *    (CLAUDE.md「デッキに当てる時は両方」)。
 */
function tryWireDeckStretch(){

    if(deckStretchState !== "ready"){ return; }

    if(!deckAudioA.paused || !deckAudioB.paused){

        if(!deckStretchWaitLogged){

            deckStretchWaitLogged = true;

            console.log("新しい伸び縮み : 曲が鳴っている間はつなぎません(止まった時につなぎます)");

        }

        return;

    }

    const output = getDeckOutput();

    [deckAudioA,deckAudioB].forEach(function(deck){

        const gain = deckGains.get(deck);
        const node = deckStretchNodes.get(deck);

        /*
        音量つまみ → 全体の音量つまみ、の線を外して、
        音量つまみ → 部品 → 全体の音量つまみ、につなぎ直します。
        disconnect() は、その部品から出ている線を全部外す命令です(音量つまみから出ている線は1本だけ)。
        */
        gain.disconnect();
        gain.connect(node);
        node.connect(output);

    });

    deckStretchState = "on";

    /*
    つないだので、2枚とも音程維持を切って、部品に「何半音戻すか」を伝えます
    (js/deck.js の applyDeckPreservesPitch → decideDeckPreservesPitch が、"on" を見て切る)。
    速さはそのデッキに今当たっている値で見ます。
    */
    [deckAudioA,deckAudioB].forEach(function(deck){

        applyDeckPreservesPitch(deck,deck.playbackRate);

    });

    console.log("新しい伸び縮み : デッキA・B の音の通り道につなぎました(音程維持を切って、音の高さだけを部品で戻します)");

}

/**
 * 最初の曲を鳴らす前に、部品の用意を待ちます(js/player.js の playTrack が、play() の直前に呼ぶ)。
 *
 * 用意している途中("loading")の時だけ待ちます。それ以外(もう用意できた・使わない・失敗した)は、すぐ終わります。
 * DECK_STRETCH_WAIT_MAX_MS を過ぎても終わらない時は待つのをやめ、今までどおりの鳴らし方で鳴らし始めます
 * (用意できたら、曲が止まった時につなぎます)。
 *
 * @return {Promise} 待ち終わったら終わる約束
 */
function waitDeckStretchReady(){

    if(deckStretchState !== "loading" || !deckStretchReadyPromise){ return Promise.resolve(); }

    let timerId = null;

    const timeout = new Promise(function(resolve){

        timerId = setTimeout(function(){

            console.warn(
                "新しい伸び縮み : 用意が " + DECK_STRETCH_WAIT_MAX_MS + "ms で間に合わなかったので、",
                "先に今までの鳴らし方で鳴らします(曲が止まった時につなぎます)"
            );

            resolve();

        },DECK_STRETCH_WAIT_MAX_MS);

    });

    const ready = deckStretchReadyPromise.then(function(){ clearTimeout(timerId); });

    // Promise.race は「渡した約束のうち、先に終わった方で終わる」約束を作る命令です
    return Promise.race([ready,timeout]);

}

/**
 * 部品を使って鳴らしているか(つないだ後か)を返します。
 *
 * js/deck.js の decideDeckPreservesPitch が、音程維持を切るかを決める時に見ます。
 *
 * @return {boolean}
 */
function isDeckStretchOn(){

    return deckStretchState === "on";

}

/**
 * 部品の遅れ(秒)を返します。部品を使っていない時は 0 です。
 *
 * 曲に合わせて鳴らすもの(カチッ・同期モードの送り出し)は、必ずここから遅れを取ること
 * (上の【遅れ:0.15秒、いつも同じ】)。
 *
 * @return {number}
 */
function getDeckStretchLatencySec(){

    return (deckStretchState === "on") ? deckStretchLatencySec : 0;

}

/**
 * そのデッキの部品に、「この速さで鳴らすので、音の高さを何半音戻すか」を伝えます。
 *
 * js/deck.js の applyDeckPreservesPitch(速さを当てる所は全部ここを通る。v311 でまとめた)から呼ばれます。
 *
 *     戻す半音 = −12 × log2(速さ)
 *       1.05倍 → −0.845 半音(1.05倍で上がった分だけ下げる)/ 0.728倍 → +5.49 半音 / 2倍 → −12 半音(1オクターブ)
 *
 * ⚠️ 効かせる時刻は「今 + 遅れ」です。部品の中には遅れの分だけ前の音が入っているので、速さを変えた瞬間の音に
 *    ちょうど新しい戻し方が当たるように、その分先の時刻を指定します(試聴ページで確かめた形)。
 *
 * @param {HTMLAudioElement} deck - 対象のデッキ
 * @param {number}           rate - このデッキに当てる速さ
 */
function setDeckStretchRate(deck,rate){

    if(deckStretchState !== "on"){ return; }

    const node = deckStretchNodes.get(deck);

    if(!node || !isFinite(rate) || rate <= 0){ return; }

    // Math.log2(x) は「2 を何乗すると x になるか」を返す命令です
    const semitones = -12 * Math.log2(rate);

    const last = deckStretchSemitones.get(deck);

    if(last !== undefined && Math.abs(last - semitones) < 0.000001){ return; }

    deckStretchSemitones.set(deck,semitones);

    node.schedule({ semitones:semitones, output:deckAudioCtx.currentTime + deckStretchLatencySec });

}

/**
 * いまの状態を、🐛 に出す短い文字にします(起動の記録・心拍のログ用)。
 *
 * @return {string}
 */
function describeDeckStretch(){

    const names = {
        idle   :"まだ(最初の曲を鳴らす時に用意)",
        off    :"使わない(🐛 のスイッチ)",
        loading:"用意しています",
        ready  :"用意できた(曲が止まったらつなぐ)",
        on     :"使っている(遅れ " + Math.round(deckStretchLatencySec * 1000) + "ms)",
        failed :"使えない(今までどおり Chrome の音程維持)"
    };

    return names[deckStretchState] || deckStretchState;

}
