/*
======================================================================
 setup.js ── 初期設定(マイ・ピッチ設定 / Musicフォルダ登録)

----------------------------------------------------------------------

【このファイルの役割】

 起動時に1回だけ通る初期設定の処理です。

   ① マイ・ピッチ設定 … 定規をスワイプしてBPMを決める
   ② 起動設定         … Musicフォルダを登録する

 もともと c012.html の中に書かれていたものを、そのまま持ってきました。

 【v145で追加】①のマイ・ピッチ設定は、メインメニュー上半分エリア9の
 「マイピッチ設定」ボタンからも開けるようになりました。**同じ画面を
 使い回し**、開き方によって文言2か所と「設定」ボタンの行き先だけを
 差し替えます。担当は下の方にある openMyPitchSetting() 一式です。

----------------------------------------------------------------------

【なぜメインメニューと同じページにまとめたのか(v77)】

 ブラウザは、ユーザーが選んだフォルダへのアクセス権限を
 「原則そのページを開いている間だけ」有効にします。
 別のページへ移動した瞬間に、せっかく取った許可が消えることがあります。

 実際、初期設定でMusicフォルダを選んだ直後にメインメニューへ移動したら、
 着いた時には権限が切れている現象が実機で起きました
 (ログに「Musicフォルダの権限がありません : prompt」)。

 そこで竹弘の発案により、初期設定とメインメニューを同じ1枚のページに
 まとめ、「画面を切り替えるだけでページは移動しない」作りにしました。
 移動しなければ、取った許可は失われません。

----------------------------------------------------------------------

【全体を (function(){ ... })() で囲んでいる理由】

 この書き方は IIFE(即時実行関数)と呼ばれ、「この中で作った変数や
 関数を、外から見えないようにする」ためのものです。

 c014の他のJSファイルは、変数を全員で共有する昔ながらの書き方を
 しています。そこへ c012 のコードをそのまま持ち込むと、
 同じ名前がぶつかって動かなくなる恐れがありました。実際、
 openNoriRunDB という同じ名前の関数が db.js にもあります
 (しかも中身が少し違う)。

 IIFEで囲めば、中の名前は一切外に漏れないので、名前がぶつかる心配が
 ありません。おかげで c012 のコードを書き換えずにそのまま運べました。

 外から呼びたいものだけ、最後に window.○○ の形で公開しています。

----------------------------------------------------------------------

【c012から変えた点(全部で5つだけ)】

 ① openNoriRunDB() を削除し、db.js のものを使うようにした。
    db.js 側に「DBの棚を作る処理」を移してあります。

 ② 画面が完成したあとの location.href("c014.html"へ移動) を
    showMainMenu() の呼び出しに変えた。これが今回の目的そのもので、
    ページを移動せず画面だけ切り替えます。

 ③ 初期設定画面を表示する処理を足した。以前はc012を開けば
    そのまま見えていましたが、今は同じページにメインメニューも
    同居しているため、どちらを見せるか指定する必要があります。

 ④ 定規の描画ループを止める仕組みを足した(stopRuler)。
    以前はページ移動で自然に止まりましたが、同じページに留まる
    ようになったため、止めないと裏で回り続けてしまいます。

 ⑤ 音を止める処理を足した(同じくstopRuler)。理由は④と同じです。

 それ以外の計算・描画・デザインは1文字も変えていません。
======================================================================
*/

