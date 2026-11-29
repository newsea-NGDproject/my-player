/*
======================================================================
 js/opening.js ── 起動オープニング(ノッて・走る・プレイヤー / ノリRun)

 (v305)c011.html(起動オープニングの別のページ)から、c014.html の中へ引っ越しました。
 見た目は css/opening.css、部品は c014.html の #opening(<body> のいちばん上)。

 【竹弘の決めた形(2026-11-29)】
   ・起動の画面を c014 の1枚にまとめる(竹弘「1本化実施しましょう」)
   ・オープニングは、読み込み直した時も毎回出す(竹弘「出すでお願いします」)
   ・インストール後の初めての起動の「マイピッチ設定」(js/setup.js の startRouteA)は残す。
     竹弘「ノリRunが他のプレイヤーと違うんだよというインパクトに必要」(js/setup.js の v145 の説明にも同じ竹弘の言葉)

 【しくみ】
   黒い板(#opening)は、ページを開いた瞬間から画面の上に出ています(css/opening.css)。
   その下で、起動の処理(js/setup.js の init)がいつもどおり走ります。
     ・初期設定がまだ   → マイピッチ設定の画面
     ・許可が残っている → メインメニュー
     ・許可が切れている → 「前回設定を登録します」/「Musicフォルダを再設定」
   許可を確かめる1秒の待ち(js/scanner.js の FOLDER_PERMISSION_QUERY_TIMEOUT_MS)は、オープニングの5秒に隠れます。
   5秒たったら板を薄くして(0.4秒)消すと、その時にはもう正しい画面が下に出ています。

   c011 の時は「5秒たったら次のページ(DBクリアの画面 → c014)へ移る」でしたが、今はページを移りません。
   ページを移るたびに許可を確かめ直す必要があった(CLAUDE.md「画面遷移とモジュール分割の方針」)のも無くなります。

 ⚠️ 順番とタイミング(OPENING_STEPS)は c011.html の v198 と同じです。変える時は竹弘に聞くこと(アプリの顔)。
 ⚠️ このファイルは読み込んだその場で動き出します(関数を呼ぶ人はいません)。c014.html の
    <script src="js/opening.js"> は js/config.js のすぐ後(できるだけ早く始めるため)。
    使うのは #opening の部品だけで、ほかの js のものは何も使いません(読み込み順の罠に当たらない)。
======================================================================
*/

(function(){

    /*
    表示する順番とタイミングです(c011.html の v198 と同じ)。
    delay は、このファイルが動き出してからのミリ秒です。1000 = 1秒。
    (c011 はページの読み込みが全部終わった時 = window の load から数えていた。c014 は読み込むものが多く、
     load まで待つと始まりが遅れるので、このファイルが動いた瞬間から数える)
    */
    const OPENING_STEPS = [
        { id: "opening-step1",  delay: 300 },    // 0.3秒後:ノッて + 🕺
        { id: "opening-step2",  delay: 1000 },   // 1.0秒後:走る + 🏃
        { id: "opening-step3",  delay: 1700 },   // 1.7秒後:プレイヤー + 📱
        { id: "opening-nori",   delay: 2400 },   // 2.4秒後:ノリ
        { id: "opening-run",    delay: 2700 },   // 2.7秒後:Run
        { id: "opening-bottom", delay: 3400 }    // 3.4秒後:下の2行
    ];

    // オープニングを薄くし始める時刻(c011 で次のページへ移っていた 5秒と同じ)
    const OPENING_END_MS = 5000;

    // 薄くなるのにかける時間(css/opening.css の transition:opacity 0.4s と同じにする)
    const OPENING_FADE_MS = 400;

    const opening = document.getElementById("opening");

    if(!opening){ return; }

    OPENING_STEPS.forEach(function(step){

        setTimeout(function(){

            const element = document.getElementById(step.id);

            // classList.add は「この部品に名前(クラス)を付ける」命令です。show が付くと、CSS で透明から見えるようになります
            if(element){ element.classList.add("show"); }

        }, step.delay);

    });

    setTimeout(function(){

        // 薄くし始めます(css/opening.css の .opening-hide。この間はもう指を受け取らない)
        opening.classList.add("opening-hide");

        setTimeout(function(){

            // 薄くなりきったら、板そのものを消します(下の画面を触れるように)
            opening.style.display = "none";

            console.log("起動オープニングを閉じました(" + Math.round(performance.now()) + "ms)");

        }, OPENING_FADE_MS);

    }, OPENING_END_MS);

})();
