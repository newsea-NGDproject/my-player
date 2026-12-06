/*
======================================================================
 player.js ── 曲の再生

----------------------------------------------------------------------

【このファイルの役割】

 曲一覧の再生ボタン(▶️)を押した時に、その曲を再生します。

   playTrack()         … 指定した曲を再生する
   "error" の受け口    … 再生中にエラーが起きた時の受け止め

 なお、ここでの再生は「普通の速さで鳴らすだけ」です。
 本命であるビートマッチング(設定BPMに合わせた再生・曲間の接続)は
 まだ未実装で、今後このファイルの隣に別のJSファイルとして
 追加していく予定です。

----------------------------------------------------------------------

【なぜ毎回ファイルの権限を確認し直すのか】

 track.file_handle は、c013でMusicフォルダをスキャンした時に
 取得した「ファイルへの取っ手(FileSystemFileHandle)」です。

 この取っ手はIndexedDBに保存できますが、ページを開き直すと
 JavaScriptの実行状態がリセットされるため、
 「前に許可をもらったこと」がそのまま引き継がれるとは限りません。

 c013でもこれが原因の不具合に苦しんだので、ファイルを開く前には
 必ず queryPermission → (必要なら)requestPermission の順で
 確認し直す作りに統一しています。
 metadata.js の解析処理も全く同じパターンです。
======================================================================
*/


/*
再生中の一時URLの管理は、v168で js/deck.js へ引っ越しました。

【なぜここから無くなったのか】

v167まではこのファイルに currentObjectUrl という変数が1つあり、
「今鳴っている曲の一時URL」を覚えていました。デッキが1枚だった頃は
それで正しかったのですが、STEP5で2曲を同時に鳴らすと、**次の曲を
載せた瞬間に、まだ鳴っている前の曲のURLを解放してしまい、音が
壊れます。**

そこで「どのデッキがどのURLを使っているか」をデッキごとに覚える
台帳(deck.js の deckObjectUrls)へ移し、このファイルからは
setDeckSource() を呼ぶだけにしました。解放のタイミングを
1か所にまとめておくためです。
*/

/*
今どの曲を選んで再生しているかを覚えておく変数です(v80で追加)。

【なぜ必要になったか】

曲情報エリアは1行目(タイトル)と2行目(曲長+アーティスト)に
分かれていて、どちらをタップしても再生できます。
しかし同じ曲の別の行を続けてタップすると、そのたびに曲が
頭から流れ直してしまっていました。

竹弘の要望:
    「同曲の為、曲の再生し直しをしないように変更をお願いしたい。
      曲を最初から流したい時は、一旦ストップボタンで止めて、
      再度曲をタップする方式に変更したい」

そこで「今鳴っている曲」を覚えておき、同じ曲がまたタップされた
時は何もしないようにしました。長いタイトルを読むために何度
タップしても、曲は途切れません。
*/
let currentTrackId = null;


/**
 * 指定したtrack_idの曲を再生します。
 *
 * track.file_handle は c013のスキャン時にMusicフォルダから
 * 取得したFileSystemFileHandleです。
 *
 * c013の権限バグと同じ理由(ページ遷移でJSの実行コンテキストが
 * リセットされるため)で、ここでも必ず権限を確認し直してから
 * ファイルを読み込みます。
 *
 * ------------------------------------------------------------------
 * 【戻り値について(v112で追加)】
 *
 *   true  … 音が鳴り始めた
 *   false … 鳴らせなかった(形式非対応・権限切れ・曲データが無い)
 *
 * 連続再生(js/queue.js)が「この曲は駄目だったから次へ進もう」と
 * 判断するために使います。
 *
 * 曲一覧をタップした時の呼び出し(js/list-view.js)は、戻り値を
 * 受け取らずに無視しています。**呼び出す側が使わない戻り値を足しても
 * 何も壊れない**ので、既存のコードは1文字も変えずに済みました。
 * ------------------------------------------------------------------
 */
