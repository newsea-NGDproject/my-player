/*
================================================================
 settings.js … 設定メニュー(⚙️)とライセンス表示

----------------------------------------------------------------------

【このファイルの役割】

 上半分エリア10の ⚙️ ボタンを押した時に開くメニューと、そこから
 選ぶ画面を受け持ちます。

 竹弘の指示により、見た目も操作も曲一覧の並び替えメニュー
 (js/sort.js)とまったく同じにしてあります。

     「曲一覧のソートボタンと同じように、
       設定ボタンを押したらメニューを用意して欲しい」

 CSSも #sort-menu / .sort-menu-item と共有しているため、
 片方の見た目を直せば両方に効きます。

----------------------------------------------------------------------

【今ある項目】

     📜 ライセンス … 使用している外部ライブラリのライセンス表記

 ライセンス表示は2026-08-08に竹弘と約束していたもので、有償販売
 するアプリのため表記漏れは許されません。
 (v297)「一覧 → 押すと全文」の2段にしました。全文は lib/<名前>-LICENSE.md を
 その場で読んで出します(下の「4.」)。ライブラリを増やした時は、c014.html の
 #license-list に行(.license-item)を1つ足し、docs/licenses.md にも書くこと。

 項目を増やす時は、下の SETTINGS_DEFINITIONS に1行足して、
 openSettingsItem() に処理を書き足します。
================================================================
*/


// ==========================================================
// 1. メニューの項目
// ==========================================================
/*
ここに並べた順で、そのままメニューに出ます。

  key   … どの項目が選ばれたかを見分けるための名前
  icon  … 行の先頭に出す記号
  label … 画面に出す文字

js/sort.js の SORT_DEFINITIONS と同じ形にしてあります。
*/
const SETTINGS_DEFINITIONS = [
    {
        key: "connect",
        icon: "🎚️",
        label: "曲の繋ぎ方"
    },
    {
        /*
        拍倍率(⑬。v275。中身は js/beat-multiplier.js)。
        1拍に何歩で走るかを選びます(OFF / なるべく1倍の近く / なるべくなめらかに)。
        (v281)3つ目は v280 まで「いったん行進の範囲へ揃える」でした。

        🎚️ 曲の繋ぎ方 の次に置いたのは、どちらも🕺ノリノリRunの「鳴らし方」の設定だから。
        👣 は「1拍に何歩」から。🥁 は行進とカチッに使っているので避けた(作戦会議 2026-11-14)。
        */
        key: "beat_multiplier",
        icon: "👣",
        label: "拍倍率"
    },
    {
        key: "metronome",
        /*
        🏃 にしたのは竹弘の指示(2026-09-05)。
        「この機能はランナーのピッチをアシストする為の機能としたいので」
        ―― 楽器(🥁)ではなく、走ることを表す記号にしています。
        */
        icon: "🏃",
        label: "ノリノリアシスト"
    },
    {
        key: "sync",
        /*
        みんなで走る同期モード(v221。js/sync.js)。

        竹弘の指定(2026-09-22):「みんなで走れるをイメージして3人の
        ランナーの絵文字にして、1/2のサイズにしてうまく3人のランナーの
        絵文字にして欲しい」

                 🏃🏽
               🏃‍♂️🏃‍♀️

        ⚠️ **icon は下の renderSettingsMenu() で innerHTML として
           そのまま差し込まれるので、HTMLを書けます。** 3人を上1人・
           下2人に積むため、ここだけ文字ではなく入れ物ごと書いています。
           大きさと並べ方は c014.html の .sync-runners にあります
           (3人を合わせて、ふだんの絵文字1つぶんに収める作り)。

        ⚠️ この HTML を js/sync.js の定数から借りないのは、**読み込み順**の
           ためです。settings.js は sync.js より先に読まれるので、
           ここで sync.js の名前を書くと、読み込んだ瞬間にエラーで
           このファイルが丸ごと動かなくなります(v217で踏みかけた罠)。
        */
        icon: "<span class='sync-runners'>" +
                  "<span>🏃🏽</span>" +
                  "<span>🏃‍♂️🏃‍♀️</span>" +
              "</span>",
        label: "みんなで走る同期モード"
    },
    {
        key: "license",
        icon: "📜",
        label: "ライセンス"
    }
];


// ==========================================================
// 2. メニューの表示
// ==========================================================