(function(){

/**
 * ノリRun Ver.9 - STEP 1-A Final Source
 * (C) 2026 Takehiro & つよぽん
 */

const state = {
    bpm: 170,
    targetBpm: 170,
    minBpm: 100,
    maxBpm: 250,
    unitW: 20,
    isDragging: false,
    lastX: 0,
    audioCtx: null,
    clickBuffer: null,
    nextTickTime: 0,
    isPlaying: false
};

// 起動設定画面のモード
// first : 初回
// again : 2回目以降
let folderSetupMode = "first";

/*
【v77で追加】定規の絵を描き続けてよいかどうかの札です。

render() は requestAnimationFrame で自分自身を呼び続ける作りなので、
放っておくと永久に回り続けます。以前は初期設定が終わると別ページへ
移動していたため自然に止まりましたが、同じページに留まるように
なったので、自分で止める必要が出てきました。

止めないと、メインメニューで曲を並び替えている裏で、見えていない
定規の絵を描き続けることになり、動作が重くなります。
*/
let rulerActive = false;

const canvas = document.getElementById('ruler-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const numDisp = document.getElementById('pitch-number');
const labelDisp = document.getElementById('pitch-label');

// --- 1. Audioエンジン (click.wav連動) ---
async function setupAudio() {
    if (state.audioCtx) return;
    state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    try {
        const res = await fetch('click.wav');
        const buf = await res.arrayBuffer();
        state.clickBuffer = await state.audioCtx.decodeAudioData(buf);
    } catch (e) { console.error("click.wavが見つかりません"); }
}

function scheduler() {
    if (!state.isPlaying) return;
    while (state.nextTickTime < state.audioCtx.currentTime + 0.1) {
        playClick(state.nextTickTime);
        state.nextTickTime += 60.0 / state.bpm;
    }
    requestAnimationFrame(scheduler);
}

function playClick(time) {
    if (!state.clickBuffer) return;
    const s = state.audioCtx.createBufferSource();
    s.buffer = state.clickBuffer;
    s.connect(state.audioCtx.destination);
    s.start(time);
}

// --- 2. ヌルヌル描画ロジック ---
function render() {

    // 【v77で追加】止める札が出ていたら、ここで描画ループを終える
    if (!rulerActive) return;

    if (!state.isDragging) {
        state.bpm += (state.targetBpm - state.bpm) * 0.25; // 吸い付き補完
    } else {
        state.bpm = state.targetBpm;
    }

    const w = canvas.width;
    const h = canvas.height;
    const centerX = w / 2;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#3a3a3c';
    ctx.lineWidth = 1;
    ctx.font = 'bold 20px sans-serif';//目盛り数字サイズ
    ctx.textAlign = 'center';

    const start = Math.floor(state.bpm - (centerX / state.unitW)) - 1;
    const end = Math.ceil(state.bpm + (centerX / state.unitW)) + 1;

    for (let i = start; i <= end; i++) {
        if (i < state.minBpm || i > state.maxBpm) continue;
        const x = centerX + (i - state.bpm) * state.unitW;

        ctx.beginPath();
        ctx.moveTo(x, 0);
        if (i % 10 === 0) {
            ctx.lineWidth = 2;
            ctx.lineTo(x, 45);
            ctx.fillStyle = '#1c1c1e';
            ctx.fillText(i, x, 65);
        } else if (i % 5 === 0) {
            ctx.lineWidth = 1.5;
            ctx.lineTo(x, 30);
        } else {
            ctx.lineWidth = 1;
            ctx.lineTo(x, 15);
        }
        ctx.stroke();
    }

    updateLabel();
    requestAnimationFrame(render);
}

function updateLabel() {
    const b = Math.round(state.bpm);
    numDisp.innerText = b;

    /*
    境目の数字(120 / 135 / 200)は js/config.js の PACE_STEPS に
    まとめました(v193)。

    【なぜ移したか】
    v193で「再生ピッチ」にも同じ絵文字を出すことになり、この判定が
    必要な場所が2か所になったためです。同じ数字を2か所に書くと、
    片方だけ直す事故が必ず起きます。
    ⚠️ 見た目も動きも、今までとまったく同じです。
    */
    const pace = getPaceStep(b);

    labelDisp.innerText = pace.emoji + " " + pace.label;
}

// --- 3. 操作制御 ---
function handleStart(x) {
    if (!state.audioCtx) {
        setupAudio().then(() => {
            state.isPlaying = true;
            state.nextTickTime = state.audioCtx.currentTime;
            scheduler();
        });
    } else {

        /*
        【v145で修正】2回目以降に開いた時、メトロノームを鳴らし直します。

        【何が起きていたか】
        画面を閉じる時に呼ぶ stopRuler() は state.isPlaying を false に
        します。scheduler() は先頭で「isPlaying が false なら return」と
        しており、しかも requestAnimationFrame で自分自身を呼び続ける
        作りなので、**一度 false になるとカチカチを鳴らすループそのものが
        止まって、二度と復活しません。**

        以前はここが suspend の解除(resume)しかしていませんでした。
        初期設定は起動時に1回通るだけで、閉じた後に戻ってくることが
        無かったため、これで足りていたのです。

        v145でメインメニューから何度でも開けるようになったため、
        「音の出口(audioCtx)を開け直す」だけでなく「鳴らす係
        (scheduler)を動かし直す」必要が出てきました。

        2つの if を分けているのは、前からある resume の動きを
        変えないためです。上の if だけなら以前とまったく同じ動作で、
        下の if は「ループが止まっている時だけ」動きます。
        */

        if (state.audioCtx.state === 'suspended') {
            state.audioCtx.resume();
        }

        if (!state.isPlaying) {
            state.isPlaying = true;
            state.nextTickTime = state.audioCtx.currentTime;
            scheduler();
        }

    }
    state.isDragging = true;
    state.lastX = x;
}

function handleMove(x) {
    if (!state.isDragging) return;
    const deltaX = x - state.lastX;
    state.targetBpm -= deltaX / state.unitW;
    if (state.targetBpm < state.minBpm) state.targetBpm = state.minBpm;
    if (state.targetBpm > state.maxBpm) state.targetBpm = state.maxBpm;
    state.lastX = x;
}

function handleEnd() {
    state.isDragging = false;
    state.targetBpm = Math.round(state.targetBpm);
}

canvas.addEventListener('touchstart', e => { e.preventDefault(); handleStart(e.touches[0].clientX); }, {passive: false});
window.addEventListener('touchmove', e => { handleMove(e.touches[0].clientX); }, {passive: false});
window.addEventListener('touchend', handleEnd);

canvas.addEventListener('mousedown', e => handleStart(e.clientX));
window.addEventListener('mousemove', e => handleMove(e.clientX));
window.addEventListener('mouseup', handleEnd);

/*
【v77で追加】
定規の描画と音を止めます。

初期設定を終えてメインメニューへ移る時に呼びます。
以前はページを移動していたので何もしなくても止まりましたが、
同じページに留まるようになったため、明示的に止める必要があります。

audioCtx は close() ではなく suspend() にしています。
close() すると二度と使えなくなりますが、suspend() なら
「一時停止」なので、将来メニューの「設定」からマイ・ピッチを
変更する画面を作った時にそのまま使い回せます。
*/
function stopRuler() {

    rulerActive = false;
    state.isPlaying = false;

    if (state.audioCtx && state.audioCtx.state === 'running') {
        state.audioCtx.suspend();
    }

}

/*
【v77で追加】
初期設定画面を表示し、メインメニューを隠します。

同じページに2つの画面が同居しているため、どちらを見せるかを
ここで切り替えます。
*/
function showSetupWrapper() {

    document.getElementById("setup-screen").style.display = "block";
    document.getElementById("app").style.display = "none";

}

// --- 4. 保存 & 完了フラグ ---
async function saveAndNext() {

    state.isPlaying = false;

    try {

        const db = await openNoriRunDB();

        const tx = db.transaction("settings", "readwrite");
        const store = tx.objectStore("settings");

        store.put(Math.round(state.bpm), "my_pitch");
        store.put(true, "init_completed");
        store.put(0.8, "volume");
        store.put(0, "latency");
        store.put("registered_at_desc", "main_sort_order");
        store.put("", "current_playlist_id");

        tx.oncomplete = function () {

            db.close();

            showFolderSetupScreen();

        };

        tx.onerror = function () {

            db.close();

            alert("初期設定の保存に失敗しました。");

        };

    } catch (error) {

        alert(error);

    }

}

document.getElementById('save-btn').onclick = saveAndNext;
document.getElementById("folder-btn").onclick = handleFolderSetupButton;

// (v302)許可が戻らない時の「Musicフォルダを再設定」(v304 で「フォルダを選び直す」から名前を変えた)。
// 許可の答えが返らない時("resetup")と、requestSavedMusicFolderPermissionAndNext がうまくいかなかった時だけ出る
document.getElementById("folder-repick-btn").onclick = repickMusicFolderAndNext;


// ==========================================================
// マイピッチ設定(メインメニューから開く / v145)
// ==========================================================
/*
上半分エリア9の「マイピッチ設定」ボタンから、この初期設定画面を
もう一度開くための処理です。

【なぜ新しい画面を作らないのか(竹弘の指示)】

    「これは、既存の初期設定画面と機能は同じもの。
      このノリRunが、他のプレイヤーとはちょっと違うプレイヤーだと
      いうことを感じ取ってもらうため、わざと初期設定に入れたもの
      なので、機能や使用用途は同じなのです。
      文言が合わない所だけ変更して使いまわしでok」

同じ画面を2つ作ると、片方だけ直して食い違う事故が必ず起きます。
1つの画面を使い回し、**開き方によって変わるのは文言2か所と
「設定」ボタンの行き先だけ**にしています。

    見出し     「ノリRun 初期設定」 → 「マイピッチ設定」
    注意書き   「(※メニュー画面から後で変更できます)」 → 消す
               (メニューから開いたのだから、案内する必要がない)
    設定ボタン saveAndNext(初期設定の続きへ) → saveMyPitchOnly(戻る)

【なぜ saveAndNext を書き換えずに onclick を差し替えるのか】

saveAndNext は起動時の初期設定という、すでに完成して動いている
流れの一部です。そこに「今どっちのモードか」を判定する分岐を足すと、
初期設定そのものを壊す危険があります。

ボタンの行き先(onclick)を丸ごと入れ替える方式なら、saveAndNext は
1文字も触らずに済みます。初期設定の流れは今までと完全に同じです。
*/

/*
【v146】マイピッチ設定を開いた時に、曲が鳴っていたかどうかの覚え書きです。

竹弘の指示(2026-08-23):
    「マイピッチ設定を開いた時は、もし曲を流していたら、曲は一時停止
      して欲しい。ランナーが走る為の自分のピッチを決める大事な所だから。
      裏で曲が流れていると、集中して自分の走りたいピッチを設定しにくい。
      戻ったら続きの再生として欲しい」

「戻ったら続きから」を実現するには、**開いた時に鳴っていたのかどうか**を
覚えておく必要があります。もともと止まっていた場合に戻り際で勝手に
鳴り出すと、竹弘が意図していない再生になってしまうためです。

停止には audioPlayer.pause() を使います。currentTime(何秒目か)は
そのまま残るので、play() を呼べば続きから鳴ります。
*/
let wasPlayingBeforeMyPitch = false;

/**
 * マイピッチ設定画面を開きます(メインメニューのボタンから呼ばれます)。
 *
 * 先に「今保存されているマイピッチ」を読み込んでから画面を出します。
 *
 * 【なぜ読み込みが要るのか】
 * この state.bpm は初期値が170です。2回目以降の起動ではルートBを通り、
 * 初期設定画面を通らないので、170のままになっています。読み込まずに
 * 画面を出すと、**竹弘が以前185に設定していても定規は170を指し、
 * そのまま「設定」を押すと170で上書きしてしまいます。**
 */
async function openMyPitchSetting() {

    try {

        const db = await openNoriRunDB();

        const tx = db.transaction("settings", "readonly");
        const getRequest = tx.objectStore("settings").get("my_pitch");

        getRequest.onsuccess = function () {

            const saved = getRequest.result;

            /*
            保存されている値が「数字で、定規の範囲(100〜250)に収まって
            いる」時だけ受け入れます。DBが空だったり、将来範囲を変えた
            後に古い値が残っていた場合でも、定規が壊れないようにする
            ための用心です(再生モードの復元と同じ考え方)。
            */
            if (typeof saved === "number" &&
                saved >= state.minBpm &&
                saved <= state.maxBpm) {

                state.bpm = saved;
                state.targetBpm = saved;

            }

            db.close();

            showMyPitchScreen();

        };

        getRequest.onerror = function () {

            db.close();

            // 読めなくても画面は開きます(今の値のまま調整できます)
            console.error("マイピッチの読み込みに失敗しました");

            showMyPitchScreen();

        };

    } catch (error) {

        console.error("マイピッチの読み込みに失敗 :", error.name, error.message);

        showMyPitchScreen();

    }

}

/**
 * 画面をマイピッチ設定の見た目にして表示します。
 */
function showMyPitchScreen() {

    /*
    ---- 曲が鳴っていたら一時停止する(v146) ----

    自分の走るピッチを決める大事な画面なので、裏で音楽が流れたまま
    だとメトロノームに集中できません(竹弘の指示)。

    paused は「止まっている時に true」になる標準の値です。
    もともと止まっていた場合は false のままにしておき、戻り際に
    勝手に鳴り出さないようにします。

    【停止ボタンの記号(■ ⇄ ▶)をわざと触っていない理由】
    js/upper-area.js は「竹弘が自分で押した停止」の時だけ記号を
    ▶ に変えます(v135の intentionalPause)。ここはすぐ戻して
    続きを鳴らす一時的な停止なので、その旗は立てません。おかげで
    記号は ■ のまま動かず、開いて閉じただけでボタンがちらつく
    ことがありません。
    */
    wasPlayingBeforeMyPitch = !audioPlayer.paused;

    if (wasPlayingBeforeMyPitch) {
        audioPlayer.pause();
    }

    // ---- 文言をメニューから開いた時のものに差し替える ----
    document.getElementById("init-screen-title").textContent = "マイピッチ設定";
    document.getElementById("init-later-note").style.display = "none";

    // ---- 「設定」ボタンの行き先を差し替える ----
    document.getElementById("save-btn").onclick = saveMyPitchOnly;

    // ---- 画面を切り替える ----
    showSetupWrapper();

    /*
    display に空文字("")を入れると、HTMLに直接書かれた指定が外れて
    CSSファイル側の指定(#init-screen は display:flex)に戻ります。
    "flex" と直接書かないのは、CSSを直した時にここも直す必要が
    出るのを避けるためです。

    初期設定を通った直後にこのボタンを押した場合、#init-screen は
    showFolderSetupScreen() によって "none" にされたままなので、
    ここで戻さないと画面が真っ白になります。
    */
    document.getElementById("init-screen").style.display = "";
    document.getElementById("folder-setup-screen").style.display = "none";

    /*
    定規を描き始めます。**必ず画面を表示した後に測ること。**
    表示していない要素は幅を測れず、canvasの大きさが0になります
    (startRouteA と同じ順番・同じ理由です)。
    */
    const container = document.getElementById("ruler-container");

    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;

    rulerActive = true;

    render();

}

/**
 * マイピッチだけを保存して、メインメニューへ戻ります。
 *
 * 【saveAndNext との違い】
 * saveAndNext は初期設定用なので、my_pitch と一緒に volume や
 * main_sort_order など「最初の1回だけ書き込む初期値」もまとめて
 * 保存します。こちらでそれをやると、**竹弘が選んだ並び順などが
 * 設定を開くたびに初期値へ戻ってしまいます。**
 *
 * 再設定で書き換えてよいのは my_pitch ただ1つです。
 */
async function saveMyPitchOnly() {

    state.isPlaying = false;

    try {

        const db = await openNoriRunDB();

        const tx = db.transaction("settings", "readwrite");

        tx.objectStore("settings").put(Math.round(state.bpm), "my_pitch");

        tx.oncomplete = function () {

            db.close();

            console.log("マイピッチを保存しました :", Math.round(state.bpm));

            closeMyPitchSetting();

        };

        tx.onerror = function () {

            db.close();

            /*
            alert は使いません(v129以降のこのアプリの方針)。
            押されるまでJavaScriptが丸ごと止まるためです。
            保存に失敗しても画面は閉じて、メインメニューへ戻します。
            */
            console.error("マイピッチの保存に失敗しました");

            closeMyPitchSetting();

        };

    } catch (error) {

        console.error("マイピッチの保存に失敗 :", error.name, error.message);

        closeMyPitchSetting();

    }

}

/**
 * マイピッチ設定画面を閉じて、メインメニューへ戻します。
 */
function closeMyPitchSetting() {

    // 定規の描画とメトロノームを止めます(裏で回り続けると重くなります)
    stopRuler();

    /*
    文言と「設定」ボタンの行き先を、初期設定用に戻しておきます。

    この画面はアプリ内で1つしかない共有の部品なので、**借りたら
    元の状態に戻す**のが決まりです。戻し忘れると、dbclr.htmlで
    DBを消して初期設定をやり直した時に、見出しが「マイピッチ設定」の
    ままになります。
    */
    document.getElementById("init-screen-title").textContent = "ノリRun 初期設定";
    document.getElementById("init-later-note").style.display = "";
    document.getElementById("save-btn").onclick = saveAndNext;

    /*
    メインメニューへ戻します。

    【なぜ showMainMenu() を呼ばないのか】
    showMainMenu() は曲一覧の読み込み(369曲)からやり直す、起動用の
    重い処理です。ここで呼ぶと戻るたびに一覧が作り直され、スクロール
    位置も戻ってしまいます。設定を変えただけで曲一覧に用は無いので、
    画面の表示を切り替えるだけにします。

    "flex" で戻すのは、#app が上下2分割のflexレイアウトだからです。
    "block" にすると分割が崩れます。
    */
    document.getElementById("setup-screen").style.display = "none";
    document.getElementById("app").style.display = "flex";

    /*
    隠していた間に高さの計算がずれるので、必ず直します(v189)。

    タップ補正から戻った時に竹弘が見つけた「下に不思議な余白ができて、
    曲一覧の角丸が隠れる」不具合と**まったく同じ原因**です。この画面も
    #app を display:none で消しているため、同じことが起こります。
    詳しい理由は js/config.js の refreshAppHeight() に書いてあります。
    */
    refreshAppHeight();

    /*
    🕺ノリノリRun再生の最中だった場合は、新しいマイピッチを
    すぐ反映します(v166)。

    このモードは「マイピッチで全曲を鳴らす」ことが目的なので、
    設定を変えたのに表示も再生速度も古いままでは、設定した意味が
    ありません(竹弘の実機報告)。
    */
    if(isNoriRunMode){ reloadNoriRunPitch(); }

    /*
    ---- 止めておいた曲を、続きから鳴らし直す(v146) ----

    画面を先に戻してから鳴らしています。曲一覧が見えている状態で
    音が戻る方が、竹弘から見て「戻ってきた」と分かりやすいためです。

    audioPlayer.pause() は再生位置(currentTime)を消さないので、
    play() を呼ぶだけで続きから鳴ります。1曲リピート中の loop 属性も
    そのまま保たれます。

    【なぜ catch を付けているのか】
    play() は「鳴らせたかどうか」を後から知らせる約束(Promise)を
    返します。ここは「設定」ボタンを押してから保存を待った後なので、
    ブラウザから見ると「ユーザーが今まさに押した」瞬間ではありません。
    画面が点いていて直前に操作しているので、まず弾かれることは
    ありませんが、万一断られた時に赤いエラーがコンソールへ流れる
    だけで済むようにしておきます(alert は使わない方針。押されるまで
    JavaScriptが丸ごと止まるため)。
    */
    if (wasPlayingBeforeMyPitch) {

        wasPlayingBeforeMyPitch = false;

        const resumed = audioPlayer.play();

        if (resumed && typeof resumed.catch === "function") {

            resumed.catch(function (error) {

                console.error(
                    "マイピッチ設定から戻った時の再生再開に失敗 :",
                    error.name,
                    error.message
                );

            });

        }

    }

}

/*
上半分エリア9の「マイピッチ設定」ボタンに繋ぎます。

この画面の開け閉めに関わるものを1か所にまとめておきたいので、
ボタンの割り当てもこのファイルに置いています(このファイルの名前
どおり「マイ・ピッチ設定」はもともと setup.js の担当です)。
*/
document.getElementById("mypitch-btn").onclick = openMyPitchSetting;

/*
  ルートA
    初回起動用
    init_completed が未設定または false
    初期設定を行う

  ルートB
    2回目以降用
    init_completed が true
    初期設定を飛ばして次画面へ進む
*/

/*
---- 【開発用調査ログ】(v301)起動の見張り ----

竹弘の報告(2026-11-29):v278 のまま使っていなかった XPERIA・S20 を v300 にすると、真っ白のまま起動しない
(🐛 と「<」だけ動く。メインメニューも初期設定の画面も出ない)。ここ(init → startRouteB)は、どの道を通っても
必ずどちらかの画面を出す作りなので、その手前のどこかで待たされている・止まっている見込み。
どこまで進んだかを🐛に出し(logBootStage)、10秒たっても画面が出ていなければ、最後に通った段を🐛に出します。

⚠️ 起動の流れそのもの(どの画面を出すか)は v300 と1つも変えていません。足したのは記録と見張りだけです。
⚠️ 原因が分かったら、bootStage・logBootStage・BOOT_WATCH_MS と、それを呼ぶ行(どれも「(v301)」の印付き)を消してよい。
*/
const BOOT_WATCH_MS = 10000;

let bootStage = "";
let bootStartMs = 0;

function logBootStage(stage){

    bootStage = stage;

    console.log("起動の見張り : " + stage + "(" + Math.round(performance.now() - bootStartMs) + "ms)");

}

/*
---- 【開発用調査ログ】(v303)許可の調べ(アプリを閉じても残る記録) ----

竹弘の考え(2026-11-29「チャンス1回かもしれないので、必要なログが取れるようにできますか?」):
XPERIA の「Musicフォルダの許可の答えが返らない」状態は、一度許可をもらうと消えてしまうかもしれない。
→ 調べたいことを、1回の起動で全部取れるようにします。しかも🐛の記録は読み込み直すと消えるので、起動まわりの記録だけは
  この端末の localStorage(アプリを閉じても残る、小さな書き置き帳)にも残し、次の起動の🐛の最初にまとめて出します
  (showSavedBootDiag)。c011.html(オープニング)も同じ帳面に書きます(オープニングには🐛が無いため)。

  調べること:
    ・どの開き方か(インストール版 / ブラウザ版・ふつうに開いた / 読み込み直し / タブの復元)・前のページ・Chrome の版
    ・オープニング(c011)で尋ねた答えと、かかった時間(1秒を過ぎてから返った時は、その時間も)
    ・c014 で尋ねた答えと時間、遅れて返った時間
    ・曲のファイルの鍵も、尋ねると答えが返らないか(フォルダの鍵だけの話か)= probeTrackHandlesDiag
    ・「前回設定を登録します」を押した時:タップの有効期限(userActivation)・Chrome の確認の画面が出たか
      (画面から目が離れた blur / 隠れた visibilitychange の時刻)・答えと時間 = startPermissionRequestDiag
    ・許可をもらった後:フォルダの鍵に尋ね直すと答えが返るか・曲のファイルを開けるか = scheduleAfterMenuDiag

⚠️ 動き(どの画面を出すか・いつ出すか)は v302 と1つも変えていません。記録するだけです。
   調べるために尋ねる命令は queryPermission(許可があるかを聞くだけ)と getFile(ファイルを開くだけ)で、
   許可の状態は変えません。答えが返らなくても、BOOT_DIAG_PROBE_MS で待つのをやめます。
⚠️ 原因が分かったら、この節の関数と、それを呼ぶ行(どれも「(v303)」の印付き)と、c011.html の同じ印の行を消してよい。
   localStorage の norirun_boot_diag も要らなくなる(残っていても害は無い)。
*/
const BOOT_DIAG_KEY = "norirun_boot_diag";   // ⚠️ c011.html の NORI_BOOT_DIAG_KEY と同じ名前
const BOOT_DIAG_MAX_LINES = 200;             // 帳面に残す行の数(古い行から捨てる)
const BOOT_DIAG_PROBE_MS = 3000;             // 調べる時に答えを待つ長さ(本番の1秒とは別。調べるだけなので長め)

/** 記録の時刻(時:分:秒.ミリ秒)。padStart は「決めた桁数になるまで、頭に 0 を足す」命令です */
function formatBootDiagClock() {

    const now = new Date();

    return String(now.getHours()).padStart(2, "0") + ":" +
           String(now.getMinutes()).padStart(2, "0") + ":" +
           String(now.getSeconds()).padStart(2, "0") + "." +
           String(now.getMilliseconds()).padStart(3, "0");

}

/**
 * 起動まわりの記録を1行、🐛に出して、帳面(localStorage)にも残します。
 * localStorage は文字しか入らないので、行の並びを JSON(文字にした配列)にして入れます。
 */
function recordBootDiag(text) {

    console.log("【起動の記録】" + text);

    try {

        const list = JSON.parse(localStorage.getItem(BOOT_DIAG_KEY) || "[]");

        list.push(formatBootDiagClock() + " c014 " + text);

        while (list.length > BOOT_DIAG_MAX_LINES) { list.shift(); }

        localStorage.setItem(BOOT_DIAG_KEY, JSON.stringify(list));

    } catch (error) {
        // 帳面が使えない時は、🐛に出すだけにします
    }

}

/** 帳面に残っている記録(前回までの起動 + 今回のオープニング)を、🐛にまとめて出します */
function showSavedBootDiag() {

    let list = [];

    try { list = JSON.parse(localStorage.getItem(BOOT_DIAG_KEY) || "[]"); } catch (error) { list = []; }

    console.log("【開発用調査ログ】(v303)この端末に残してある起動の記録(前回まで + 今回のオープニング。" + list.length + " 行)\n" +
                (list.length ? list.join("\n") : "(まだ無い)"));

}

/** どの開き方か(インストール版か・読み込み直しか・前のページ・Chrome の版) */
function describeBootEnv() {

    let navType = "?";

    try {
        // 「このページをどうやって開いたか」の記録。navigate = ふつう / reload = 読み込み直し / back_forward = 戻る・タブの復元
        const entry = performance.getEntriesByType("navigation")[0];
        navType = entry ? entry.type : "?";
    } catch (error) {
        navType = "?";
    }

    const standalone = !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);

    return (standalone ? "インストール版" : "ブラウザ版") +
           " / 開き方 " + navType +
           " / 前のページ " + (document.referrer ? document.referrer.split("/").pop() : "なし") +
           " / " + navigator.userAgent;

}

/** 押してからの時間など、ms の数を文字にします */
function formatBootDiagMs(fromMs) {

    return Math.round(performance.now() - fromMs) + "ms";

}

/**
 * Musicフォルダの鍵に、許可があるかを尋ねてみて、答えと時間を記録します(調べるだけ)。
 * raceFolderPermission(js/scanner.js)は「決めた時間だけ待って、答えが無ければ "timeout"」の命令です。
 */
async function probeFolderHandleDiag(label) {

    try {

        const rootData = await getMusicFolderRoot();

        if (!rootData || !rootData.root_folder_handle) { recordBootDiag(label + " : フォルダの鍵 = 登録なし"); return; }

        const startMs = performance.now();

        let state = "";

        try {
            state = await raceFolderPermission(rootData.root_folder_handle.queryPermission({ mode: "read" }), BOOT_DIAG_PROBE_MS);
        } catch (error) {
            state = "エラー " + (error && error.name);
        }

        recordBootDiag(label + " : フォルダの鍵「" + rootData.root_name + "」に尋ねた答え = " + state + "(" + formatBootDiagMs(startMs) + ")");

    } catch (error) {

        recordBootDiag(label + " : フォルダの鍵を調べられませんでした " + (error && error.name));

    }

}

/**
 * 曲のファイルの鍵(最初の3曲)にも、許可があるかを尋ねてみます。許可があれば、ファイルを開けるかも見ます(調べるだけ)。
 * フォルダの鍵だけが答えないのか、曲の鍵も答えないのかで、曲が鳴るかどうかが変わるためです
 * (曲を鳴らす時は js/player.js が曲の鍵に尋ねてから開く)。
 */
async function probeTrackHandlesDiag(label) {

    try {

        const tracks = await idbGetAll(STORE_MUSIC);

        const sample = tracks.filter(function (track) { return track && track.file_handle; }).slice(0, 3);

        if (sample.length === 0) { recordBootDiag(label + " : 曲の鍵 = 曲が無い"); return; }

        for (const track of sample) {

            const startMs = performance.now();

            let state = "";

            try {
                state = await raceFolderPermission(track.file_handle.queryPermission({ mode: "read" }), BOOT_DIAG_PROBE_MS);
            } catch (error) {
                state = "エラー " + (error && error.name);
            }

            let fileNote = "";

            if (state === "granted") {

                const fileStartMs = performance.now();

                try {

                    const file = await raceFolderPermission(track.file_handle.getFile(), BOOT_DIAG_PROBE_MS);

                    fileNote = (file === "timeout") ?
                        " / ファイルを開く = timeout" :
                        " / ファイルを開く = OK(" + Math.round(file.size / 1024) + "KB・" + formatBootDiagMs(fileStartMs) + ")";

                } catch (error) {

                    fileNote = " / ファイルを開く = エラー " + (error && error.name);

                }

            }

            recordBootDiag(label + " : 曲の鍵「" + (track.file_name || "?") + "」に尋ねた答え = " + state + "(" + formatBootDiagMs(startMs) + ")" + fileNote);

        }

    } catch (error) {

        recordBootDiag(label + " : 曲の鍵を調べられませんでした " + (error && error.name));

    }

}

/**
 * 「前回設定を登録します」を押した時の記録を始めます。返した関数を、答えが来た時に呼びます。
 *
 * Chrome の許可の確認の画面が出ると、ページから目が離れる(blur)ことが多いので、その時刻で
 * 「確認の画面が出たか」を見分けます(出なかった = 頼んだ命令も答えないまま、の見込み)。
 * 答えが無い間は、0.5〜20秒の所で「まだ答えが無い」を残します。
 */
let activeRequestDiagDetach = null;   // いま記録している回の受け口を外す関数(続けて押した時に、前の回の分を外すため)

function startPermissionRequestDiag() {

    // 前の回の受け口が残っていれば、先に外します(残すと、同じ blur を2回記録して行が重なる)
    if (activeRequestDiagDetach) { activeRequestDiagDetach(); }

    const startMs = performance.now();

    const activation = navigator.userActivation;

    recordBootDiag("「前回設定を登録します」を押しました : タップの有効期限 " +
                   (activation ? (activation.isActive ? "まだ有効" : "切れている") : "調べられない") +
                   " / 画面に目が向いている " + document.hasFocus() + " / 見え方 " + document.visibilityState);

    function onBlur() { recordBootDiag("…押してから " + formatBootDiagMs(startMs) + " : 画面から目が離れました(blur。Chrome の確認の画面が出た印かもしれない)"); }
    function onFocus() { recordBootDiag("…押してから " + formatBootDiagMs(startMs) + " : 画面に目が戻りました(focus)"); }
    function onVisibility() { recordBootDiag("…押してから " + formatBootDiagMs(startMs) + " : 見え方 = " + document.visibilityState); }

    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    const timers = [500, 1000, 2000, 3000, 5000, 10000, 20000].map(function (atMs) {
        return setTimeout(function () {
            recordBootDiag("…押してから " + atMs + "ms : まだ答えが無い / 画面に目が向いている " + document.hasFocus());
        }, atMs);
    });

    function detach() {
        timers.forEach(clearTimeout);
        window.removeEventListener("blur", onBlur);
        window.removeEventListener("focus", onFocus);
        document.removeEventListener("visibilitychange", onVisibility);
        if (activeRequestDiagDetach === detach) { activeRequestDiagDetach = null; }
    }

    activeRequestDiagDetach = detach;

    return {

        /** 頼む直前(DB を読んだ後)の、タップの有効期限を残します */
        beforeRequest: function () {
            recordBootDiag("…押してから " + formatBootDiagMs(startMs) + " : 許可を頼みます(requestPermission)。タップの有効期限 " +
                           (activation ? (activation.isActive ? "まだ有効" : "切れている") : "調べられない"));
        },

        /** 答えが来た時。確認の画面が閉じた後の focus も残したいので、受け口は3秒後に外します */
        stop: function (answerText) {
            timers.forEach(clearTimeout);
            recordBootDiag("…押してから " + formatBootDiagMs(startMs) + " : 答え = " + answerText);
            setTimeout(detach, 3000);
        }

    };

}

let afterMenuDiagDone = false;

/**
 * メインメニューへ進んだ時に呼びます(1回の起動で1回だけ)。2秒おいてから(起動の重い所を避けて)、
 * フォルダの鍵に尋ね直すと答えが返るか・曲のファイルを開けるかを調べます。
 */
function scheduleAfterMenuDiag(source) {

    if (afterMenuDiagDone) { return; }

    afterMenuDiagDone = true;

    recordBootDiag("メインメニューへ進みました(" + source + "。起動から " + formatBootDiagMs(bootStartMs) + ")");

    setTimeout(async function () {

        await probeFolderHandleDiag("メインメニューの後");
        await probeTrackHandlesDiag("メインメニューの後");

    }, 2000);

}

async function init() {

    // 【開発用調査ログ】(v301)起動の見張り(上の説明)
    bootStartMs = performance.now();

    // 【開発用調査ログ】(v303)前回までの起動の記録を🐛に出してから、今回の起動を書き始めます
    showSavedBootDiag();
    recordBootDiag("==== c014 起動(v303)==== " + describeBootEnv());

    logBootStage("① DB を開きます");

    setTimeout(function () {

        const setupShown = document.getElementById("setup-screen").style.display === "block";
        const appShown = document.getElementById("app").style.display === "flex";

        if (!setupShown && !appShown) {
            console.error("起動の見張り : " + (BOOT_WATCH_MS / 1000) + "秒たっても画面が出ません。最後に通った段 = " + bootStage);
            // 【開発用調査ログ】(v303)
            recordBootDiag("10秒たっても画面が出ません。最後に通った段 = " + bootStage);
        }

    }, BOOT_WATCH_MS);

    try {

        const db = await openNoriRunDB();

        logBootStage("② DB を開けました。初期設定の印(init_completed)を読みます");

        const tx = db.transaction("settings", "readonly");
        const store = tx.objectStore("settings");

        const getRequest = store.get("init_completed");

        getRequest.onsuccess = function () {

            const initCompleted = getRequest.result;

            // 【開発用調査ログ】(v301)
            logBootStage("③ 初期設定の印 = " + initCompleted + (initCompleted === true ? " → ルートB(2回目以降)" : " → ルートA(初期設定)"));

            // 【開発用調査ログ】(v303)
            recordBootDiag("DB を開けました(起動から " + formatBootDiagMs(bootStartMs) + ")。初期設定の印 = " + initCompleted);

            if (initCompleted === true) {

                startRouteB();

            } else {

                startRouteA();

            }

            db.close();

        };

        getRequest.onerror = function () {

            db.close();

            // 【開発用調査ログ】(v301)
            console.error("起動の見張り : 初期設定の印を読めませんでした :", getRequest.error && getRequest.error.name);

            alert("初期設定状態の確認に失敗しました。");

        };

    } catch (error) {

        // 【開発用調査ログ】(v301)
        console.error("起動の見張り : " + bootStage + " の所でエラー :", error && (error.name || error), error && error.message);

        alert(error);

    }

}

// --- ルートA：初回起動。初期設定画面を表示する ---
function startRouteA() {

    // 【v77で追加】初期設定画面を先に見せる。
    // 表示していない要素は幅を測れず、canvasの大きさが0になるため、
    // 必ずこの順番で行う。
    showSetupWrapper();

    const container = document.getElementById("ruler-container");

    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;

    // 【v77で追加】描いてよい札を立ててから描画を始める
    rulerActive = true;

    render();
}

// --------------------------------------------------
// 起動設定画面を表示する
//
// mode:
//   "first"   = 初回のMusicフォルダ登録
//   "again"   = 2回目以降の前回フォルダ再許可
//   "resetup" = (v304)許可の答えが返ってこない時。前回のフォルダの鍵では
//               許可を取り直せないので、Musicフォルダを選び直してもらう
//               (下の FOLDER_RESETUP_CHUNKS の説明)
// --------------------------------------------------
function showFolderSetupScreen(mode) {

    // 【v77で追加】初期設定画面を見せ、定規の描画と音を止める
    showSetupWrapper();
    stopRuler();

    folderSetupMode = mode || "first";

    const screen = document.getElementById("folder-setup-screen");

    document.getElementById("init-screen").style.display = "none";
    screen.style.display = "flex";

    const title = document.getElementById("folder-setup-title");
    const message = document.getElementById("folder-setup-message");
    const button = document.getElementById("folder-btn");
    const box = document.querySelector("#folder-setup-screen .kaisetu-box");

    // (v302)「Musicフォルダを再設定」と一言は、うまくいかなかった時だけ出します。開くたびに隠しておきます
    hideFolderRepick();

    /*
    (v304)"resetup" の時は、「前回設定を登録します」を隠して、一言と「Musicフォルダを再設定」だけを出します。
    classList.toggle(名前, 真偽) は「真なら付ける・偽なら外す」命令です(見た目は c014.html の .folder-resetup)。
    */
    screen.classList.toggle("folder-resetup", mode === "resetup");
    button.style.display = (mode === "resetup") ? "none" : "";

    if (mode === "resetup") {

        box.style.display = "none";

        showFolderRepick(FOLDER_RESETUP_CHUNKS);

        return;

    }

    if (mode === "again") {

        box.style.display = "none";

        button.innerText = "前回設定を登録します";
        button.style.background = "#007aff";
        button.style.boxShadow = "0 6px 20px rgba(0,122,255,0.4)";
        button.style.marginTop = "250px";

    } else {

        box.style.display = "block";

        title.innerText = "🎵 Musicフォルダの設定🎵";

        message.innerHTML =
            "① ノリRunで再生する<strong>「音楽フォルダ」</strong>を登録します。<br>" +
            "フォルダへのアクセスを<strong>「許可」</strong>してください。<br><br>" +
            "② あなたの端末内にあるノリRun曲データベースサイトに、<br>" +
            "<strong>「曲情報」</strong>を<strong>「アップロード」</strong>します。<br><br>" +
            "（🛡️曲情報は端末内に保存され、外部へ送信されません。）";

        button.innerText = "Musicフォルダを登録する";
        button.style.background = "#ff9500";
        button.style.boxShadow = "0 6px 20px rgba(255,149,0,0.4)";
        button.style.marginTop = "30px";

    }
}
// --------------------------------------------------
// 保存済みのMusicフォルダ情報を取得する
// folder_roots ストアから root_music を読む
// --------------------------------------------------
async function getMusicFolderRoot() {

    const db = await openNoriRunDB();

    return new Promise(function (resolve, reject) {

        const tx = db.transaction("folder_roots", "readonly");
        const store = tx.objectStore("folder_roots");

        const request = store.get("root_music");

        request.onsuccess = function () {
            db.close();
            resolve(request.result);
        };

        request.onerror = function () {
            db.close();
            reject("Musicフォルダ情報の確認に失敗しました。");
        };

    });

}

// --------------------------------------------------
// 起動設定ボタンが押された時の入口
//
// 初回起動なら
//   Musicフォルダを新しく選択する。
//
// 2回目以降なら
//   前回登録したMusicフォルダの
//   アクセス許可だけを取り直す。
//
// どちらを実行するかは
// folderSetupMode で判断する。
// --------------------------------------------------
async function handleFolderSetupButton() {

    if (folderSetupMode === "again") {

        await requestSavedMusicFolderPermissionAndNext();

    } else {

        await registerMusicFolderAndNext();

    }

}
// --------------------------------------------------
// 前回登録したMusicフォルダの
// アクセス権限を取り直す
//
// Android Chromeでは
// requestPermission() は
// ユーザーがボタンを押した時しか実行できない。
//
// 許可されたら
// メインメニューを表示する。
//
// v77より、ページを移動せず同じページ内で画面を
// 切り替えるようになった。移動しないことで、
// せっかく取った許可が失われないようにしている。
// --------------------------------------------------
/*
(v302)許可を頼んでから、この時間(ms)たっても答えが無ければ、「Musicフォルダを再設定」を出します(v304 で名前を変えた)。
⚠️ 待つのはやめません。許可の確認の画面が出ていて、竹弘が考えている途中かもしれないためです。
   後から「許可」が返ってきたら、その時にメインメニューへ進みます(requestSavedMusicFolderPermissionAndNext)。
*/
const FOLDER_PERMISSION_REQUEST_HINT_MS = 10000;

/*
(v304)許可の答えが返ってこない時に出す一言(竹弘の文 2026-11-29。「意味の塊」ごとに分けてある。"\n" で改行)。

【なぜこの時は「Musicフォルダを再設定」なのか(v303 の XPERIA の記録 2026-11-29)】
    長く使っていなかった XPERIA では、前回のフォルダの鍵に「許可はある?」と尋ねても(queryPermission)、
    「許可をください」と頼んでも(requestPermission。タップは有効・Chrome の確認の画面も出ない)、20秒以上
    答えが返らなかった。曲のファイルの鍵も同じだった。
    フォルダを選び直す(showDirectoryPicker)と、新しい鍵はすぐ「許可あり」になり、曲も鳴った(ノリ注入のデータも残った)。
    → 答えが返らない時は「前回設定を登録します」を押しても何も起きないので、最初からこちらだけを出す。

⚠️ 文言は竹弘が決めた(「お久しぶりです。Musicフォルダのアクセス権限が切れております。再承認宜しくお願い致します。」)。
   変える時は竹弘に聞くこと。
*/
const FOLDER_RESETUP_CHUNKS = ["お久しぶりです。", "\n", "Musicフォルダの", "アクセス権限が", "切れております。", "\n", "再承認", "宜しくお願い致します。"];

async function requestSavedMusicFolderPermissionAndNext() {

    // 【開発用調査ログ】(v303)押した瞬間から、答えが来るまでを記録します(上の startPermissionRequestDiag)
    const requestDiag = startPermissionRequestDiag();

    hideFolderRepick();

    const rootData = await getMusicFolderRoot();

    if (!rootData || !rootData.root_folder_handle) {
        requestDiag.stop("フォルダの登録が無いので、初回の登録の画面へ");   // 【開発用調査ログ】(v303)
        showFolderSetupScreen("first");
        return;
    }

    const dirHandle = rootData.root_folder_handle;

    /*
    ---- (v302)尋ねずに、いきなり「許可をください」と頼みます ----

    v301 までは、まず queryPermission で尋ねて、許可が無ければ requestPermission で頼んでいました。
    ところが、尋ねる命令の答えが返ってこない端末がある(js/scanner.js の queryFolderPermissionWithin の説明)ので、
    尋ねた所で止まり、ボタンを押しても何も起きませんでした。
    requestPermission は、許可がすでにあれば確認の画面を出さずにすぐ "granted" を返すので、尋ねる必要がありません。

    ⚠️ requestPermission は、画面をタップした直後(この関数は「前回設定を登録します」のボタンから呼ばれる)
       にしか呼べない決まりです。間に入るのは DB を読む一瞬だけなので、間に合います。
    */
    console.log("Musicフォルダの許可を頼みます(requestPermission)");

    let answered = false;

    const hintTimer = setTimeout(function () {

        if (answered) { return; }

        console.error("Musicフォルダの許可を頼んで " + (FOLDER_PERMISSION_REQUEST_HINT_MS / 1000) + "秒たっても答えが返ってきません → 「Musicフォルダを再設定」を出しました");

        // 【開発用調査ログ】(v303)
        recordBootDiag("「Musicフォルダを再設定」を出しました(頼んで " + (FOLDER_PERMISSION_REQUEST_HINT_MS / 1000) + "秒、答えが無い)");

        // (v304)竹弘の文に揃えた
        showFolderRepick(FOLDER_RESETUP_CHUNKS);

    }, FOLDER_PERMISSION_REQUEST_HINT_MS);

    let permission = "";

    // 【開発用調査ログ】(v303)
    requestDiag.beforeRequest();

    try {

        permission = await dirHandle.requestPermission({ mode: "read" });

    } catch (error) {

        answered = true;
        clearTimeout(hintTimer);

        // 【開発用調査ログ】(v303)
        requestDiag.stop("エラー " + (error && error.name) + " " + (error && error.message));

        console.error("Musicフォルダの許可を頼めませんでした :", error && error.name, error && error.message);

        // (v304)竹弘の文に揃えた
        showFolderRepick(FOLDER_RESETUP_CHUNKS);

        return;

    }

    answered = true;
    clearTimeout(hintTimer);

    // 【開発用調査ログ】(v303)
    requestDiag.stop(permission);

    console.log("Musicフォルダの許可の答え :", permission);

    if (permission === "granted") {

        /*
        ⚠️ 答えが遅れて返ってきた時、その間に「Musicフォルダを再設定」でメインメニューへ進んでいたら、
           二重にメインメニューを出さないようにします(起動設定の画面がまだ出ている時だけ進む)。
        */
        if (isFolderSetupScreenShown()) {
            scheduleAfterMenuDiag("「前回設定を登録します」で許可");   // 【開発用調査ログ】(v303)
            showMainMenu();
        }

        return;

    }

    // (v304)ボタンの名前を「Musicフォルダを再設定」に揃えた
    showFolderRepick(["許可されませんでした。", "\n", "もう一度押すか、", "「Musicフォルダを再設定」を", "押してください。"]);

}

/*
(v302)起動オープニング(c011.html)が、裏で確かめた Musicフォルダの許可を置いておく場所の名前です。
⚠️ c011.html の同じ名前(NORI_EARLY_CHECK_KEY)と必ず同じにすること(片方だけ変えると、結果が届かない)。

sessionStorage は「このタブを閉じるまで残る、小さな書き置き」です。ページを移っても(c011 → c014)残ります。
*/
const EARLY_FOLDER_CHECK_KEY = "norirun_folder_permission_early";

/*
(v302)起動オープニングの結果を使ってよい古さ(ms)。これより古い結果は使わず、ここで確かめ直します。
オープニングから c014 まではふつう数秒(開発中は DBCLR の画面で止まることがあるので、少し長めに)。
*/
const EARLY_FOLDER_CHECK_FRESH_MS = 60000;

/**
 * (v302)起動オープニング(c011.html)が確かめた許可の結果を読みます。読んだら消します
 * (この画面を読み込み直した時に、古い結果を使わないため)。
 *
 * @return {Object|null} { state:"granted" | "prompt" | "denied" | "timeout" | "error" , at:時刻 }。
 *                       無い・古い・許可の結果でない(DB が無い・初期設定前 など)時は null
 */
function readEarlyFolderPermissionCheck() {

    let saved = null;

    try {

        const text = sessionStorage.getItem(EARLY_FOLDER_CHECK_KEY);

        sessionStorage.removeItem(EARLY_FOLDER_CHECK_KEY);

        saved = text ? JSON.parse(text) : null;

    } catch (error) {

        return null;

    }

    if (!saved || typeof saved.at !== "number" || Date.now() - saved.at > EARLY_FOLDER_CHECK_FRESH_MS) { return null; }

    const known = ["granted", "prompt", "denied", "timeout", "error"];

    return (known.indexOf(saved.state) >= 0) ? saved : null;

}

/**
 * (v302)許可を尋ねた答えを、遅れてでも待ちます。「許可あり」が返ってきて、まだ「前回設定を登録します」の
 * 画面が出ていたら、ボタンを押さなくても自動でメインメニューへ進みます(startRouteB の ⓒ)。
 *
 * @param {Promise<string>} queryPromise … queryPermission の答えの約束
 */
function watchLateFolderPermission(queryPromise) {

    queryPromise.then(function (state) {

        console.log("Musicフォルダの許可の答えが、遅れて返ってきました :", state);

        // 【開発用調査ログ】(v303)
        recordBootDiag("遅れて返ってきた許可の答え = " + state + "(起動から " + formatBootDiagMs(bootStartMs) + ")");

        // (v304)「Musicフォルダを再設定」の画面("resetup")の時も、遅れて許可が返ったら進みます
        if (state === "granted" && isFolderSetupScreenShown() && (folderSetupMode === "again" || folderSetupMode === "resetup")) {

            console.log("遅れて「許可あり」が返ってきたので、メインメニューへ進みます");

            scheduleAfterMenuDiag("遅れて「許可あり」が返った");   // 【開発用調査ログ】(v303)

            showMainMenu();

        }

    }).catch(function (error) {

        console.error("Musicフォルダの許可の答えが、遅れて失敗で返ってきました :", error && error.name, error && error.message);

        // 【開発用調査ログ】(v303)
        recordBootDiag("遅れて失敗で返ってきた許可の答え = " + (error && error.name) + "(起動から " + formatBootDiagMs(bootStartMs) + ")");

    });

}

/**
 * (v304)許可を尋ねた答えから、どちらの画面を出すかを決めます(決めるのはここ1か所)。
 *
 *     "timeout"(答えが返らない)・"error"(尋ねる命令がエラー) → "resetup"(竹弘の一言と「Musicフォルダを再設定」)
 *     "prompt"・"denied"(切れていると答えが返った)            → "again"(「前回設定を登録します」)
 *
 * 理由は FOLDER_RESETUP_CHUNKS の説明(v303 の XPERIA では、答えが返らない時は頼んでも何も起きなかった)。
 *
 * @param  {string} state … 許可を尋ねた答え
 * @return {string} "resetup" / "again"
 */
function chooseFolderSetupMode(state) {

    return (state === "timeout" || state === "error") ? "resetup" : "again";

}

/** (v304)🐛 と記録に出す画面の名前 */
function describeFolderSetupMode(mode) {

    return (mode === "resetup") ? "「Musicフォルダを再設定」の画面" : "「前回設定を登録します」の画面";

}

/**
 * (v302)起動設定の画面(Musicフォルダの登録・前回設定の登録)が今出ているかを返します。
 */
function isFolderSetupScreenShown() {

    return document.getElementById("setup-screen").style.display === "block" &&
           document.getElementById("folder-setup-screen").style.display === "flex";

}

/**
 * (v302)「前回設定を登録します」の下に、一言と「Musicフォルダを再設定」のボタンを出します(v304 で名前を変えた。
 * "resetup" の画面では「前回設定を登録します」は隠れていて、これだけが出る)。
 *
 * 文は「意味の塊」ごとの span に分けて入れます(竹弘の決まり「文言は意味の塊で改行」)。"\n" の所で改行します。
 *
 * @param {string[]} chunks … 塊の並び
 */
function showFolderRepick(chunks) {

    const note = document.getElementById("folder-again-note");
    const button = document.getElementById("folder-repick-btn");

    if (!note || !button) { return; }

    note.textContent = "";

    for (const chunk of chunks) {

        if (chunk === "\n") {
            note.appendChild(document.createElement("br"));
            continue;
        }

        const span = document.createElement("span");
        span.className = "text-chunk";
        span.textContent = chunk;

        note.appendChild(span);

    }

    note.style.display = "block";
    button.style.display = "inline-block";

}

/**
 * (v302)一言と「Musicフォルダを再設定」を隠します(起動設定の画面を開いた時・頼み直す時)。
 */
function hideFolderRepick() {

    const note = document.getElementById("folder-again-note");
    const button = document.getElementById("folder-repick-btn");

    if (note) { note.style.display = "none"; }
    if (button) { button.style.display = "none"; }

}

/**
 * (v302)「Musicフォルダを再設定」(v303 までの名前は「フォルダを選び直す」)が押された時。
 *
 * Musicフォルダを選び直してもらい、その鍵を保存し、登録済みの曲の鍵を新しいフォルダから見つけ直して
 * 差し替えてから(js/scanner.js の refreshTrackHandlesFromFolder)、メインメニューへ進みます。
 *
 * ⚠️ DB を消しません。ノリ注入のデータ・お気に入り・並び順などは、そのまま残ります(DBCLR をしないで済む)。
 * ⚠️ showDirectoryPicker(フォルダを選ぶ画面)も、タップした直後にしか呼べない決まりです。
 *    だから、この関数ではいちばん最初に呼びます(その前に await を入れない)。
 */
async function repickMusicFolderAndNext() {

    if (!window.showDirectoryPicker) {
        alert("このブラウザはフォルダ選択に対応していません。");
        return;
    }

    let dirHandle = null;

    // 【開発用調査ログ】(v303)
    const pickStartMs = performance.now();
    recordBootDiag("「Musicフォルダを再設定」を押しました");

    try {

        dirHandle = await window.showDirectoryPicker({ mode: "read" });

    } catch (error) {

        // フォルダを選ぶ画面で「戻る」を押した時など(AbortError)。何もしません(もう一度押せる)
        console.log("Musicフォルダの選び直しをやめました :", error && error.name);

        // 【開発用調査ログ】(v303)
        recordBootDiag("…フォルダの選び直しをやめました(" + (error && error.name) + "・" + formatBootDiagMs(pickStartMs) + ")");

        return;

    }

    // 【開発用調査ログ】(v303)
    recordBootDiag("…フォルダを選びました : " + dirHandle.name + "(" + formatBootDiagMs(pickStartMs) + ")");

    showFolderRepick(["曲を", "見つけ直しています…"]);

    document.getElementById("folder-repick-btn").style.display = "none";

    try {

        // ---- 新しいフォルダの鍵を保存します(初回の登録 registerMusicFolderAndNext と同じ形)----
        const db = await openNoriRunDB();

        await new Promise(function (resolve, reject) {

            const tx = db.transaction("folder_roots", "readwrite");

            tx.objectStore("folder_roots").put({
                folder_roots_id: "root_music",
                root_name: dirHandle.name,
                root_folder_handle: dirHandle
            });

            tx.oncomplete = function () { db.close(); resolve(); };
            tx.onerror = function () { db.close(); reject(tx.error); };

        });

        // ---- 登録済みの曲の鍵を、新しいフォルダから見つけ直して差し替えます ----
        const result = await refreshTrackHandlesFromFolder(dirHandle);

        console.log(
            "Musicフォルダを選び直しました : " + dirHandle.name +
            " / フォルダの中の曲 " + result.found + " 曲" +
            " / 鍵を差し替えた " + result.updated + " 曲" +
            " / 見つからなかった " + result.missing + " 曲(データは残したまま)"
        );

        // 【開発用調査ログ】(v303)
        recordBootDiag("…曲の鍵を差し替えました : フォルダの中 " + result.found + " 曲 / 差し替え " + result.updated + " 曲 / 見つからない " + result.missing + " 曲");
        scheduleAfterMenuDiag("フォルダを選び直した");

        showMainMenu();

    } catch (error) {

        console.error("Musicフォルダの選び直しに失敗しました :", error && error.name, error && error.message);

        // 【開発用調査ログ】(v303)
        recordBootDiag("…フォルダの選び直しに失敗しました : " + (error && error.name) + " " + (error && error.message));

        // (v304)ボタンの名前に揃えた
        showFolderRepick(["Musicフォルダの再設定に", "失敗しました。", "\n", "もう一度", "お試しください。"]);

    }

}

// --------------------------------------------------
// 初回起動用
//
// Musicフォルダをユーザーに選んでもらう。
//
// 選択したフォルダの情報を
// folder_roots に保存する。
//
// 保存が終わったら
// メインメニューを表示する。
// --------------------------------------------------
async function registerMusicFolderAndNext() {

    try {

        if (!window.showDirectoryPicker) {
            alert("このブラウザはフォルダ選択に対応していません。");
            return;
        }

        const dirHandle = await window.showDirectoryPicker({
            mode: "read"
        });

        const db = await openNoriRunDB();

        const tx = db.transaction("folder_roots", "readwrite");
        const store = tx.objectStore("folder_roots");

        store.put({
            folder_roots_id: "root_music",
            root_name: dirHandle.name,
            root_folder_handle: dirHandle
        });

        tx.oncomplete = function () {
            db.close();
            showMainMenu();
        };

        tx.onerror = function () {
            db.close();
            alert("Musicフォルダの保存に失敗しました。");
        };

    } catch (error) {
        alert("Musicフォルダの登録をキャンセルしました。");
    }
}

// --------------------------------------------------
// ルートB（2回目以降）
//
// ① Musicフォルダが登録されているか確認
//
// ② 権限状態を確認
//
// granted
//   → メインメニューを表示
//
// prompt
//   → 起動設定画面を表示
//
// requestPermission() は
// ボタンを押した時だけ実行する。
// --------------------------------------------------
async function startRouteB() {

    try {

        // 【開発用調査ログ】(v301)起動の見張り(init の上の説明)
        logBootStage("④ Musicフォルダの登録を読みます");

        const rootData = await getMusicFolderRoot();

        // Musicフォルダがまだ登録されていない場合
        // 初回用の起動設定画面を表示する
        if (!rootData || !rootData.root_folder_handle) {
            logBootStage("⑤ Musicフォルダの登録 = なし → 初回用の起動設定画面");
            showFolderSetupScreen("first");
            return;
        }

        const dirHandle = rootData.root_folder_handle;

        // 【開発用調査ログ】(v301)
        logBootStage("⑤ Musicフォルダの登録 = あり(" + rootData.root_name + ")。許可を確かめます");

        /*
        ---- 保存済みフォルダの現在の権限状態を確認する(v302 で作り直した)----

        【起きたこと】v301 の起動の見張りで、XPERIA では queryPermission(許可はある?)の答えが返ってこないと分かった
        (js/scanner.js の queryFolderPermissionWithin の説明)。v301 まではここで止まり、真っ白のまま起動しなかった。
        v77 から用意してあった「前回設定を登録します」の画面は「切れている」と答えが返った時に出す作りだったので、
        答えが返らない時はそこまでたどり着けなかった。

        【竹弘と決めた形(2026-11-29「Aにします」+「c011.htmlの中で1秒を待つ形に」)】

          ⓐ 起動オープニング(c011.html)の裏で、先に許可を確かめておく(1秒まで待つ)。
             結果は sessionStorage に置いてあるので、ここで読む(readEarlyFolderPermissionCheck)。
             「切れている」「答えが無い」と分かっていれば、待たずにすぐ「前回設定を登録します」の画面を出す
          ⓑ オープニングを通らずにこの画面が開いた時(タブを開き直した・読み込み直した時)や、オープニングでは
             「許可あり」だった時は、ここでもう一度確かめる。答えを待つのは1秒まで(FOLDER_PERMISSION_QUERY_TIMEOUT_MS)
          ⓒ 1秒で答えが無い時は「前回設定を登録します」の画面を出し、その後も答えを待ち続ける。
             遅れて「許可あり」が返ってきたら、ボタンを押さなくても自動でメインメニューへ進む(watchLateFolderPermission)

          許可が残っている人(ほとんど)は、今までどおりボタン無しですぐメインメニュー。白い画面で待つのは最大1秒。

        【v304 で変えたこと(v303 の XPERIA の記録。FOLDER_RESETUP_CHUNKS の説明)】
          答えが返らない(timeout)・尋ねる命令がエラーになった(error)時は、「前回設定を登録します」を押しても
          何も起きなかったので、最初から竹弘の一言と「Musicフォルダを再設定」だけを出す("resetup")。
          「切れている」と答えが返った時(prompt / denied)は、今までどおり「前回設定を登録します」
          (押すと Chrome の「許可しますか?」が出る。Android の Chrome は、サイトのタブを全部閉じると許可が切れる作り)。
        */
        // 【開発用調査ログ】(v303)オープニングの書き置きを、読む(=消す)前にそのまま残します
        try {
            recordBootDiag("オープニングの書き置き : " + (sessionStorage.getItem(EARLY_FOLDER_CHECK_KEY) || "なし"));
        } catch (error) {
            recordBootDiag("オープニングの書き置き : 読めない " + (error && error.name));
        }

        const early = readEarlyFolderPermissionCheck();

        if (early && early.state !== "granted") {

            const earlyMode = chooseFolderSetupMode(early.state);

            // 【開発用調査ログ】(v301)
            logBootStage("⑥ フォルダの許可 = " + early.state + "(起動オープニングで確かめた)→ " + describeFolderSetupMode(earlyMode));

            // 【開発用調査ログ】(v303)
            recordBootDiag("フォルダの許可 = " + early.state + "(オープニングで確かめた)→ " + describeFolderSetupMode(earlyMode) + "(起動から " + formatBootDiagMs(bootStartMs) + ")");

            showFolderSetupScreen(earlyMode);

            // ⓒ 念のためもう一度尋ね、遅れて「許可あり」が返ってきたら自動で進みます
            // (v304)鍵が壊れていて尋ねる命令がその場でエラーを投げても、ここで止まらないように Promise.resolve().then で包む
            watchLateFolderPermission(Promise.resolve().then(function () { return dirHandle.queryPermission({ mode: "read" }); }));

            // 【開発用調査ログ】(v303)曲の鍵も答えないかを、裏で調べます(調べるだけ)
            probeTrackHandlesDiag(describeFolderSetupMode(earlyMode));

            return;

        }

        // 【開発用調査ログ】(v303)
        const queryStartMs = performance.now();

        // (v304)尋ねる命令がエラーになっても(鍵が壊れている)、白い画面で止めずに "error" として扱います
        const queryPromise = Promise.resolve().then(function () { return dirHandle.queryPermission({ mode: "read" }); });

        let permission = "";

        try {
            permission = await raceFolderPermission(queryPromise, FOLDER_PERMISSION_QUERY_TIMEOUT_MS);
        } catch (error) {
            console.error("Musicフォルダに許可を尋ねたら、エラーが返ってきました :", error && error.name, error && error.message);
            permission = "error";
        }

        const mode = chooseFolderSetupMode(permission);

        // 【開発用調査ログ】(v301)
        logBootStage("⑥ フォルダの許可 = " + permission + (early ? "(起動オープニングでは granted)" : "") +
                     (permission === "granted" ? " → メインメニュー" : " → " + describeFolderSetupMode(mode)));

        // 【開発用調査ログ】(v303)
        recordBootDiag("フォルダの許可 = " + permission + "(c014 で尋ねた・" + formatBootDiagMs(queryStartMs) + "。" +
                       (early ? "オープニングでは granted" : "オープニングの結果なし") + ")");

        // 権限が残っている場合は、そのままメインメニューへ進む
        if (permission === "granted") {
            scheduleAfterMenuDiag("尋ねたら許可あり");   // 【開発用調査ログ】(v303)
            showMainMenu();
            return;
        }

        // 権限が切れている場合(答えが無い時も同じ)
        // ここでは requestPermission() は呼ばない
        // ユーザー操作が必要なので、2回目以降用の起動設定画面を表示する
        // (v304)答えが無い・エラーの時は「Musicフォルダを再設定」の画面(chooseFolderSetupMode)
        showFolderSetupScreen(mode);

        // 【開発用調査ログ】(v303)曲の鍵も答えないかを、裏で調べます(調べるだけ)
        probeTrackHandlesDiag(describeFolderSetupMode(mode));

        if (permission === "timeout") {

            console.error("Musicフォルダに許可を尋ねたら、" + (FOLDER_PERMISSION_QUERY_TIMEOUT_MS / 1000) + "秒たっても答えが返ってきません → 「Musicフォルダを再設定」の画面を出しました(答えは待ち続けます)");

            // ⓒ 遅れて「許可あり」が返ってきたら、自動でメインメニューへ
            watchLateFolderPermission(queryPromise);

        }

    } catch (error) {

        // 【開発用調査ログ】(v301)
        console.error("起動の見張り : " + bootStage + " の所でエラー :", error && (error.name || error), error && error.message);

        // 【開発用調査ログ】(v303)
        recordBootDiag("エラー(" + bootStage + " の所): " + (error && (error.name || error)) + " " + (error && error.message));

        alert(error);

    }

}

/*
======================================================================
 外から呼べるように公開する

 IIFEで囲っているため、中の関数は通常どこからも見えません。
 main.js から起動できるよう、入口だけを window に登録します。

   initSetupFlow  … 初期設定が必要か判断して、画面を出し分ける
   stopSetupRuler … 定規の描画と音を止める(念のための保険)
======================================================================
*/
window.initSetupFlow = init;
window.stopSetupRuler = stopRuler;

})();