async function playTrack(trackId){

    // 【開発用調査ログ】原因判明後に削除(CLAUDE.md参照)
    logDebugEvent("playTrack開始 :" + trackId);

    /*
    繋ぐ準備をしていたら、ここで取りやめます(v170)。

    この関数が呼ばれるのは「曲一覧をタップした」「⏭ ⏮ を押した」
    「曲が終わって次へ進んだ」のいずれかで、**どれも今の流れが
    変わる場面**です。予約(setTimeout)を消し忘れると、新しく選んだ曲を
    鳴らしている最中に前の予約が発火し、知らない曲へ切り替わります。

    ⚠️ 接続そのもの(js/connect.js の doConnect)は、この関数を通りません。
       デッキを交代して音量を入れ替えるだけなので、ここで取りやめても
       繋ぎの邪魔にはなりません。
    */
    /*
    音量回路(Web Audio)を用意して、眠っていれば起こします(v174)。

    ⚠️ **ここで呼ぶことに意味があります。** この関数が動くのは、
       竹弘が曲一覧をタップした時など「操作の直後」です。ブラウザは
       操作と関係なく音を鳴らし始めることを禁じているため、回路を
       作るのも起こすのも、操作の中でなければ受け付けられません。

    ⚠️⚠️ **cancelConnect() より前に呼ぶこと(v175で順序を直しました)。**

       v174では下の cancelConnect() の方が先でした。すると回路がまだ
       無い状態で音量を調整することになり、その値が <audio>.volume に
       書き込まれます。直後に回路ができると、以後の音量は GainNode が
       持つため、**<audio>.volume に残った0を誰も1に戻せなくなります。**

       結果、デッキBだけ「シークは動くのに音が出ない」という状態に
       なりました(竹弘の実機報告、2026-09-02)。回路を先に用意して
       おけば、音量の調整は最初から GainNode に入ります。

    2回目以降は、すでにある回路をそのまま使うので何も起きません。
    詳しくは js/deck.js の音量回路のコメントを参照。
    */
    ensureDeckAudioGraph();
    resumeDeckAudio();

    cancelConnect();

    try{

        const track = libraryMap[trackId];

        if(!track || !track.file_handle){

            /*
            alert をやめて console.error だけにしました(v129)。
            理由は下の catch ブロックのコメントにまとめています。
            */
            console.error("曲データが見つかりませんでした(c013で再登録が必要) :",trackId);

            return false;

        }

        /*
        すでに同じ曲が鳴っている場合は、何もせずに戻ります(v80)。

        【判定の考え方】
        「同じ曲」であることに加えて「今まさに鳴っている」ことも
        確かめています。audioPlayer.paused は、止まっている時に
        true になる標準の値です。

        この2つを両方見ているのは、竹弘の要望どおり
        「一旦ストップボタンで止めてから、もう一度曲をタップすれば
          最初から流れる」を成り立たせるためです。
        止めた後は paused が true になるので、この関門を素通りして
        頭から再生されます。

        曲が最後まで流れ切った時も paused は true になるため、
        もう一度タップすればちゃんと頭から鳴り直します。

        なお、この判定より前で止めているのは重い処理(権限の確認や
        ファイルの読み込み)の手前だからです。無駄な処理をせずに済みます。
        */
        if(currentTrackId === trackId && !audioPlayer.paused){

            console.log("すでに再生中です(そのまま続けます) :",track.file_name);

            // 鳴っていることに変わりはないので、成功として返します
            return true;

        }

        // --- 権限を確認し直します(c013と同じパターン) ---
        // 【開発用調査ログ】ここから
        logDebugEvent("queryPermission呼び出し前");
        let permission = await track.file_handle.queryPermission({mode:"read"});
        logDebugEvent("queryPermission結果 :" + permission);

        if(permission !== "granted"){
            logDebugEvent("requestPermission呼び出し前(ユーザー操作が無い状態で呼ぶと失敗しやすい箇所)");
            permission = await track.file_handle.requestPermission({mode:"read"});
            logDebugEvent("requestPermission結果 :" + permission);
        }
        // 【開発用調査ログ】ここまで

        if(permission !== "granted"){

            console.error("この曲へのアクセスが許可されませんでした :",track.file_name);

            return false;

        }

        // 【開発用調査ログ】
        logDebugEvent("getFile呼び出し前");
        const file = await track.file_handle.getFile();
        logDebugEvent("getFile完了");

        /*
        (v290)mp3 なら、MP4 の入れ物に詰め替えます(js/mp3-remux.js)。mp3 以外はファイルのまま。
        Chrome は mp3 の途中へ飛ぶと位置がずれる(竹弘の「あの日の約束」)ので、正確に飛べる形にしてから載せます。

        ⚠️ デッキを交代する前(下の swapActiveDeck より前)に済ませます。詰め替えに失敗した時は、
           今鳴っている曲に触らずに、下の外側の catch で除外の案内を出して戻れるように。
        */
        const source = await prepareDeckSource(file,trackId);

        /*
        ---- 🕺ノリノリRun再生では、鳴らすたびにデッキを交代します(v167) ----

        DJが2台のターンテーブルを交互に使うのと同じです。いま鳴って
        いる方はそのままに、**空いている方へ次の曲を載せて**主役を
        入れ替えます。

        【ここを通るのは「繋がない」場面だけです(v170)】

        曲一覧をタップした時、⏭ ⏮ を押した時、そして接続点を持たない
        曲が終わって次へ進んだ時です。竹弘と確認したとおり、これらは
        どれも「今すぐこの曲を聴きたい」という場面なので、繋がずに
        切り替えます。

        **拍で繋ぐ時はこの関数を通りません。** js/connect.js の
        doConnect() が、前の曲を止めずに音量だけ入れ替えます。

        ⚠️ ここで前の曲を止めているのは、繋がない場面では2曲が同時に
           鳴る意味がないためです。止めずに交代すると、選んだ覚えの
           ない曲が裏で鳴り続けます。

        ⚠️ メインメニューでは交代しません。ずっとデッキAのままなので、
           動きは今までと1ミリも変わりません。竹弘と決めた
           「ノリノリRunで先に試してから移す」順番を守るためです。
        */
        if(isNoriRunMode){

            audioPlayer.pause();

            swapActiveDeck();

            /*
            交代した先のデッキが、前の接続で音量0にされたままかも
            しれません。1に戻してから鳴らします(v170)。

            これを忘れると、繋いだ後に曲一覧をタップした時、
            **無音のまま再生が進む**という分かりにくい不具合になります。

            v174から setDeckVolume() を通します。音量つまみ(GainNode)が
            音量を持つようになったため、<audio>.volume を直に書き換えても
            効かなくなったためです(js/deck.js の音量回路)。
            */
            setDeckVolume(audioPlayer,1);

        }

        // 今どの曲を選んだかを覚えておきます(次に同じ曲がタップされた時の判定用)
        currentTrackId = trackId;

        /*
        いま主役のデッキに、この曲を載せます(v168)。

        setDeckSource()(js/deck.js)は、**このデッキが前に使っていた
        一時URLだけ**を解放してから、新しいURLを作って src に入れます。
        もう一枚のデッキが使っているURLには触れないので、繋いでいる
        最中に前の曲の音が壊れることがありません。

        ⚠️ 順番が大事です。上の swapActiveDeck() より**後**に呼んでいる
           ので、ここでの audioPlayer は「これから鳴らす方」を指して
           います。先に呼ぶと、まだ鳴っている方に次の曲を上書きして
           しまいます。
        */
        setDeckSource(audioPlayer,source,trackId);   // (v290)mp3 は詰め替えた MP4

        /*
        1曲リピート中かどうかを、audio要素自身の loop 属性に反映します
        (v144)。竹弘との画面ロック中の再生調査(2026-08-23、実験1・3)で
        判明した仕組みを使っています。

        【なぜ loop 属性を使うのか】
        以前は「曲が終わったら(ended)、JSがcurrentTime=0にしてplay()を
        呼び直す」という作りでした。しかし画面ロック中はAndroid/Chromeが
        「JSが新たにplay()を呼ぶこと」自体を止めてしまうことがあると
        分かりました(何曲か鳴らすと無言で止まる不具合の原因)。

        loop属性を使うと、曲が終わってもJSは一切関与せず、ブラウザが
        自分で頭出しして鳴らし続けます。JSがplay()を呼び直さないので、
        ロック中に止められる心配がありません。しかも再生速度
        (playbackRate)・音程維持(preservesPitch)の設定もそのまま
        保たれるため、ロックの前後で音が一切変わりません(実機で確認済み)。

        毎回ここで明示的に設定し直しているのは、曲を切り替えるたびに
        「今の再生モードに合っているか」を必ず揃えるためです。1曲
        リピート中に別の曲へ切り替えた時も正しくループさせつつ、
        他のモード(連続再生等)へ切り替えた時に前の設定が
        残ってしまう(=ended が発火しなくなる)事故を防ぎます。

        ⚠️⚠️ **v219から、🕺ノリノリRun再生の1曲リピートは loop属性 を
           使いません**(竹弘の要望、棚③⑫「1曲ループで接続再生」)。
           あちらは**接続で繋いでループ**させ、継ぎ目で拍が途切れない
           ようにします。どちらを使うかは shouldLoopByConnect()
           (js/connect.js)が1か所で決めています。

        ⚠️ メインメニューは今までどおり loop属性 のままです
           (v144の画面ロック対策を崩さないため)。
        */
        audioPlayer.loop =
            (currentPlayMode === PLAY_MODE_ONE) && !shouldLoopByConnect(track);

        /*
        上半分(エリア3〜4)に、今かけている曲の情報を表示します。

        v87まではここで #player-box という丸角カードを表示して
        いましたが、v88で上半分を10分割レイアウトに作り替えた際、
        曲情報の表示は js/upper-area.js の担当になりました。
        */
        showNowPlaying(track);

        /*
        ロック画面・バックグラウンド再生の連携用に、今の曲情報を
        Media Sessionへ登録します(v128)。詳細はjs/media-session.js。
        */
        updateMediaSessionMetadata(track);

        /*
        ここから下は、権限やファイル取得ではなく
        「実際に音として再生できるか」の問題です。

        権限が原因の失敗と、コーデック非対応など
        別の原因の失敗を混同しないよう、
        try/catchを分けています。
        */
        try{

            /*
            (v312)最初の1回だけ、新しい伸び縮み(js/stretch.js)の部品の用意を待ってから鳴らします
            (XPERIA で約0.13秒。用意できている・使わない・使えない時は、待たずにすぐ進む)。
            待たずに鳴らし始めると、部品がつながるのが「この曲が止まった時」になり、最初の曲だけ
            今までの鳴らし方(Chrome の音程維持)になるためです。竹弘 OK(2026-12-06)「最初の1回だけ、鳴り出しを少し待たせてよい」。
            ⚠️ 上の権限の確認・ファイルの読み込みを待っている間に、ふつうは用意が終わっています。
            ⚠️ 待った後の play() も鳴らせます(ブラウザは、一度でも画面に触れたページの play() を受け付ける)。
            typeof で確かめるのは、js/stretch.js を読まない検証ページでも止まらないためです。
            */
            if(typeof waitDeckStretchReady === "function"){ await waitDeckStretchReady(); }

            /*
            (v315)最初の1回だけ、音の出口(AudioContext)が動き出してから約1秒たつのを待ってから鳴らします
            (js/deck.js の waitDeckOutputWarm。2曲目からは、とっくに1秒を過ぎているので待ちません)。
            竹弘の実機(v314):音の出口が動き出したばかりの約1.5秒の間に、音の出口がつまずくことがあり、
            1曲目の鳴り出しで「ジジジ」と聞こえた。そのつまずきを、曲を鳴らす前の無音の間に済ませるためです
            (竹弘 OK 2026-12-06。v312 の「最初の1回だけ、鳴り出しを少し待たせてよい」の延長)。
            ⚠️ 上の部品の用意を待っている間も、音の出口は動いているので、その分は重ねて数えられます。
            */
            if(typeof waitDeckOutputWarm === "function"){ await waitDeckOutputWarm(); }

            // 【開発用調査ログ】
            logDebugEvent("audioPlayer.play()呼び出し前 :" + track.file_name);
            await audioPlayer.play();
            logDebugEvent("audioPlayer.play()成功 :" + track.file_name);

            console.log("再生開始 :",track.file_name);

            // 再生回数を1増やします(v136。js/play-count.js)
            incrementPlayCount(trackId);

            /*
            無事に鳴った曲が、以前に除外されていたものなら解除します(v110)。

            竹弘の仕様「再生できるようになった時は、グレーアウトが外れ、
            通常曲と同じ扱いとなる」を実現している箇所です。

            除外されていない曲では、clearExclusion() の中で何もせずに
            戻るので、毎回呼んでも無駄にはなりません。
            */
            clearExclusion(trackId);

            return true;

        }
        catch(playError){

            // 【開発用調査ログ】
            logDebugEvent("audioPlayer.play()失敗 :" + playError.name + " / " + playError.message);

            console.error(
                "再生失敗(play) :",
                playError.name,
                playError.message
            );

            /*
            コーデックが原因の失敗だけを、除外の対象にします(v110)。

            【ここで種類を選り分ける理由】

            play() の失敗には、自動再生がブラウザに止められた場合
            (NotAllowedError)なども含まれます。それを除外にすると、
            曲は何も悪くないのにグレーになってしまいます。

            判定は js/exclude.js の isCodecFailure() に任せています。
            安全装置を1箇所にまとめておくためです。

            なお alert ではなく専用パネルやconsole.errorに変えたのは、
            alert が「押されるまでJavaScriptを丸ごと止める」ためです。
            連続再生(v111)で次の曲へ進めなくなってしまいます。
            */
            if(isCodecFailure(playError)){

                // (v290)詰め替えた mp3 なら、理由を「mp3 の詰め替え」にします(どちらの原因か分かるように)
                reportPlaybackFailure(trackId,getDeckRemuxInfo(audioPlayer) ? EXCLUDE_REASON_MP3 : undefined);

            }
            else{

                /*
                コーデック以外の原因での再生失敗です(v129、alertをやめました)。

                竹弘の報告(2026-08-22): 画面ロック中に1曲リピート・連続再生が
                何度か完全に止まる不具合があり、突き止めた原因がこれでした。
                alert は「押されるまでJavaScriptを丸ごと止める」命令ですが、
                画面ロック中は誰もOKを押せません。押されるまでページ全体が
                **永遠に固まる**ため、それ以降は1曲も再生されなくなります。

                console.errorだけにすれば、この関数はfalseを返して
                すぐ戻り、queue.js のwhileループが次の曲へ進めます
                (この if/else の上にある isCodecFailure の側は、v110の
                 時点ですでに同じ理由でalertをやめていました。今回はまだ
                 alertが残っていたこちら側を揃えた形です)。
                */
                console.error(
                    "この曲は再生できませんでした(コーデック以外の原因) :",
                    track.file_name
                );

            }

            return false;

        }

    }
    catch(error){

        // 【開発用調査ログ】
        logDebugEvent("playTrack外側catch :" + error.name + " / " + error.message);

        /*
        (v290)mp3 の詰め替えに失敗した曲は、Over_the_Horizon.m4a と同じく ⚠️ → 「了承」で除外します
        (竹弘と決めた 2026-11-23)。何が起きたかは js/mp3-remux.js が 🐛 に詳しく残しています。
        権限やファイル取得の失敗(下)は、今までどおり除外しません(全曲が一斉にグレーになる事故を防ぐ。js/exclude.js の冒頭)。
        */
        if(error && error.name === MP3_REMUX_ERROR_NAME){

            reportPlaybackFailure(trackId,EXCLUDE_REASON_MP3);

            return false;

        }

        // alertをやめた理由は上のplay()失敗時のコメントと同じです(v129)
        console.error(
            "再生失敗(権限/ファイル取得) :",
            error.name,
            error.message
        );

        return false;
    }

}