/*
⚠️⚠️ **「未注入曲の時は設定を開けない」は入れません(v218で撤回)。**

v217で一度入れましたが、竹弘の判断で取りやめました(2026-09-21):

    「メインメニューで⚙️を開いて『🏃 ノリノリアシスト』は自由に
      設定してOKとします。つまりv216のまま。『🏃 ノリノリアシスト』の
      設定上部に、このノリノリアシストはノリノリRun再生の機能だよと
      謳ってますので。メインメニューで設定しても問題なし。
      メインメニューでは機能が働かないだけ」

**設定画面に「これは🕺ノリノリRun再生の機能です」と書いてあるので、
いつ設定しても迷わない**、というのが理由です。塞ぐ方がかえって
「なぜ押せないのか」を考えさせてしまいます。

→ **この項目は、どんな曲が鳴っていても自由に開けます。**
*/

/**
 * メニューの中身を作り直します。
 */
function renderSettingsMenu(){

    const menu = document.getElementById("settings-menu");

    if(!menu){ return; }

    menu.innerHTML = "";

    SETTINGS_DEFINITIONS.forEach(function(definition){

        const item = document.createElement("button");
        item.type = "button";
        item.className = "settings-menu-item";

        /*
        並び替えメニューは3つ目に ▲▼ を出しますが、こちらには
        並び順という考え方がありません。それでも空のspanを1つ
        置いているのは、CSSを共有しているためです(項目の横幅の
        配分が、記号・文字・余白の3つで決まっています)。
        */
        item.innerHTML =
            "<span class='settings-icon'>" + definition.icon + "</span>" +
            "<span>" + definition.label + "</span>" +
            "<span></span>";

        item.addEventListener("click",function(){
            openSettingsItem(definition.key);
        });

        menu.appendChild(item);

    });

}

/**
 * メニューを開きます。
 *
 * 位置の決め方は js/sort.js の openSortMenu() とほぼ同じですが、
 * 横位置の扱いだけ違います(下の解説を参照)。
 */
function openSettingsMenu(){

    const menu = document.getElementById("settings-menu");
    const button = document.getElementById("settings-btn");

    if(!menu || !button){ return; }

    renderSettingsMenu();

    /*
    大きさを測るために、いったん表示します。
    visibility:hidden は「場所は取るが見えない」状態で、
    display:none(場所も取らない)と違って大きさを測れます。
    */
    menu.style.visibility = "hidden";
    menu.style.display = "block";

    const buttonRect = button.getBoundingClientRect();
    const menuHeight = menu.offsetHeight;
    const menuWidth = menu.offsetWidth;

    // --- 縦の位置 ---

    // 基本はボタンのすぐ下
    let top = buttonRect.bottom + 6;

    /*
    ⚙️ は画面のかなり下(エリア10)にあるため、下に開くと
    ほぼ必ず画面からはみ出します。その時はボタンの上側に開きます。
    */
    if(top + menuHeight > window.innerHeight - 8){
        top = buttonRect.top - menuHeight - 6;
    }

    if(top < 8){
        top = 8;
    }

    // --- 横の位置 ---

    /*
    並び替えボタン(⇅)は画面の左寄りにあるので、js/sort.js は
    メニューの左端をボタンの左端に合わせるだけで済んでいました。

    一方 ⚙️ は画面の右端近くにあるため、同じことをすると
    メニューが画面の外へはみ出します。そこで、はみ出す時は
    「メニューの右端をボタンの右端に合わせる」形に切り替えます。
    (右揃えで開く、という言い方をします)
    */
    let left = buttonRect.left;

    if(left + menuWidth > window.innerWidth - 8){
        left = buttonRect.right - menuWidth;
    }

    if(left < 8){
        left = 8;
    }

    menu.style.top = top + "px";
    menu.style.left = left + "px";

    menu.style.visibility = "visible";

}

function closeSettingsMenu(){

    const menu = document.getElementById("settings-menu");

    if(!menu){ return; }

    menu.style.display = "none";

}

function isSettingsMenuOpen(){

    const menu = document.getElementById("settings-menu");

    return (menu && menu.style.display !== "none");

}


// ==========================================================
// 3. 項目が選ばれた時
// ==========================================================

/**
 * メニューの項目が選ばれた時に呼ばれます。
 *
 * 項目を増やした時は、ここに分岐を足します。
 */
