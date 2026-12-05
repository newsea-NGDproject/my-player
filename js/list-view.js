/*
======================================================================
 list-view.js ── 曲一覧の描画

----------------------------------------------------------------------

【このファイルの役割】

 画面下半分の曲一覧に、1曲ずつの行を作って並べます。
 legacy(ver8.5-gemini)のOFSモジュールから移植し、
 file_path基準だったものを track_id 基準に置き換えたものです。

   renderList()        … 一覧を全部作り直す(起動時に1回だけ)
   createRowElement()  … 1曲分の行を作る
   refreshRow()        … 解析が終わった曲の行「だけ」を差し替える

 1行の見た目は次の構成です。

   [再生ボタン] [ 曲情報エリア ] [ジャケット] [並び替えボタン]
                     ↑
              1行目 … タイトル
              2行目 … 曲の長さ + 空白 + アーティスト名

 他は、表示する文字を作る小さな部品です
 (buildTitleText / buildMetaHtml / formatDuration / escapeHtml)。

 どのジャケットを出すかの判断(getTrackCover / getTrackCoverBig)もここにあります。
 ジャケットの経緯 → devlog/ジャケ写.md

----------------------------------------------------------------------

【他のファイルとの関係】

 このファイルの関数は、次のファイルの関数を呼び出します。

   playTrack()            → player.js
   bindDragAndDropEvents()→ drag-sort.js
   draggingRow(変数)     → drag-sort.js

 逆に、このファイルの refreshRow() は metadata.js から呼ばれます。
 (解析が1曲終わるたびに、その行の表示を最新にするため)

 経緯 → devlog/画面とその他.md(曲一覧を今の曲へ。v255〜v256)・devlog/ジャケ写.md(getTrackCover)
======================================================================
*/


function renderList(){

    menuListEl.innerHTML = "";

    /*
    曲が1曲も無い時の案内です。

    (v307)v306 までは「c013の「Musicフォルダ確認」から曲を登録してください。」でしたが、
    c013 は v305(起動の画面を c014 の1枚に)で消したので、今の作りに合わせて書き直しました。

    今の作り:ノリRun は開くたびに Musicフォルダを調べて、新しい曲を登録します(js/main.js の ②)。
    この案内は、次の2つの場面で出ます。どちらにも合う文にしてあります。
        ・初めての起動で、曲をまだ調べている間(調べ終わると一覧が作り直され、この案内は消える)
        ・Musicフォルダに曲が1曲も無い時(曲を入れて開き直せば並ぶ)
    「曲を入れて開き直してください」と書くと、初めての起動で調べている最中の人が、
    開き直してしまうかもしれないので、事実だけを書いています。

    改行は意味の塊で入れています(竹弘の決まり。日本語は放っておくと文字の途中で折れるため)。
    */
    if(currentOrderList.length === 0){
        menuListEl.innerHTML =
            "<div class='empty-message'>まだ曲が登録されていません。<br>" +
            "Musicフォルダの曲は、<br>" +
            "ノリRunを開くたびに調べて登録します。</div>";
        return;
    }

    currentOrderList.forEach(function(trackId){

        /*
        🕺ノリノリRun再生モードでは、ノリ注入済みの曲だけを並べます
        (v163、竹弘の指示)。

            「曲一覧には、ノリ注入曲のみが表示され、曲接続演奏となる」

        繋ぐのに必要なBPMと拍の位置を持っている曲だけが対象なので、
        持っていない曲は、そもそも選べないようにしておきます。

        ⚠️ ここで飛ばすのは**表示だけ**です。並び順そのもの
           (currentOrderList)には手を触れていないので、メインメニューへ
           戻れば竹弘が並べた順のまま全曲が戻ります。
        */
        if(isNoriRunMode){

            const track = libraryMap[trackId];

            if(!track || !hasSavedTapResult(track)){ return; }

        }

        const row = createRowElement(trackId);
        if(row){ menuListEl.appendChild(row); }

    });

}