/*
============================================================
audio要素自体がエラーを起こした時の処理

play()の時点ではエラーにならなくても、
実際にファイルを読み込んで再生しようとした段階で
コーデック非対応と分かることがあります。

その場合はこちらの "error" イベントで検知します。

------------------------------------------------------------
⚠️ v168で bindDeckEvent(js/deck.js)を通すように直しました。

【v167までの穴】
以前はここが

    audioPlayer.onerror = function(){ ... }

と書かれていました。この1行は**このファイルが読み込まれた瞬間に
1回だけ**実行されます。その時点の audioPlayer はデッキAなので、
**受け口はデッキAにしか付きませんでした。**

v167でデッキが2枚になり、🕺ノリノリRun再生では曲を鳴らすたびに
主役が交代します。デッキBに交代した後にコーデック非対応の曲を
掴むと、**このエラーを誰も受け取れず、除外の案内も出ません。**

bindDeckEvent は2枚とも受け口を付けたうえで、いま鳴っている方の
知らせだけを通してくれるので、どちらが主役でも同じように働きます。
============================================================
*/
bindDeckEvent("error",function(event){

    /*
    event.target は「このエラーを出した <audio> 要素」です。

    bindDeckEvent が主役でないデッキからの知らせを弾いてくれる
    ので、ここに届く時点で event.target は audioPlayer と同じ
    ものですが、**どの要素の話をしているのかが読んで分かる**ように
    event.target から取り出しています。
    */
    const deckError = event.target.error;

    if(!deckError){ return; }

    console.error(
        "audio要素エラー :",
        deckError.code,
        deckError.message
    );

    /*
    コーデックが原因なら、除外のしくみへ渡します(v110)。

    【なぜ play() の失敗と両方で受けているのか】

    再生できない曲を選んだ時、ブラウザは2つの経路で失敗を知らせて
    きます。play() が失敗するのと、このイベントが起きるのと、その
    両方です。どちらが先に来るかは端末やファイルによって変わるため、
    両方で受け止めています。

    二重にパネルが出ることはありません。exclude.js の
    reportPlaybackFailure() が、同じ曲を2回は受け付けないためです。

    currentTrackId は、このファイルが持っている「今どの曲を選んだか」
    です。エラーイベント自体は曲を教えてくれないので、こちらで
    覚えている値を使います。
    */
    if(isCodecMediaError(deckError) && currentTrackId){

        // (v290)詰め替えた mp3 なら、理由を「mp3 の詰め替え」にします
        reportPlaybackFailure(currentTrackId,getDeckRemuxInfo(event.target) ? EXCLUDE_REASON_MP3 : undefined);

        return;

    }

    /*
    コーデック以外の原因(読み込みの中断など)は除外しませんが、
    alert も使いません(v129)。理由は playTrack() 側の同種の
    修正コメントを参照してください。ここで止めてしまうと、
    次の曲へ進むはずの処理(queue.js)まで一緒に固まってしまいます。
    */
    console.error("再生できませんでした(コーデック以外のaudio要素エラー) :",currentTrackId);

});