function openSettingsItem(key){

    closeSettingsMenu();

    if(key === "connect"){
        openConnectPanel();
    }

    // 拍倍率(v275)。中身は js/beat-multiplier.js にあります
    if(key === "beat_multiplier"){
        openBeatMultiplierPanel();
    }

    if(key === "metronome"){
        openMetronomePanel();
    }

    // みんなで走る同期モード(v221)。中身は js/sync.js にあります
    if(key === "sync"){
        openSyncPanel();
    }

    if(key === "license"){
        openLicensePanel();
    }

}


// ==========================================================
// 3-2. 曲の繋ぎ方(v172)
// ==========================================================
/*
🕺ノリノリRun再生で、曲と曲を何拍かけて入れ替えるかを選びます。

【なぜ設定画面に置いたか】

竹弘の指示:「メニューのレイアウトは今のテストで崩したくないから、
設定ボタンに16拍と8拍で選択できるようにできないかな」

上半分は10等分の窮屈な作りで、ボタンを1つ足すと他の段が潰れます。
実機テストの最中にレイアウトが変わると、何を確かめているのか
分からなくなるため、設定の中に入れました。

【この画面の位置づけ】

いまは長さを聞き比べるためのものですが、竹弘と約束している
「脳内整理モード(曲と曲の間を開けて繋ぐ)」の設定も、いずれ
ここに並びます。**その時のための入口**でもあります。
*/

/**
 * 選ばれている方のボタンに印を付け直します。
 */
function refreshConnectPanel(){

    const panel = document.getElementById("connect-panel");

    if(!panel){ return; }

    /*
    querySelectorAll は「その条件に当てはまる要素を全部」返します。
    ここでは選択肢のボタン2つが取れます。
    */
    panel.querySelectorAll(".connect-choice").forEach(function(button){

        /*
        頭出し接続のボタン(v190)。

        こちらは拍数を持たない**別の種類**の繋ぎ方なので、印を付けるか
        どうかは connectStyle だけで決まります。
        */
        if(button.dataset.connectStyle){

            button.classList.toggle(
                "connect-choice-on",
                connectStyle === CONNECT_STYLE_HEAD
            );

            return;

        }

        /*
        13拍目=0拍目で繋ぐ4つの選択肢。

        data-beats / data-silence はHTML側に書いた「この選択肢は
        フェード何拍・無音何拍か」です。dataset で読み出すと文字列で
        返るので、Number() で数に直して比べます
        (文字の "16" と数の 16 は === では一致しないため)。
        */
        const beats   = Number(button.dataset.beats);
        const silence = Number(button.dataset.silence);

        /*
        **3つとも一致した選択肢だけ**に印を付けます。フェードの長さが
        同じでも、無音の有無が違えば別の設定だからです。v190からは
        「頭出し接続を選んでいる間は、この4つのどれにも印を付けない」
        という条件も加わりました。
        */
        const isOn =
            connectStyle === CONNECT_STYLE_BEAT &&
            beats === crossfadeBeats &&
            silence === silenceBeats;

        button.classList.toggle("connect-choice-on",isOn);

    });

}

function openConnectPanel(){

    const panel = document.getElementById("connect-panel");

    if(!panel){ return; }

    refreshConnectPanel();

    panel.style.display = "flex";

    const body = panel.querySelector(".license-body");

    if(body){ body.scrollTop = 0; }

}

function closeConnectPanel(){

    const panel = document.getElementById("connect-panel");

    if(!panel){ return; }

    panel.style.display = "none";

}


// ==========================================================
// 3-2b. 拍倍率(⑬。v275)
// ==========================================================
/*
🕺ノリノリRun再生で、1拍に何歩で走るかを選びます(遅い曲は「1拍に2歩」、速い曲は「2拍に1歩」)。
決め方と保存は js/beat-multiplier.js。ここは画面を開け閉めして、選ばれている印を付けるだけです。

見た目と作りは「🏃 ノリノリアシスト」の画面と同じ(.connect-choice を共有)。
メインメニューからも自由に開けます(ノリノリアシストと同じ考え方。画面に「🕺ノリノリRun再生の
機能です」と書いてあるので迷わない)。

(段1・v275 では選んでも鳴り方は変わらず 🐛 に出すだけだった。段2・v276 から鳴り方に効く)
*/