/*
1曲分の行(.music-row)を作って返します。

renderList()から切り出して独立した関数にしたのは、
メタデータの解析が終わった曲を「その行だけ」差し替えたいためです。

【なぜ「その行だけ」にこだわるのか】
OFS Ver1.1(legacy)では、1曲解析するたびにリスト全体を作り直して
いました。100曲だと延べ5,050回も行を作ることになり、曲数が増えるほど
二次関数的に重くなります(いわゆるO(n²)問題)。
1曲=1行だけ差し替えれば、何百曲になっても速度が落ちません。
*/
function createRowElement(trackId){

    const track = libraryMap[trackId];
    if(!track){ return null; }

    const row = document.createElement("div");
    row.className = "music-row";
    row.dataset.trackId = trackId;

    /*
    いま鳴っている曲なら、ここで印を付けておきます(v185)。

    【なぜ行を作る時にも必要なのか ―― markPlayingRow だけでは足りない】

    曲一覧は、並び替え・モードの切り替え・検索・メタデータの解析などで
    **何度も作り直されます。** 作り直した行はまっさらな状態なので、
    印を付け直さないと**鳴っている最中に色だけ消えます。**

    「曲が変わった時に印を付け替える(markPlayingRow)」と
    「行を作る時に今の状態を反映する(ここ)」の**両方**があって、
    はじめてどんな場面でも色が正しく出ます。
    */
    if(trackId === currentTrackId){

        row.classList.add("music-row-playing");

    }

    /*
    再生できないと分かっている曲は、行ごと薄いグレーにします(v110)。

    竹弘の指示:
        「可能なら薄いグレーアウトを絵文字含むその1曲に掛けて欲しい」

    CSSの .excluded は行全体の透明度を下げる指定なので、中にある
    絵文字(🛌)もジャケット画像も、まとめて薄くなります。文字色を
    1つずつ変えていく必要はありません。

    excluded という状態を「クラス名」で表しておくと、見た目の調整は
    CSS側だけで完結します。JSは「この曲は除外中である」と伝える
    だけで済み、両者の役割がはっきり分かれます。
    */
    const excluded = isExcluded(track);

    if(excluded){
        row.classList.add("excluded");
    }

    row.innerHTML =
        "<button class='square-btn norinori-btn'>" + buildNoriIcon(track) + "</button>" +
        "<button class='favorite-btn'>" + buildFavoriteIcon(track) + "</button>" +
        "<div class='info-area'>" +
            "<div class='text-block'>" +
                "<div class='info-line line-title'>" +
                    "<span class='scroll-text'>" + escapeHtml(buildTitleText(track)) + "</span>" +
                "</div>" +
                "<div class='info-line line-meta'>" +
                    "<span class='artist-text'>" + buildMetaHtml(track) + "</span>" +
                "</div>" +
            "</div>" +
        "</div>" +
        "<button class='square-btn sort-handle'>" +
            "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'>" +
                "<line x1='12' y1='2' x2='12' y2='22'></line>" +
                "<polyline points='7 7 12 2 17 7'></polyline>" +
                "<polyline points='7 17 12 22 17 17'></polyline>" +
            "</svg>" +
        "</button>";

    /*
    一番左のボタンは「ノリ注入ボタン」です(nori.js が担当)。

    ノリRunの一番の売りになる部分で、押すと 🛌(寝ている)から
    🕺(踊っている)へ変わり、その曲がノリ注入済みであることを表します。
    */
    const noriBtn = row.querySelector(".norinori-btn");

    /*
    除外中の曲には、ノリ注入ボタンを働かせません(v110、竹弘の指示)。

    鳴らない曲にノリを注入しても意味がないうえ、ノリ注入は
    一度きりで取り消せない操作(nori.js の一方通行)なので、
    間違って押してしまうと元に戻せなくなるためです。

    押しても何も起きないよう、そもそも click の受付を登録して
    いません。あわせて disabled を付けているのは、ブラウザに
    「このボタンは今使えない」と伝えるためです。押した時の
    色の変化も止まるので、反応しないことが指先で伝わります。
    */
    if(excluded){

        noriBtn.disabled = true;

    }
    else{

        noriBtn.addEventListener("click",function(){
            injectNori(trackId,noriBtn);
        });

    }

    /*
    お気に入りボタン(☆/⭐)は favorite.js が担当します。
    ノリ注入と違い、何度でもON/OFFを切り替えられます。
    */
    const favoriteBtn = row.querySelector(".favorite-btn");

    favoriteBtn.addEventListener("click",function(){
        toggleFavorite(trackId,favoriteBtn);
    });

    /*
    曲情報エリア(1行目のタイトル / 2行目の曲長+アーティスト)を
    タップすると、次の2つを同時に行います。

      ① 長い文字を横スクロールさせて全文を見せる
      ② その曲を再生する

    【なぜ1つのタップに2つの働きを持たせるのか】

    v78で一番左のボタンがノリ注入ボタンになったため、再生の操作を
    どこに置くかを決める必要がありました。竹弘の判断で、もともと
    全文表示に使っていたこのエリアに再生も持たせています。

        「再生選択した時に同時にスクロールを始めるギミックは、
          何もユーザーの機能を阻害するものはなく、見た目にも良い」

    確かに、押した曲の文字が流れ出すので「今これを選んだ」と
    目で分かる利点もあります。
    */
    const lineTitle = row.querySelector(".line-title");
    const lineMeta = row.querySelector(".line-meta");

    lineTitle.addEventListener("click",function(){
        triggerMarquee(lineTitle);
        playTrack(trackId);
    });

    lineMeta.addEventListener("click",function(){
        triggerMarquee(lineMeta);
        playTrack(trackId);
    });

    /*
    ジャケット画像は、取得できている曲にだけ差し込みます。

    上のinnerHTMLに混ぜず、あとから要素として追加しているのには
    理由があります。画像を表示するには一時URLを作る必要があり、
    そのURLは使い終わったら必ず解放しなければならないためです
    (createJacketImage の解説を参照)。
    */
    /*
    ⚠️ **曲一覧の見た目は v207 でも変えていません**(竹弘の指定:
       「曲一覧は今のまま。ジャケがあれば表示、無ければ何も置かない」)。
       変えたのは「どの画像を出すか」の1点だけで、差し替えを作った曲は
       ここにも差し替えが出ます(上半分・ロック画面・特大表示と同じ絵)。
    */
    const rowCover = getTrackCover(track);

    if(rowCover){
        const infoArea = row.querySelector(".info-area");
        infoArea.appendChild(createJacketImage(rowCover));
    }

    /*
    除外中の曲は、ドラッグで動かせないようにします(v110、竹弘の指示)。

    「常に一覧の一番下」という約束を、手で動かして破れてしまっては
    意味がないためです。掴めるのに離すと戻される作りにすると、
    操作しているのに言うことを聞かない、という嫌な感触になります。
    最初から掴めない方が、はっきりしていて分かりやすい。

    やり方は単純で、ドラッグの受付(bindDragAndDropEvents)を
    登録しないだけです。ボタン自体は残しますが、上の .excluded に
    よって薄く表示されるので、触れないことは見て分かります。
    */
    if(!excluded){

        const sortHandle = row.querySelector(".sort-handle");
        bindDragAndDropEvents(row,sortHandle);

    }

    return row;

}