/**
 * 選ばれている方のボタンに印を付け直します。
 *
 * data-beat-multiplier は "near" / "smooth"(v281。v280 までは "march"。v282 で "off" を外した)という文字で、js/beat-multiplier.js の
 * BEAT_MULTIPLIER_MODE_… と同じ値です。dataset では data-beat-multiplier が
 * beatMultiplier という名前で読めます(- の次の文字を大文字にする決まり)。
 */
function refreshBeatMultiplierPanel(){

    const panel = document.getElementById("beat-multiplier-panel");

    if(!panel){ return; }

    panel.querySelectorAll(".connect-choice").forEach(function(button){

        button.classList.toggle(
            "connect-choice-on",
            button.dataset.beatMultiplier === beatMultiplierMode
        );

    });

    /*
    (v295)② の作り直しの段1:② の下に「今の一覧・マイピッチなら、◯〜◯ の間で選べます」を出します
    (js/beat-multiplier.js の 3-3. の節。表示だけで、鳴り方は変わりません)。
    typeof で確かめるのは、あちらが読み込めなかった時にも、この画面の印付けまで止まらないようにするため。
    */
    if(typeof refreshSmoothPitchWindowNote === "function"){ refreshSmoothPitchWindowNote(); }

}

function openBeatMultiplierPanel(){

    const panel = document.getElementById("beat-multiplier-panel");

    if(!panel){ return; }

    refreshBeatMultiplierPanel();

    panel.style.display = "flex";

    const body = panel.querySelector(".license-body");

    if(body){ body.scrollTop = 0; }

}

function closeBeatMultiplierPanel(){

    const panel = document.getElementById("beat-multiplier-panel");

    if(!panel){ return; }

    panel.style.display = "none";

}


// ==========================================================
// 3-3. ノリノリアシスト(v177 / v178で改名・音色を追加)
// ==========================================================
/*
🕺ノリノリRun再生で、マイピッチに合わせて音を鳴らすかを選びます。

【名前について】
竹弘の命名(2026-09-05):「この機能を一旦『ノリノリアシスト』と
命名したい」。⚠️ 変えたのは**画面に出る名前だけ**で、ファイル名
(js/metronome.js)や変数名は metronome のままにしています。
「一旦」という言葉どおり、呼び名が変わってもコードを直さずに
済むようにするためです。

【なぜ設定画面に置いたか】
竹弘の指示:「ON、OFFは設定ボタンにてお願いします」。
上半分の画面は10等分の窮屈な作りで、ボタンを1つ足すと他の段が
潰れます(「曲の繋ぎ方」を設定に入れたのと同じ理由)。

【なぜON/OFFなのに画面を開く形にしたか】
メニューを押しただけで切り替わる形(トグル)にもできますが、
2つ理由があって画面を開く形にしました。

  ① いま鳴る設定なのかが、開けば一目で分かる
  ② 音色の選択(v178)のように、後から増える設定を置く場所が要る

実際に鳴らす処理は js/metronome.js にあります。
*/

/**
 * 選ばれている方のボタンに印を付け直します。
 *
 * この画面には**2つのグループ**(鳴らすかどうか / 音色)があります。
 * どちらも .connect-choice というクラスを共有しているので、
 * **どちらのグループのボタンかは data-* の有無で見分けます。**
 */
function refreshMetronomePanel(){

    const panel = document.getElementById("metronome-panel");

    if(!panel){ return; }

    panel.querySelectorAll(".connect-choice").forEach(function(button){

        /*
        鳴らすかどうかのボタン。

        data-metronome は "on" か "off" という**文字**です。
        metronomeEnabled は true/false なので、比べる前に
        同じ形に直します。
        */
        if(button.dataset.metronome){

            const isOn = (button.dataset.metronome === "on");

            button.classList.toggle("connect-choice-on",isOn === metronomeEnabled);

            return;

        }

        // 音色のボタン(v178)。こちらは文字どうしをそのまま比べます
        if(button.dataset.metronomeSound){

            button.classList.toggle(
                "connect-choice-on",
                button.dataset.metronomeSound === metronomeSound
            );

        }

    });

}

function openMetronomePanel(){

    const panel = document.getElementById("metronome-panel");

    if(!panel){ return; }

    refreshMetronomePanel();

    panel.style.display = "flex";

    const body = panel.querySelector(".license-body");

    if(body){ body.scrollTop = 0; }

}

function closeMetronomePanel(){

    const panel = document.getElementById("metronome-panel");

    if(!panel){ return; }

    panel.style.display = "none";

}


// ==========================================================
// 4. ライセンス表示画面(v297 から「一覧 → 押すと全文」の2段)
// ==========================================================
/*
竹弘の相談(2026-11-29):

    「これからもライセンスは増えるかもしれない為、そういった場合、他のアプリではどう記載してますか?」

→ のりの案「一覧 → 押すと全文」(Android の Google のアプリの「オープンソース ライセンス」と同じ形)に
  竹弘「OK 了解です」。くわしい理由は c014.html の #license-panel の上のコメント。

【2つの段】

    一覧(#license-list)   … 開いた時はいつもここから。行(.license-item)を押すと全文へ
    全文(#license-detail) … そのライブラリのライセンス全文。見出しの名前もそのライブラリに変わる

【閉じ方 ―― いちばん上の段を1つだけ閉じる】

    closeLicensePanel() は「今出ている段を1つ閉じる」関数です(v297)。

        全文を出している … 一覧へ戻る(閉じない)
        一覧を出している … 画面を閉じる(v296 までと同じ)

    見出しの ✕ も、下の帯の「<」(js/back-guard.js の closeTopSmallWindowByBack が、この関数を呼ぶ)も、
    同じこの関数を呼びます。だから「<」で全文から一覧へ戻り、もう一度「<」で閉じます
    (v289 の「いちばん上の1つだけ閉じる」と同じ決まり。js/back-guard.js は直していない)。

【全文はその場でファイルから読む】

    押された行の data-license-file(lib/<名前>-LICENSE.md)を fetch で読み、<pre> に入れます。
    fetch は「サーバー(や Service Worker のしまっている箱)からファイルを取ってくる」命令です。
    そのファイルは sw.js の ASSETS に登録してあるので、圏外でもしまってある箱から読めます。
    ⚠️ 読めなかった時(ASSETS に入れ忘れた・ファイルがサーバーに無い)は、全文の場所に
       「読み込めませんでした」と配布元を出し、🐛 に理由を残します。画面が空のまま固まらないためです。
*/

/*
全文を読みに行くたびに1つ増やす番号です。
読み終わる前に一覧へ戻って別の行を押した時、先に頼んだ方が後から届いても、
番号が今のものと違えば捨てます(違うライブラリの全文が出る事故を防ぐ)。
*/
let licenseDetailRequestNo = 0;

/*
一覧のスクロールの位置(px)。全文から一覧へ戻った時に、押した行のあたりへ戻すために控えます。
*/
let licenseListScrollTop = 0;

function openLicensePanel(){

    const panel = document.getElementById("license-panel");

    if(!panel){ return; }

    // 開いた時は、いつも一覧から
    showLicenseList();

    panel.style.display = "flex";

    /*
    前回開いた時のスクロール位置が残らないよう、先頭に戻します。
    竹弘がソートの時に指摘した「見たいのは頭からなのに途中から
    始まる」のと同じ理屈で、開いた時は必ず1行目から読めるように
    しておきます。
    */
    const body = panel.querySelector(".license-body");

    if(body){ body.scrollTop = 0; }

}

/**
 * 今出ている段を1つ閉じます(上の【閉じ方】)。全文なら一覧へ戻り、一覧なら画面を閉じます。
 *
 * ⚠️ js/back-guard.js が「<」の時に、この名前で呼びます(関数の名前を文字で持っている)。
 *    名前を変える時は、あちらの一覧も一緒に直すこと。
 */
function closeLicensePanel(){

    const panel = document.getElementById("license-panel");

    if(!panel){ return; }

    if(isLicenseDetailShown()){

        showLicenseList();

        const body = panel.querySelector(".license-body");

        if(body){ body.scrollTop = licenseListScrollTop; }

        return;

    }

    panel.style.display = "none";

}

/**
 * 全文の段を出しているかを返します。
 */
function isLicenseDetailShown(){

    const detail = document.getElementById("license-detail");

    return !!detail && detail.style.display !== "none";

}

/**
 * 一覧の段を出します(見出しも「📜 ライセンス」に戻す)。
 */