/**
 * その曲で「表示すべきジャケット」を1つ返します(v207で新設)。
 *
 * 【なぜこの関数が要るのか】
 *
 * v207から、ジャケットの置き場所が2つになりました。
 *
 *     cover_art        … 音楽ファイルに埋め込まれていた本物のジャケット
 *                        **絶対に上書きしない**(竹弘の指定)
 *     cover_art_custom … 竹弘がカメラや写真フォルダから作った差し替え
 *
 * 表示のルールは一本だけです ――「**差し替えがあればそちらを使う**」。
 *
 * ⚠️ **この判断を1か所にまとめているのが肝心です。** ジャケットを
 *    表示している場所は4つあり(曲一覧・上半分・ロック画面・特大表示)、
 *    それぞれが `track.cover_art_custom || track.cover_art` と
 *    書いていたら、**1か所直し忘れた時にそこだけ古い絵が出ます。**
 *    デッキに何かを当てる時は両方に当てる(v193-v196の教訓)のと
 *    同じ考え方で、読む口を1つにしておきます。
 *
 * ⚠️ 『オリジナルジャケット』ボタンは `cover_art_custom` を**消す**
 *    だけで元に戻ります。この関数が自動的に cover_art を返すためで、
 *    「今どちらを表示中か」という旗を別に持つ必要がありません。
 *
 * ⚠️ (v260〜v261 = ①-2)元のジャケットも自作ジャケットも、大きさ違いの箱を
 *    2つずつ持つようになりました(元 = 160点 + 480点 / 自作 = 160点 + 1080点まで)。
 *    この関数が返すのは、いつも**小さい方(160点)**で、使うのは曲一覧だけです。
 *    大きく見せる場所(上半分・ロック画面・特大表示)は、すぐ下の
 *    getTrackCoverBig() で大きい方を使います。
 *
 * @param  {Object} track … libraryMap から取り出した1曲分のデータ
 * @return {Blob|null}    … 表示に使う画像。どちらも無ければ null
 */
function getTrackCover(track){

    if(!track){ return null; }

    /*
    ---- v210で足した「どちらを使うか」の旗 ----

    cover_art_use が "original" なら、自作ジャケットを持っていても
    **元のジャケットを出します。**

    ⚠️⚠️ **v207では「旗は持たない方が安全」と書きましたが、撤回します。**

    竹弘の指摘(2026-09-21):

        「カメラ写真をセットした後、オリジナルに戻すと、カメラ写真を
          破棄してしまうので、(マイファイルで選択した写真)か
          (カメラ写真)に戻せる機能を追加したい」

    v209までは「オリジナルに戻す＝自作を削除する」という作りでした。
    旗が無いぶん食い違いは起きませんが、**戻した瞬間に自作ジャケが
    永久に失われます。** 苦労して撮った写真が消えるのは、食い違いより
    ずっと困ります。

    → 自作は消さずに残し、**どちらを見せるかだけ**を旗で切り替えます。

    ⚠️ 旗が "original" でも、**元のジャケットを持っていない曲**では
       意味がありません。その場合は下へ落ちて自作を返します
       (「&& track.cover_art」がその番人です)。
    */
    if(track.cover_art_use === "original" && track.cover_art){
        return track.cover_art;
    }

    /*
    旗が無い曲(v209までに作った曲、および自作していない曲)は、
    今までどおり「自作があればそちら、無ければ元」です。
    */
    return track.cover_art_custom || track.cover_art || null;

}

/**
 * 大きく見せる場所(上半分・ロック画面・特大表示)で出すジャケットを1つ返します
 * (v260 = ①-2 で特大表示用に作り、v261 で上半分・ロック画面も使うようにした)。
 *
 * **どちらの絵を出すか(元か自作か)は、getTrackCover() に決めさせます。**
 * この関数がするのは、決まった方の「大きい方の箱があれば、そちらに差し替える」だけです。
 * 判断の式を2か所に書かないためです(CLAUDE.md の「決めるのは1か所」)。
 *
 *     getTrackCover の答え     この関数の答え
 *     元のジャケット(160点)   → 中くらいの箱(cover_art_mid。480点)。まだ無ければ160点のまま
 *                               (特大表示は、開いた後に曲のファイルから読み直す。js/jacket.js「3-1.」)
 *     自作の小さい箱(160点)   → 大きい箱(cover_art_custom_big。1080点まで)。まだ無ければ小さい箱のまま
 *     無し                     → null
 *
 * ⚠️ 大きい方の箱がまだ無いのは、起動時の取り直し(js/metadata.js の analyzeCoverArt・
 *    arrangeCustomCoverBoxes)がその曲まで済んでいない間だけです。
 * ⚠️ 名前に Big と付いているのは、最初は特大表示だけが使っていたためです(v260)。
 *
 * @param  {Object} track … libraryMap から取り出した1曲分のデータ
 * @return {Blob|null}
 */
function getTrackCoverBig(track){

    const cover = getTrackCover(track);

    if(cover && cover === track.cover_art_custom && track.cover_art_custom_big){
        return track.cover_art_custom_big;
    }

    if(cover && cover === track.cover_art && track.cover_art_mid){
        return track.cover_art_mid;
    }

    return cover;

}