function showLicenseList(){

    const list   = document.getElementById("license-list");
    const detail = document.getElementById("license-detail");
    const title  = document.getElementById("license-title");

    if(list){ list.style.display = ""; }
    if(detail){ detail.style.display = "none"; }
    if(title){ title.textContent = "📜 ライセンス"; }

    /*
    読みに行っている途中の全文があれば、届いても捨てます(番号を進める)。
    */
    licenseDetailRequestNo++;

}

/**
 * 一覧の行が押された時。その行のライブラリの全文の段を出します。
 *
 * @param {HTMLElement} item … 押された行(.license-item。data-license-* を持っている)
 */
async function openLicenseDetail(item){

    const list   = document.getElementById("license-list");
    const detail = document.getElementById("license-detail");
    const title  = document.getElementById("license-title");
    const info   = document.getElementById("license-detail-info");
    const text   = document.getElementById("license-detail-text");
    const body   = document.querySelector("#license-panel .license-body");

    if(!item || !list || !detail || !text){ return; }

    const file = item.dataset.licenseFile || "";
    const name = item.dataset.licenseName || "";
    const type = item.dataset.licenseType || "";
    const url  = item.dataset.licenseUrl  || "";

    // 一覧のどこを見ていたかを控えてから、全文の段へ
    if(body){ licenseListScrollTop = body.scrollTop; }

    list.style.display   = "none";
    detail.style.display = "";

    if(title){ title.textContent = "📜 " + name; }

    /*
    頭の2行(ライセンスの種類・配布元)。c014.html の .license-detail-info が、文字の中の改行(\n)で行を分けます。
    ⚠️ textContent に入れます(innerHTML に入れない)。文字はそのまま文字として出ます。
    */
    if(info){ info.textContent = "ライセンス : " + type + "\n配布元 : " + url; }

    text.textContent = "読み込んでいます…";

    if(body){ body.scrollTop = 0; }

    // 上の licenseDetailRequestNo の説明
    licenseDetailRequestNo++;

    const requestNo = licenseDetailRequestNo;

    try{

        const response = await fetch(file);

        /*
        response.ok は「サーバーが『ありました』と答えたか」です。ファイルが無い時(404)も fetch そのものは
        成功するので、ここで確かめます。
        */
        if(!response.ok){ throw new Error("HTTP " + response.status); }

        const fullText = await response.text();

        // 読み終わる前に一覧へ戻った・別の行を押した → 捨てる
        if(requestNo !== licenseDetailRequestNo){ return; }

        text.textContent = fullText;

    }
    catch(error){

        if(requestNo !== licenseDetailRequestNo){ return; }

        text.textContent =
            "ライセンスの全文を読み込めませんでした。\n" +
            "配布元のページでご確認ください。\n" + url;

        console.error(
            "ライセンスの全文を読み込めませんでした :",
            file,
            error && error.name,
            error && error.message
        );

    }

}


// ==========================================================
// 5. ボタンの結び付け
// ==========================================================