/**
 * ジャケット画像の<img>要素を作ります。
 *
 * 【一時URLと、その後始末について】
 *
 * DBに保存されているのはBlob(ファイルの実体)で、そのままでは
 * <img>のsrcに指定できません。URL.createObjectURL() を使うと
 * 「このブラウザの中だけで通用する一時的なURL」が発行され、
 * それを指定することで画像として表示できます。
 *
 * ただしこの一時URLは、作った分だけブラウザがメモリを確保し続け、
 * 明示的に解放するまで居座ります。竹弘のライブラリは369曲あるので、
 * 解放を忘れると画面を開くたびにメモリを食いつぶしていきます。
 *
 * そこで、画像の表示が終わった瞬間(onload)に解放しています。
 * 表示に使い終わった後なので、解放しても画像は消えません。
 * 読み込みに失敗した時(onerror)も同様に解放します。
 */
function createJacketImage(blob){

    const img = document.createElement("img");
    img.className = "jacket-img";

    const objectUrl = URL.createObjectURL(blob);

    img.onload = function(){
        URL.revokeObjectURL(objectUrl);
    };

    img.onerror = function(){
        URL.revokeObjectURL(objectUrl);
    };

    img.src = objectUrl;

    return img;

}

/*
1行目に出す文字を決めます。

竹弘の指示:
    「タイトルが取得できない時は、ファイル名を表示する仕様とします」

c013の登録時点で title には file_name が入っているため、
通常はそのままでも表示できますが、タグ解析で空文字が
入ってしまった場合の保険としても || で受け止めています。
*/
function buildTitleText(track){
    return track.title || track.file_name || "(名称不明)";
}

/*
2行目に出すHTMLを組み立てます。

竹弘の指示:
    「1行目をタイトル、2行目を曲長さ(時分秒対応**.**.**)表示の後ろに
      1ブランク空けてアーティスト名とする」
    「アーティスト名が取得できない時は、何も表示しません」

曲の長さだけ数字の幅を揃えたい(.duration-text)ので、
文字列ではなくHTMLとして組み立てています。
*/
function buildMetaHtml(track){

    const durationText = formatDuration(track.duration);
    const artistText = track.artist || "";

    let html = "";

    if(durationText !== ""){
        html = "<span class='duration-text'>" + durationText + "</span>";
    }

    if(artistText !== ""){
        // 曲の長さとアーティスト名の間に、指示通り空白を1つ入れます。
        // &nbsp; ではなく通常の空白でよいのは、HTMLの空白が詰められるのは
        // 「連続した空白」の場合だけで、1つなら維持されるためです。
        if(html !== ""){ html = html + " "; }
        html = html + escapeHtml(artistText);
    }

    return html;

}

/*
秒数を「時.分.秒」の文字列に変換します。

竹弘の指示により、区切り文字は一般的な「:」ではなく「.」を使います。
1時間未満の曲は「分.秒」の2枠、1時間を超える曲だけ「時.分.秒」の3枠。

    222秒   → "03.42"
    725秒   → "12.05"
    3872秒  → "1.04.32"

まだ解析していない(duration が 0)場合は空文字を返し、
2行目には何も表示しません。解析が済んだ時点で数字が現れます。
*/
function formatDuration(seconds){

    // 数値として扱えない値・0以下・無限大(Infinity)を弾きます。
    // isFiniteは「ちゃんと有限の数値か」を判定する標準関数です。
    if(!seconds || !isFinite(seconds) || seconds <= 0){
        return "";
    }

    const total = Math.round(seconds);

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;

    // padStart(2,"0") は「2桁になるまで先頭に0を足す」という命令です。
    // (例: "5" → "05")
    function pad2(value){
        return String(value).padStart(2,"0");
    }

    if(hours > 0){
        return hours + "." + pad2(minutes) + "." + pad2(secs);
    }

    return pad2(minutes) + "." + pad2(secs);

}

/*
HTMLとして表示する文字に、曲名由来の記号(<や>など)が
含まれていても崩れないようにする、簡易的なエスケープ関数です。
*/
function escapeHtml(text){
    return String(text)
        .replace(/&/g,"&amp;")
        .replace(/</g,"&lt;")
        .replace(/>/g,"&gt;");
}

// 長いタイトル/アーティスト名をタップした時、横スクロールで見せます。
function triggerMarquee(areaElement){

    const textElement = areaElement.firstElementChild;
    textElement.classList.remove("scroll-active");
    void textElement.offsetWidth;

    const areaWidth = areaElement.offsetWidth;
    const textWidth = textElement.scrollWidth;
    const speed = 50;

    let scrollDistance = textWidth > areaWidth ? textWidth - areaWidth + 20 : textWidth * 0.6;
    const duration = (scrollDistance + areaWidth) / speed;

    textElement.style.setProperty("--scroll-x","-" + scrollDistance + "px");
    textElement.style.setProperty("--scroll-duration",duration + "s");
    textElement.classList.add("scroll-active");

    textElement.addEventListener("animationend",function(){
        textElement.classList.remove("scroll-active");
    },{once:true});

}

/**
 * いま鳴っている曲の行に、印を付け替えます(v185)。
 *
 * 竹弘の要望(2026-09-05):
 *     「下半分の曲一覧で再生中の曲が分かるように。
 *       曲の角丸の外枠線に色が欲しい」
 *
 * js/upper-area.js の showNowPlaying() から呼ばれます。**曲が変わる
 * 瞬間に必ず通る場所**なので、手で選んだ時も、自動で次へ進んだ時も、
 * 接続で入れ替わった時も、ここ1か所で追従できます。
 *
 * ⚠️ 行を作り直す側(createRowElement)にも同じ判定が要ります。
 *    理由はあちらのコメントに書いてあります。
 *
 * @param {string} trackId - いま鳴っている曲(何も鳴っていなければ空でも可)
 */
function markPlayingRow(trackId){

    /*
    まず、前に印が付いていた行から外します。

    「今その印が付いている行」だけを探すので、369行すべてを見る
    必要がありません(querySelectorAll はクラス名で直接引けます)。
    */
    const marked = menuListEl.querySelectorAll(".music-row-playing");

    marked.forEach(function(row){

        row.classList.remove("music-row-playing");

    });

    if(!trackId){ return; }

    /*
    ⚠️ ここでは一覧を動かしません(印を付け替えるだけ)。

    v255 で「曲が変わったら、一覧を今の曲へ自動で付いていかせる」呼び出しを
    ここに置きましたが、竹弘が使ってみて外しました(v256、2026-10-26):

        竹弘:「🎵 ジャンプ機能が便利すぎて、しかも動きもよくてこれだけで
               いいです。自動スクロールして再生曲に戻ってくるのが、
               なんだかお節介機能に思えてきた」

    今の曲を見たい時は、🐇の右上の 🎵 で飛びます(js/list-follow.js)。
    */

    // 新しく鳴り始めた曲の行に付けます
    const rows = menuListEl.querySelectorAll(".music-row");

    for(const row of rows){

        if(row.dataset.trackId === trackId){

            row.classList.add("music-row-playing");

            return;

        }

    }

    /*
    見つからないことがあります。🕺ノリノリRun再生では注入済みの曲しか
    並んでいないので、メインメニューから未注入の曲を持ち込んだ時などです。
    その場合は**どの行にも印が付かない**のが正しい状態なので、
    ここでは何もしません。
    */

}

/**
 * 指定した曲の行だけを作り直して差し替えます。
 *
 * メタデータの解析が1曲終わるたびに metadata.js から呼ばれます。
 */
function refreshRow(trackId){

    /*
    querySelectorに文字列を埋め込む方式は、track_idに記号が
    含まれていた場合に壊れる恐れがあるため、
    地道に全行を見て一致するものを探しています。
    (曲数が数百でも、DOMを作り直すより軽い処理です)
    */
    const rows = menuListEl.querySelectorAll(".music-row");

    let targetRow = null;

    for(const row of rows){
        if(row.dataset.trackId === trackId){
            targetRow = row;
            break;
        }
    }

    if(!targetRow){ return; }

    /*
    掴んでドラッグしている最中の行は差し替えません。
    浮遊中の行を作り直すと、指との位置関係や
    並び替えの状態が壊れてしまうためです。

    draggingRow は drag-sort.js が持っている変数です。
    */
    if(targetRow === draggingRow){ return; }

    const newRow = createRowElement(trackId);
    if(!newRow){ return; }

    // replaceWith は「この要素を別の要素と入れ替える」標準の命令です。
    targetRow.replaceWith(newRow);

}