(function bindSettingsButton(){

    const button = document.getElementById("settings-btn");

    if(!button){ return; }

    button.addEventListener("click",function(event){

        /*
        stopPropagation は「このタップを親の要素へ伝えない」という
        命令です。これが無いと、下で登録している「画面のどこかが
        タップされたらメニューを閉じる」処理にもこのタップが届き、
        開いた瞬間に閉じてしまいます。
        */
        event.stopPropagation();

        if(isSettingsMenuOpen()){
            closeSettingsMenu();
        }
        else{
            openSettingsMenu();
        }

    });

    // メニューの外側をタップしたら閉じます
    document.addEventListener("click",function(event){

        if(!isSettingsMenuOpen()){ return; }

        const menu = document.getElementById("settings-menu");

        // メニューの中を押した時は閉じません(項目を選んだ時は別途閉じます)
        if(menu && menu.contains(event.target)){ return; }

        closeSettingsMenu();

    });

    /*
    ライセンス画面の閉じるボタン(✕)。
    (v297)全文を出している時は一覧へ戻り、一覧の時は閉じます(closeLicensePanel の【閉じ方】)。
    */
    const closeBtn = document.getElementById("license-close-btn");

    if(closeBtn){
        closeBtn.addEventListener("click",function(){
            closeLicensePanel();
        });
    }

    /*
    (v297)ライセンスの一覧の行。押すと、そのライブラリの全文の段へ進みます。
    行を1つずつ書かず、まとめて耳を付けています(曲の繋ぎ方の選択肢と同じ)。
    ライブラリが増えても、c014.html に行を1つ足すだけで、ここは直さずに済みます。
    */
    document.querySelectorAll("#license-panel .license-item").forEach(function(item){

        item.addEventListener("click",function(){
            openLicenseDetail(item);
        });

    });

    // 曲の繋ぎ方の画面(v172)
    const connectCloseBtn = document.getElementById("connect-close-btn");

    if(connectCloseBtn){
        connectCloseBtn.addEventListener("click",function(){
            closeConnectPanel();
        });
    }

    /*
    長さの選択肢(16拍 / 8拍)。

    ボタンを1つずつ書かず、まとめて耳を付けています。将来
    選択肢が増えても、HTMLに1行足すだけでここは直さずに済みます。
    */
    document.querySelectorAll("#connect-panel .connect-choice").forEach(function(button){

        button.addEventListener("click",function(){

            /*
            setConnectStyle(js/connect.js)は保存まで済ませます。
            await せずに呼んでいるのは、保存の完了を待たなくても
            画面と次の接続には即座に効くためです(設定の値そのものは
            この関数の中で先に切り替わります)。
            */
            if(button.dataset.connectStyle === "head"){

                /*
                頭出し接続(v190)。拍数を使わない繋ぎ方なので、前の値を
                そのまま渡して**種類だけ**を切り替えます。こうしておくと
                13拍目=0拍目の繋ぎ方に戻した時、竹弘が前に選んでいた
                長さがそのまま残ります。
                */
                setConnectStyle(crossfadeBeats,silenceBeats,CONNECT_STYLE_HEAD);

            }
            else{

                setConnectStyle(
                    Number(button.dataset.beats),
                    Number(button.dataset.silence)
                );

            }

            // 選ばれている印を付け替えます
            refreshConnectPanel();

        });

    });

    // メトロノームの画面(v177)
    const metronomeCloseBtn = document.getElementById("metronome-close-btn");

    if(metronomeCloseBtn){
        metronomeCloseBtn.addEventListener("click",function(){
            closeMetronomePanel();
        });
    }

    /*
    「鳴らすかどうか」と「音色」の選択肢(v178)。

    2つのグループのボタンをまとめて拾い、**押されたボタンが
    どちらのグループのものかは data-* の有無で見分けます。**
    グループごとに querySelectorAll を書くより、選択肢が増えた時に
    直す場所が少なくて済みます。

    setMetronomeEnabled / setMetronomeSound(js/metronome.js)は
    保存まで済ませます。await せずに呼んでいるのは、保存の完了を
    待たなくても音と画面には即座に効くためです(繋ぎ方の設定と同じ)。
    */
    document.querySelectorAll("#metronome-panel .connect-choice").forEach(function(button){

        button.addEventListener("click",function(){

            if(button.dataset.metronome){

                setMetronomeEnabled(button.dataset.metronome === "on");

            }
            else if(button.dataset.metronomeSound){

                setMetronomeSound(button.dataset.metronomeSound);

            }

            // 選ばれている印を付け替えます
            refreshMetronomePanel();

        });

    });

    // 拍倍率の画面(v275)
    const beatMultiplierCloseBtn = document.getElementById("beat-multiplier-close-btn");

    if(beatMultiplierCloseBtn){
        beatMultiplierCloseBtn.addEventListener("click",function(){
            closeBeatMultiplierPanel();
        });
    }

    /*
    2つの選択肢(なるべく1倍の近く / なるべくなめらかに。v281 で2つ目を置き換えた。v282 で OFF を外した)。

    setBeatMultiplierMode(js/beat-multiplier.js)は保存まで済ませます。await せずに
    呼んでいるのは、保存の完了を待たなくても画面には即座に効くためです(上の2つの画面と同じ)。

    ⚠️ js/beat-multiplier.js はこのファイルより後に読み込みますが、ここで使うのはボタンを
       押した時(関数の中)だけなので、読み込みの順番は関係ありません。
    */
    document.querySelectorAll("#beat-multiplier-panel .connect-choice").forEach(function(button){

        button.addEventListener("click",function(){

            setBeatMultiplierMode(button.dataset.beatMultiplier);

            // 選ばれている印を付け替えます
            refreshBeatMultiplierPanel();

        });

    });

})();
