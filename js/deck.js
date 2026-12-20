/* ============================================================
   デッキエンジン(2枚の <audio> を束ねる係)

   🕺ノリノリRun再生で「曲と曲を途切れさせずに繋ぐ」ための土台です。
   移植元(legacy の曲接続モジュール V4.6系)のレイヤー構造に倣って
   います。

       L1 デッキA … 音を鳴らす1枚目           ← このファイルが管理
       L2 デッキB … 音を鳴らす2枚目           ← このファイルが管理
       L3 メトロノーム                          (STEP5で追加)
       L4 司令塔(Master Scheduler)            (STEP5で追加)

   ------------------------------------------------------------
   【このファイルの持ち場】

   2枚のデッキそのものの世話だけをします。

       ・どちらが主役かを覚え、交代させる(swapActiveDeck)
       ・両方に耳を付け、鳴っている方の声だけ通す(bindDeckEvent)
       ・デッキごとに「載っている曲」と「一時URL」を覚える
       ・デッキごとに正しい速さを当てる(applyPitchToDeck)
       ・使い終わった裏のデッキを片付ける(clearIdleDeck)

   **「いつ繋ぐか」「どう繋ぐか」はここでは決めません。**
   それは js/connect.js(曲接続モジュール)の仕事です。デッキは
   ターンテーブル、connect.js はそれを操るDJ、という役割分担です。

   ------------------------------------------------------------
   【ここまでの歩み】

       v167 … 2枚のデッキを用意し、主役を交代できるようにした
       v168 … 2曲同時に鳴らしても壊れないよう下ごしらえ
              (URLをデッキごとに / 片付け / エラーの受け口)
       v170 … 速さの当て方を「倍率」から「BPM」へ改めた
              (曲ごとに元テンポが違うため。deckTrackIds のコメント参照)

   画面ロック中に何曲繋がるかを数えるのはSTEP6、メインメニューも
   同じ仕組みに移すのはSTEP7です。

   ------------------------------------------------------------
   【なぜ「主役の交代」という形にしたのか】

   シークバー・停止ボタン・Media Session・自動再生など、10個の
   ファイルが audioPlayer という名前で「音を鳴らす部品」を見ています。

   もし deck.js だけが2枚を知っていて、他が1枚目だけを見ていると、
   2枚目に切り替わった瞬間に **シークバーが止まり、曲が終わっても
   次へ進まなくなります**。

   そこで audioPlayer 自体を「いま鳴っている方」に入れ替える形に
   しました。他のファイルは今までどおり audioPlayer と書くだけで、
   自動的に正しいデッキを見ることになります。

   ------------------------------------------------------------
   【メインメニューは今までと1ミリも変わりません】

   メインメニューでは主役の交代が起きず、ずっとデッキAのままです。
   下の bindDeckEvent() が足す「今鳴っている方から来たイベントか」の
   判定は、この時いつも真になるので、動きは変わりません。

   竹弘と決めた「ノリノリRunで先に試して、確認できてからメイン
   メニューを移す」という順番を守るための作りです。
============================================================ */


// ==========================================================
// 1. 今どちらが主役か
// ==========================================================
/**
 * いま音を鳴らしている方ではない、もう一枚のデッキを返します。
 *
 * 次の曲を裏で仕込む先が、いつもこちらになります。
 */
function getIdleDeck(){

    return (audioPlayer === deckAudioA) ? deckAudioB : deckAudioA;

}

/**
 * 主役のデッキを交代します。
 *
 * ⚠️ audioPlayer を書き換えてよいのは、このファイルのここだけです。
 *    他の場所で書き換えると「画面が見ているデッキ」と「音が出て
 *    いるデッキ」がずれ、原因の分かりにくい不具合になります。
 */
function swapActiveDeck(){

    audioPlayer = getIdleDeck();

    console.log(
        "デッキを交代しました :",
        (audioPlayer === deckAudioA) ? "A" : "B"
    );

}


// ==========================================================
// 2. イベントを2枚とも受け取る
// ==========================================================
/**
 * 2枚のデッキ両方に、同じ耳(イベントの受け口)を付けます。
 *
 * 【なぜ両方に付けるのか】
 * 主役が交代すると、1枚目にだけ付けた耳は何も聞こえなくなります。
 * かといって交代のたびに付け替えると、付け外しの漏れが必ず起きます。
 * **最初から両方に付けておき、鳴っていない方からの声は聞き流す**のが
 * いちばん確実です。
 *
 * @param {string}   eventName - 待ち受けるイベント名("ended" など)
 * @param {Function} handler   - 起きた時にすること
 */
function bindDeckEvent(eventName,handler){

    [deckAudioA,deckAudioB].forEach(function(deck){

        deck.addEventListener(eventName,function(event){

            /*
            いま主役ではないデッキからの知らせは聞き流します。

            繋いでいる最中は2曲が同時に鳴っているので、この関門が
            無いと「裏で鳴っている曲が終わった」という知らせを受けて
            次の曲へ飛んでしまいます。
            */
            if(event.target !== audioPlayer){ return; }

            handler(event);

        });

    });

}


// ==========================================================
// 3. デッキに曲を載せる(v168)
// ==========================================================
/*
どのデッキが今どの一時URLを使っているかを覚えておく台帳です。

【一時URLとは】
曲のファイルは、そのままでは <audio> に渡せません。
URL.createObjectURL() で「このページの中だけで通じる一時的な住所」に
変えてから渡します。使い終わったら URL.revokeObjectURL() でその住所を
返さないと、曲を切り替えるたびにメモリを取られ続けます。

【なぜ台帳が必要になったか(ここがv168の要)】

v167までは、この住所を currentObjectUrl という**たった1つの変数**で
覚えていました。デッキが1枚しか鳴らなかった頃は、それで正しかった
のです。

しかしSTEP5で2曲を同時に鳴らすと、こうなります:

    1. 曲Aが鳴っている(住所A)
    2. 次の曲Bを裏のデッキに載せる
    3. その時 currentObjectUrl(=住所A)を返してしまう
    4. **まだ鳴っている曲Aの住所が無効になり、音が壊れる**

そこで「どのデッキがどの住所を使っているか」を1枚ずつ分けて覚え、
**そのデッキに次の曲を載せる時だけ、そのデッキの古い住所を返す**
ようにしました。もう一枚の住所には指一本触れません。

【Map とは】
「鍵 → 値」の対応表を作る、JavaScript標準の入れ物です。ここでは
鍵に <audio> 要素そのものを、値にその住所(文字列)を入れています。
ふつうのオブジェクト({}) は鍵に文字列しか使えませんが、Map は
要素のような「物」もそのまま鍵にできるので、デッキごとに
「deckAudioAの住所」「deckAudioBの住所」と名前を考えて変数を
2つ用意する必要がありません。デッキが将来3枚になっても直さずに済みます。
*/
const deckObjectUrls = new Map();

/*
どのデッキに、どの曲が載っているかの台帳です(v170で追加)。

【なぜ曲まで覚える必要があるのか】

再生速度の倍率は「走りたいテンポ ÷ その曲の元のテンポ」で決まります。
**元のテンポは曲ごとに違う**ので、2枚のデッキに同じ倍率を当てては
いけません。

    マイピッチ170で走る場合
      元150の曲 … 170 ÷ 150 = 1.13倍  → 170BPMで鳴る ✅
      元180の曲 … 170 ÷ 180 = 0.94倍  → 170BPMで鳴る ✅

    もし元150の曲の倍率(1.13倍)を、元180の曲にも当てると
      180 × 1.13 = 203BPM  → まったく違う速さで鳴ってしまう ❌

⚠️ v168の applyRateToBothDecks() は、この違いを見ずに両デッキへ同じ
   倍率を当てていました。裏のデッキがまだ鳴っていなかったので実害は
   出ませんでしたが、繋ぎ始めると**後続曲だけ違う速さで鳴る**という
   致命的な不具合になります。v170で下の applyPitchToBothDecks() に
   置き換えました。
*/
const deckTrackIds = new Map();

/*
(v290)どのデッキが「MP4 に詰め替えた mp3」を鳴らしているかの台帳です(デッキ → 詰め替えの内容。mp3 以外は null)。

再生に失敗した時に、除外の理由を「この端末で鳴らせない形式」と「mp3 の詰め替え」で分けるために使います
(js/player.js → getDeckRemuxInfo。竹弘の希望「発生の際、解析・対策に使えるようわかるようにしておきたい」)。
詰め替えそのものは js/mp3-remux.js の prepareDeckSource が、setDeckSource を呼ぶ前にします。
*/
const deckRemuxInfos = new Map();

/**
 * そのデッキが詰め替えた mp3 を鳴らしていれば、その内容を返します(そうでなければ null)。(v290)
 */
function getDeckRemuxInfo(deck){

    return deckRemuxInfos.get(deck) || null;

}

/*
「いま音量0で助走中のデッキ」を覚えておく名簿です(v176)。

【なぜこれが要るのか ―― 聞こえない音のために、CPUを使っていた】

再生速度を変えても音の高さを変えない仕組み(preservesPitch)は、
**WSOLA**という方法で動いています。ざっくり言うと、音を数十ミリ秒の
カケラに切り、「今鳴らし終えたカケラと一番よく似た形の波」を毎回
探してから貼り合わせる、という処理です。

    この「一番似た場所を探す」が、力ずくの総当たり計算です。
    数百通りの位置を試して、そのたびに数百回の掛け算をする。
    それを数十ミリ秒ごとに、音が鳴っている間ずっと、左右2つ分。

つまり preservesPitch = true にしている間、ブラウザは**ずっと重い
計算を回し続けています。**

ところが助走中(接続点の15秒前から)、裏のデッキは**音量0で誰にも
聞こえていません。** 聞こえない音のために、この重い計算を全力で
回していたことになります。しかも先行曲のぶんと合わせて2曲同時。

    竹弘の実機報告(2026-09-02):
    「後続曲の立ち上がりのフェードインだけど、曲再生が音程が
      ヨレヨレに聞こえる時がある。たまに再生中の曲もヨレヨレする」

WSOLAは計算が間に合わないと、探索を打ち切って似ていない場所で
貼ります。すると波の周期が乱れ、それが「音程のヨレ」として
聞こえます。**2曲同時のWSOLAが、その負荷の正体でした。**

⚠️ (v310 で訂正)上の3行の見立て(重さで探索を打ち切る)は外れていました。
   Chrome の本体のコード(media/filters/audio_renderer_algorithm.cc)には、計算が間に合わない時に
   探索を打ち切る作りはありません。竹弘の聴き比べ(2026-12-06)で、このヨレは「1.0倍の近く(±4% くらい)で
   WSOLA が出す雑音」と同じ音だと分かりました。非力な XPERIA でもひどくならないので、重さではありません。
   1.0倍の近くの雑音は、v310 で音程維持を切って避けてみましたが、キーのずれの違和感が大きく、v311 で元に戻しました
   (下の decideDeckPreservesPitch の説明。雑音そのものは残っています。直すなら追加4 の本格対策)。
   この名簿(音量0の助走中は音程維持を切る)は、聞こえない音の計算を減らせて害も無いので、そのまま残します。

【なぜ音程が狂わないのか】

助走中は preservesPitch を切る(false)ので、その間の裏デッキは
昔のテープの早送りのように音程がずれています。しかし**音量0なので
誰にも聞こえません。** 接続点=音が聞こえ始める瞬間に true へ戻すので、
耳に届く時にはもう正しい音程になっています。

⚠️ preservesPitch は「音の作り方」だけを変えるもので、**時間の進み方
   (playbackRate)には影響しません。** だから助走の逆算 ―― 接続点で
   ちょうど0拍目に着くという設計 ―― は1ミリも狂いません。ここが
   この対策を安全に使える理由です。

【なぜ旗(名簿)という形にしたのか ―― ここが実装の要】

「助走を始める時に false にする」だけでは**元に戻ってしまいます。**
走りながら定規でテンポを変えると、

    pitch.js の applyTempo() → connect.js の rescheduleConnect()
    → applyPitchToDeck()  ← ここで preservesPitch を上書き

という道を通るためです。速さを変えるたびに true へ戻され、いつの間にか
2曲ともWSOLAが回っている状態に逆戻りします。

そこで**状態を名簿で持ち、applyPitchToDeck() が毎回それを見て決める**
形にしました。こうすれば、どこから何度呼ばれても答えは同じになります。
*/
const deckSilentPreRoll = new Set();

/**
 * そのデッキが「音量0で助走中」かどうかを設定します(v176)。
 *
 * 上の deckSilentPreRoll のコメントに、何のための仕組みかを
 * 詳しく書いてあります。
 *
 * @param {HTMLAudioElement} deck - 対象のデッキ
 * @param {boolean}          on   - true=助走中(音程維持を切る) / false=解除
 */
function setDeckSilentPreRoll(deck,on){

    if(on){

        deckSilentPreRoll.add(deck);

    }
    else{

        deckSilentPreRoll.delete(deck);

    }

    /*
    名簿を書き換えるだけでなく、その場で <audio> にも反映します。

    名簿だけ直して applyPitchToDeck() が次に呼ばれるのを待つ作りだと、
    **呼ばれないまま音が聞こえ始める**場面で音程が狂ったままになります。
    旗を下ろした瞬間に必ず正しくなる、という形にしておきます。

    (v310)v309 までは「旗を下ろしたら音程維持を入れる」(!on)でしたが、下ろした時も
    applyDeckPreservesPitch に決めてもらいます。1.0倍の近くの曲は、旗を下ろした後も音程維持を切ったまま
    (下の decideDeckPreservesPitch)。速さはこのデッキに今当たっている値(deck.playbackRate)で見ます
    (接続の瞬間なら、追いかけ補正を止めて本来の速さへ戻した後の値)。
    (v311)PITCH_FREE_RATE_RANGE を 0 に戻したので、今は旗を下ろすといつも音程維持を入れます(v309 までの !on と同じ)。
    */
    applyDeckPreservesPitch(deck,deck.playbackRate);

}

/*
---- (v310)1.0倍の近くでは、音程維持を切る ----

竹弘の相談(2026-12-05):元ピッチ 76 の曲を 77 にすると雑音が出て音が悪くなる。80 や 70 では雑音が少ない。
竹弘の聴き比べ(2026-12-06):79(+3.9%)はまだ雑音あり・80(+5.3%)でほぼ消える。

【なぜ 1.0倍の近くほど悪いのか】
音程維持(preservesPitch)をオンにすると、Chrome は WSOLA で速さを変えます。曲を 20ms のカケラに切り、
10ms ごとに「いちばん似た形の場所」を探して貼り合わせ、速くしたいぶんはどこかを少しずつ飛ばします
(Chrome の media/filters/audio_renderer_algorithm.cc。探す範囲は ±15ms)。

    1.013倍(76 → 77)… 10ms ごとに飛ばしたい量は 0.13ms だけ
    1.053倍(76 → 80)… 0.53ms

飛ばす量がまとまっていれば、波1つぶんのきれいな切れ目で飛べます。ほんのわずかな時は「波の一部だけずれた
カケラ」どうしを重ねて貼ることが増え、少しずれた同じ音を重ねるので濁って聞こえる(のりの見立て)。
Chrome の開発者も、部品の説明書き(audio_renderer_algorithm.h の resampler_)に「1.0倍に近い速さでは、
WSOLA が出す目立つ雑音を防ぐためにリサンプラーを使う。そのかわり音の高さは変わる」と書いています。
ただ今の本体のコードは、音程維持がオンの時は 1.0倍の近くでも WSOLA を使い、リサンプラーに切り替わるのは
音程維持を切った時だけでした。だから、ノリRun の側で切ります。

⚠️ 計算の重さとは関係ありません。WSOLA の計算の量は速さによらず同じで(10ms ごとに同じ範囲を探す)、
   1.0倍に近いほど「探さずにそのままつなぐ」回が増えるので、むしろ軽いくらいです。
   77 ÷ 76 も 80 ÷ 76 も割り切れない数なので、四捨五入しても何も変わりません(竹弘の質問 2026-12-05)。

【切るとどうなるか】
Chrome はリサンプラー(テープを少し速く回すような鳴らし方)で鳴らすので、WSOLA の雑音は出ません。計算も軽くなります。
そのかわり音の高さが少し上下します(1200 × log2(速さ) セント。半音 = 100 セント):

    1.013倍(76 → 77)… +23 セント    1.039倍(76 → 79)… +67 セント    ±5% の端 … 約 ±85 セント

⚠️ テンポ(曲の進む速さ)は1ミリも変わりません。音程維持は「音の作り方」だけを変えるもので、時間の進み方
   (playbackRate)には影響しないからです(上の v176 の名簿で実証済み)。接続・アシスト・同期モードの拍は今までどおり。

【決めたこと】
  ・速さが 1.0倍 ± PITCH_FREE_RATE_RANGE(5%)の内側なら切る。竹弘「聴いて確かめます。v310お願いします。
    但し、違和感が大きい場合には元に戻したいです」(2026-12-06)
  ・遅い側も同じ ±5%(遅い側は 70 = −7.9% しか聴いていないので、v310 の試験で 73・72 も聴いて確かめる)
  ・ちょうど 1.0倍(メインメニューで速さを変えていない時)は今までどおり音程維持を入れておく。この時 Chrome は
    WSOLA もリサンプラーも使わず、曲をそのまま鳴らす(audio_renderer_algorithm.cc の kPassthrough)ので、変える理由が無い

⚠️ **元に戻す時は、PITCH_FREE_RATE_RANGE を 0 にするだけ**で v309 までと同じ動きになります(どの速さでも音程維持を入れる)。
⚠️ 定規で境目(76 の曲なら 79 ⇔ 80)をまたぐと、その場で切り替わり、キーが元に戻ります(約 0.7 半音)。

【(v311)0 に戻した ―― いまは切らない】
竹弘の実機テスト(2026-12-06):「違和感ありあり です。戻してください。」「ボーカルの声が変わってしまいました」
→ PITCH_FREE_RATE_RANGE を 0 にした。キーを動かす直し方は、竹弘の耳では不合格。
いまの動きは v309 までと同じです(どの速さでも音程維持を入れる。音量0の助走中だけ切る)。
雑音(1.0倍の近くの WSOLA)は残っています。キーを変えずに直すには、Chrome の WSOLA に任せず自前で伸び縮みさせる
本格対策(CLAUDE.md の追加4。のりの案「<audio> はリサンプラーで速さを変え、音の高さだけを Web Audio の中で元に戻す」も
そこに記録した)が要ります(Chrome の WSOLA のカケラの大きさ 20ms・探す範囲 30ms は Chrome の中の固定の数で、
ページから変える入口は無い。竹弘の質問「10ms のカケラにする設定はないか」2026-12-06)。
決め方を1か所にまとめた作り(decideDeckPreservesPitch・applyDeckPreservesPitch)は、そのまま使っています
(音量0の助走中に切る v176 の決め方も、ここを通る)。もう一度試す時は、この数を変えるだけで済みます。
⚠️ 音程維持を入れるか切るかは、ここ(decideDeckPreservesPitch)の1か所で決めます。v309 までは js/deck.js の2か所と
   js/pitch.js の1か所が別々に決めていました。3か所とも applyDeckPreservesPitch を呼ぶ形にしたので、
   新しく速さを当てる所を作る時も、必ずこれを通すこと(1か所だけ直し忘れると、そこだけ雑音が戻る)。
*/
const PITCH_FREE_RATE_RANGE = 0;   // (v311)0 = 切らない(v309 までと同じ)。v310 は 0.05(±5%)だった

/*
(v310)デッキごとに「いま 1.0倍の近くなので音程維持を切っているか」の控えです。
🐛 に、切った時・入れ直した時だけ1行出すために使います(定規を動かすたびに出ると多すぎるため)。
Map の使い方は上の deckObjectUrls の説明と同じです。
*/
const deckPitchFreeNearOne = new Map();

/**
 * (v310)その速さが「1.0倍の近く(音程維持を切る範囲)」かを返します。
 *
 * ちょうど 1.0倍は含めません(Chrome がそのまま鳴らすので、今までどおり)。
 * 小数の計算で 0.9999999… のようになっても 1.0倍として扱えるよう、ごく小さい差(0.000001)は 1.0倍とみなします。
 * Math.abs は「マイナスを取った大きさ」を返す命令です(遅い側も速い側も、1.0 からの離れ具合だけを見るため)。
 *
 * @param  {number} rate - 速さ(1.0 で等速)
 * @return {boolean} true = 1.0倍の近く(切る)
 */
function isPitchFreeRate(rate){

    const distance = Math.abs(rate - 1);

    if(distance < 0.000001){ return false; }

    return distance < PITCH_FREE_RATE_RANGE;

}

/**
 * (v310)このデッキで、音程維持(preservesPitch)を使うかを決めます。答えはここ1か所で決めます。
 *
 *   新しい伸び縮みを使っている(v312)… 切る(リサンプラーで速さを変え、音の高さは部品で戻す。js/stretch.js)
 *   音量0で助走中(上の v176 の名簿)… 切る(聞こえない音の計算を減らす)
 *   速さが 1.0倍の近く(±5%)      … 切る(WSOLA の雑音を避ける。上の説明)
 *                                     ⚠️ (v311)範囲を 0 に戻したので、今はここには来ない
 *   それ以外                       … 使う(今までどおり。声の高さを保つ)
 *
 * @param  {HTMLAudioElement} deck - 対象のデッキ
 * @param  {number}           rate - このデッキに当てる速さ
 * @return {boolean} true = 音程維持を使う(WSOLA) / false = 切る(リサンプラー)
 */
function decideDeckPreservesPitch(deck,rate){

    /*
    (v312)新しい伸び縮みの部品をつないだ後は、どの速さでも音程維持を切ります。
    音の高さは部品が戻すので、Chrome の WSOLA(1.0倍の近くの雑音・遅くした時のにじみ)を使いません。
    ⚠️ 音程維持を切ったのに部品が戻さないと、声の高さが変わります(v310 で竹弘が「声が変わった」音)。
       部品に半音を伝えるのは、下の applyDeckPreservesPitch の最後(setDeckStretchRate)。
    typeof で確かめるのは、js/stretch.js を読まない検証ページでも止まらないためです。
    */
    if(typeof isDeckStretchOn === "function" && isDeckStretchOn()){ return false; }

    if(deckSilentPreRoll.has(deck)){ return false; }

    if(isPitchFreeRate(rate)){ return false; }

    return true;

}

/**
 * (v310)このデッキに、音程維持の答え(decideDeckPreservesPitch)を当てます。
 *
 * 速さ(playbackRate)は当てません。呼ぶ側が、この後に当てます(v309 までと同じ順番:音程維持 → 速さ)。
 * webkitPreservesPitch も一緒に書くのは、古いブラウザがこちらの名前しか知らないためです(知らない方は黙って無視されます)。
 *
 * @param {HTMLAudioElement} deck - 対象のデッキ
 * @param {number}           rate - このデッキに当てる速さ
 */
function applyDeckPreservesPitch(deck,rate){

    const preserve = decideDeckPreservesPitch(deck,rate);

    deck.preservesPitch = preserve;
    deck.webkitPreservesPitch = preserve;

    /*
    (v312)新しい伸び縮みを使っている時は、部品に「この速さなので −12 × log2(速さ) 半音 戻して」と伝えます
    (js/stretch.js の setDeckStretchRate。使っていない時は何もしない)。
    速さを当てる所は全部この関数を通る(v311 でまとめた)ので、ここ1か所で伝えれば漏れません。
    ⚠️ 例外は接続・同期モードの「追いかけ補正」(js/connect.js の startDeckChase)。あちらは playbackRate を
       直に少し変えますが、音量0の助走中だけなので、部品の音の高さが少しずれても聞こえません
       (部品はデッキの音量つまみの後ろなので、音量0の音しか入ってこない)。
    */
    if(typeof setDeckStretchRate === "function"){ setDeckStretchRate(deck,rate); }

    /*
    🐛 に1行:聞こえているデッキで「1.0倍の近くなので切った」「近くでなくなったので入れ直した」時だけ出します。
    音量0の助走中は、近くでも数えません(聞こえないので。旗を下ろした時に改めて出る)。
    */
    const nearOne = !deckSilentPreRoll.has(deck) && isPitchFreeRate(rate);
    const wasNearOne = deckPitchFreeNearOne.get(deck) === true;

    if(nearOne !== wasNearOne){

        deckPitchFreeNearOne.set(deck,nearOne);

        const deckName = (deck === deckAudioA) ? "A" : "B";
        const rateText = rate.toFixed(3) + "倍";

        if(nearOne){
            console.log("音程維持を切りました : デッキ" + deckName + " " + rateText +
                        "(1.0倍の近く ±" + Math.round(PITCH_FREE_RATE_RANGE * 100) + "% なので、WSOLA の雑音を避けてリサンプラーで鳴らします)");
        }
        else{
            console.log("音程維持を入れ直しました : デッキ" + deckName + " " + rateText + "(1.0倍の近くではなくなったため)");
        }

    }

}

/**
 * デッキに曲のファイルを載せます。
 *
 * そのデッキが前に使っていた一時URLは、ここで返します。
 * **もう一枚のデッキが使っている住所には手を触れません。**
 *
 * (v290)mp3 は、呼ぶ側が先に js/mp3-remux.js の prepareDeckSource で MP4 に詰め替えた Blob を渡します
 * (途中へ飛んだ時に拍がずれないように)。Blob も File と同じく、そのまま一時URLにできます。
 *
 * @param {HTMLAudioElement} deck    - 載せる先のデッキ
 * @param {File|Blob}        file    - 鳴らしたい曲のファイル(mp3 は詰め替えた Blob)
 * @param {string}           trackId - その曲のtrack_id(速さの計算に使います)
 */
function setDeckSource(deck,file,trackId){

    /*
    ---- ⚠️ 安全網:「音量0」の旗を、必ず下ろしてから載せる(v200) ----

    このデッキが前に何をしていたかに関わらず、**新しい曲を載せる=
    新しい出番が来た**ということです。旗が立ったまま鳴り始めると、
    音程維持が切れた状態(preservesPitch=false)で鳴るので、
    **その曲の声が甲高くなったり低くなったりします。**

    v199までは、旗を立てるのが「助走を始める時」だけだったので、
    接続点で必ず下りていました。v200で「接続後に完走していく先行曲」
    にも立てるようにしたため、**旗が立ったまま次の出番を迎えるデッキ**
    が生まれます。竹弘が曲一覧をタップした時がまさにそれです。

    この関数は、曲をデッキに載せる**3つの入口すべて**が通ります。

        js/connect.js  助走を始める時(この直後に旗を立て直します)
        js/connect.js  頭出し接続で後続曲を用意する時
        js/player.js   竹弘が曲をタップして再生する時

    だから**ここ1か所で塞げば、どの道から来ても安全**です。
    呼ぶ側それぞれに書くと、必ずどこかで書き忘れます。
    */
    setDeckSilentPreRoll(deck,false);

    // 先に、このデッキが前に使っていた住所を返します
    releaseDeckUrl(deck);

    const url = URL.createObjectURL(file);

    // 台帳に「このデッキはこの住所を使っている」と書き込みます
    deckObjectUrls.set(deck,url);

    // どの曲を載せたかも覚えます(速さを計算し直す時に要ります)
    deckTrackIds.set(deck,trackId);

    // (v290)詰め替えた mp3 か(prepareDeckSource が Blob に付けた印。無ければ null)
    deckRemuxInfos.set(deck,(file && file.noriRunRemux) || null);

    /*
    新しい曲を載せたので、このデッキで前の曲に決めていた拍倍率の控えを捨てます(v276)。
    次に「この曲の倍率は?」と聞かれた時に、今のマイピッチと設定で決め直します(= 曲の頭で決める)。
    ここ1か所で捨てれば、上の安全網と同じく、どの入口から載せても漏れません(js/beat-multiplier.js)。
    */
    forgetDeckBeatMultiplier(deck);

    deck.src = url;

}

/**
 * そのデッキに今どの曲が載っているかを返します。
 *
 * @param  {HTMLAudioElement} deck - 調べたいデッキ
 * @return {Object|null} libraryMap から取り出した曲のデータ
 */
function getDeckTrack(deck){

    const trackId = deckTrackIds.get(deck);

    if(!trackId){ return null; }

    return libraryMap[trackId] || null;

}

/**
 * そのデッキが使っていた一時URLを返します(メモリを解放します)。
 *
 * 使っていなければ何もしないので、いつ呼んでも安全です。
 *
 * @param {HTMLAudioElement} deck - 片付けたいデッキ
 */
function releaseDeckUrl(deck){

    // Map の get は「その鍵の値」を返します。無ければ undefined です
    const oldUrl = deckObjectUrls.get(deck);

    if(oldUrl){

        URL.revokeObjectURL(oldUrl);

        // 台帳からも消しておきます(返した住所を二重に返さないため)
        deckObjectUrls.delete(deck);

    }

}


// ==========================================================
// 3-2. 音量回路(Web Audio)(v174)
// ==========================================================
/* ------------------------------------------------------------
   【なぜ <audio>.volume をやめたのか ―― v173で起きた不具合】

   竹弘の実機報告(2026-09-02):

       「後続曲の立ち上がりのフェードインだけど、曲再生が音程が
         ヨレヨレに聞こえる時がある。ボリュームを変えているだけの
         はずなのに。たまに再生中の曲もヨレヨレする時が出た」

   犯人は音量そのものではなく、**命令の回数**でした。

       ① preservesPitch=true で速度を変えている間、ブラウザは
          WSOLA という処理で波形を伸縮し続けている(CPUを食う)
       ② それを2曲同時にやっている(助走中は接続点の15秒前から)
       ③ そこへメインスレッドから毎コマ(1秒に約120回)音量の
          変更命令が飛ぶ  ← v173までの作り
       ④ 音を作る作業が間に合わず、波形の継ぎ目がずれる
          → **音程がヨレて聞こえる**

   ⚠️ (v310 で訂正)④の「重さでヨレる」の見立ては外れていました。このヨレは 1.0倍の近くで WSOLA が出す
      雑音と同じ音でした(竹弘の聴き比べ 2026-12-06。上の decideDeckPreservesPitch の説明)。
      音量を1回だけ予約するこの作り(v174)は、命令が減って軽くなるので、そのまま使います。

   ------------------------------------------------------------
   【移植元は同じ壁にぶつかって、乗り越えていた】

   仕様書(V4.6.6・最終版)にその記録が残っていました。

       「16msごとの逐次処理」を廃止。
       **「先行予約スケジュール方式」**を採用。

       制御方式: L4司令塔による「事前予約ボリュームスケジューリング」
       EndTS - 20秒: L4がボリューム曲線を**ハードウェアへ書き込む**

       「13=0」の精度を、**ブラウザの負荷に左右されない**
       「ハードウェアレベルの予約」で実現する

   つまり移植元は `<audio>.volume` を触っていませんでした。
   Web Audio の GainNode(音量つまみ)に**音量の曲線を1回だけ予約**し、
   あとは音を作る側(オーディオスレッド)に任せていたのです。

       v173まで … 1秒に120回「今の音量はこれ」と言い続ける
       v174から … 1回だけ「これから5.6秒かけて0まで下げて」と予約

   ------------------------------------------------------------
   【おまけ:画面ロック中も動くようになる】

   requestAnimationFrame は画面が消えると止まりますが、GainNodeの
   予約は音を作る側で実行されるので止まりません。STEP6で心配して
   いた「ロック中にクロスフェードが動かない」も、これで解決します。

   ------------------------------------------------------------
   【回路のかたち】

       deckAudioA ──> MediaElementSource ──> GainNode ──┐
                                                         ├─> 全体の音量つまみ ──> スピーカー
       deckAudioB ──> MediaElementSource ──> GainNode ──┘          ↑
                         ノリノリアシスト(js/metronome.js)の音量つまみ ─┘

   「全体の音量つまみ」(deckMasterGain)は v239 で足しました。曲とカチッを
   まとめて上げ下げするためです(下の 3-4。いまの使い道もそこに書いてあります)。

   (v312)デッキの音量つまみと全体の音量つまみの間に、新しい伸び縮みの部品
   (Signalsmith Stretch)が1つずつ入ります(js/stretch.js。用意できた後につなぎ直す):

       deckAudioA ──> MediaElementSource ──> GainNode ──>【部品A】──┐
                                                                     ├─> 全体の音量つまみ ──> スピーカー
       deckAudioB ──> MediaElementSource ──> GainNode ──>【部品B】──┘

   ⚠️ 部品を通った音は 0.15秒遅れて出ます。デッキの音量つまみは部品の手前なので、クロスフェードの
      音量の予約は <audio> の時刻のまま効きます。全体の音量つまみは部品の後ろなので、曲に合わせて
      上げ下げする時は遅れを足すこと(js/sync.js の raiseSyncResume。下の setDeckMasterVolume の delaySec)。
   ⚠️ 同期モードのピッ・カチッ・出口を休ませない信号(js/sync.js)は、
      このつまみを通さず、スピーカーへ直接つないだままです。

   ⚠️ createMediaElementSource は、1つの <audio> につき**一度しか
      呼べません**(呼ぶと元にも戻せません)。そのため下の
      ensureDeckAudioGraph() は、最初の1回だけ回路を組み、
      2回目以降は何もせずに戻ります。
------------------------------------------------------------ */

// 音を扱う作業台。1つだけ作り、**閉じません**(理由は下の resume の項)
let deckAudioCtx = null;

// デッキ → そのデッキの音量つまみ(GainNode)
const deckGains = new Map();

// 全体の音量つまみ(v239)。2枚のデッキとノリノリアシストの音が、ここを通ってスピーカーへ出ます
let deckMasterGain = null;

/*
---- 音の出口のゆとり(v314 で実験・v315 から「大きめ」が初めの設定)----

竹弘の実機(v312〜v313):XPERIA で画面を消している時だけ、曲を重ねている間に音が乱れた
(新しい伸び縮みの部品が2つとも計算する間。部品を使わなければ乱れない。画面を点けていれば乱れない)。
v313 のログでは、その間だけ AudioContext の時計が 10秒で最大 0.93秒 先へ進んでいた
(音を作る係が遅れ、Chrome が取り戻そうとして音の一部を捨てている形)。

AudioContext を作る時に latencyHint(どれだけ先まで音を作っておくか = 音の出口のゆとり)を渡すと、
Chrome は音を大きめの束で用意するようになり、音を作る係が少し遅れても間に合います。
v314 の実験(竹弘と決めた「案A」)で、XPERIA の画面を消した接続 5回とも乱れが消えた
(重ねている間の音の時計 9.98〜10.02秒。v313 は 10.43〜10.93秒)。
→ v315 から全部の端末で「大きめ」を初めの設定にした(竹弘 OK 2026-12-06。端末ごとに分けると、
  端末ごとに音の遅れ方が変わって分かりにくくなるため)。

    大きめ(初めの設定)… DECK_OUTPUT_ROOMY_SEC(0.1秒)を渡す
    ふつう(🐛 で選べる)… 何も渡さない(= "interactive"。v313 までと同じ)。比べるためだけに残している

⚠️ 大きめでは、音が耳に届くまでが約0.1秒長くなります。曲もカチッも同じ AudioContext から出るので、
   2つの間はずれません(カチッが曲より遅れる・早まることはない)。
   ⚠️ 同期モードの「Bluetooth の遅れ」は、測った時のゆとりのまま保存されています。ふつう ⇔ 大きめ を切り替えたら、
   同期モードの ② で測り直すこと(v315 の時に、竹弘の端末は各1回 測り直す)。
⚠️ 大きめでは、ログの「★接続の瞬間」の「先行曲・後続曲」の数字や、助走の追いかけ補正の始めのずれが大きく見える
   (±30〜80ms・−60〜−100ms)。音を0.1秒の束で用意するので、曲の位置が粗く見えるため。2曲の間の「拍のズレ」は今までどおり。
⚠️ 効くのは次に起動した時から(AudioContext は1回しか作らないため)。控えは localStorage の DECK_OUTPUT_ROOMY_KEY
   (c014.html の🐛のブロックの ROOMY_KEY と同じ名前にすること)。
   (v315)"0" なら ふつう、それ以外(無い・v314 の "1")は大きめ。v314 では "1" が大きめ・無ければ ふつう だった
⚠️ 本番リリース前に:🐛 のスイッチ(c014.html の🐛のブロック)と、この下の isDeckOutputRoomy・DECK_OUTPUT_ROOMY_KEY を消し、
   ensureDeckAudioGraph は大きめ(latencyHint)だけで作る形にする(CLAUDE.md「本番リリース前に削除するもの」)。
*/
const DECK_OUTPUT_ROOMY_KEY = "norirun_output_roomy";
const DECK_OUTPUT_ROOMY_SEC = 0.1;

/**
 * 「音の出口のゆとり」を大きめにするか(v314。v315 から初めの設定は大きめ)。
 *
 * 🐛 のスイッチで「ふつう」にした時("0")だけ false。
 * localStorage は、使えない設定の端末では読むだけでエラーになることがあるので try で囲みます
 * (読めなければ、初めの設定の「大きめ」)。
 *
 * @return {boolean}
 */
function isDeckOutputRoomy(){

    try{
        return localStorage.getItem(DECK_OUTPUT_ROOMY_KEY) !== "0";
    }
    catch(error){
        return true;
    }

}

/*
---- (v315)最初の1曲目の前に、音の出口を無音で動かしておく ----

竹弘の実機(v314):1曲目の鳴り出しで「ジジジ」。どの試験のログでも、音の出口が動き出したばかりの
約1.5秒の間に、音の出口のつまずきが出ていた(ふつうで 3〜4ms・大きめで 0.1秒ぶん)。
動き出したばかりのスマホの音の出口は不安定なので、曲を鳴らす前に無音のまま動かしておき、
そのつまずきを無音の間に済ませます(js/player.js の playTrack が、play() の直前に待つ)。

AudioContext の currentTime は「動いていた秒数」(作ってから、止めていた間を除く)なので、
これが DECK_OUTPUT_WARMUP_SEC を超えていれば、もう温まっています。2曲目からはとっくに超えているので待ちません。
竹弘が止めて休ませた(suspend)後に起こした時も、currentTime は続きから数えるので待ちません。

DECK_OUTPUT_WARMUP_MAX_MS … 待つ長さの上限。音の出口が動いていない(suspended のまま)時に、
                             鳴らせないまま止まらないための保険(上限が来たら、そのまま鳴らす)
*/
const DECK_OUTPUT_WARMUP_SEC = 1.0;
const DECK_OUTPUT_WARMUP_MAX_MS = 2000;

/**
 * 音の出口が DECK_OUTPUT_WARMUP_SEC 秒 動くまで待ちます(v315)。
 *
 * すでに温まっている時・音量回路が無い時は、すぐ終わります。
 *
 * @return {Promise<void>}
 */
function waitDeckOutputWarm(){

    if(!deckAudioCtx || deckAudioCtx.currentTime >= DECK_OUTPUT_WARMUP_SEC){ return Promise.resolve(); }

    const startMs = performance.now();
    const startCtxSec = deckAudioCtx.currentTime;

    return new Promise(function(resolve){

        /*
        残りの秒数だけ待ってから確かめ直します(音の時計は束ごとに進むので、少し余計に待つ)。
        上限を過ぎたら、温まっていなくても進みます。
        */
        function check(){

            const waitedMs = performance.now() - startMs;

            if(deckAudioCtx.currentTime >= DECK_OUTPUT_WARMUP_SEC || waitedMs >= DECK_OUTPUT_WARMUP_MAX_MS){

                console.log(
                    "音の出口を温めました : 無音で " + Math.round(waitedMs) + "ms 待ってから鳴らします" +
                    "(音の出口が動いた時間 " + startCtxSec.toFixed(2) + " → " + deckAudioCtx.currentTime.toFixed(2) + "秒" +
                    (deckAudioCtx.currentTime >= DECK_OUTPUT_WARMUP_SEC ? "" : " / ⚠️ 上限まで待っても温まらなかった。音の出口 " + deckAudioCtx.state) + ")"
                );

                resolve();
                return;

            }

            const restMs = (DECK_OUTPUT_WARMUP_SEC - deckAudioCtx.currentTime) * 1000;

            setTimeout(check,Math.max(20,Math.min(restMs + 20,DECK_OUTPUT_WARMUP_MAX_MS - waitedMs)));

        }

        check();

    });

}

/**
 * 音量回路を用意します。すでにあれば何もしません。
 *
 * ⚠️ **必ずユーザーの操作(タップ)の中から呼ぶこと。**
 *    ブラウザは、操作と関係なく音を鳴らし始めることを禁じています。
 *    操作の外で作ると眠ったまま(suspended)になり、**音が出なく
 *    なります**。
 */
function ensureDeckAudioGraph(){

    if(deckAudioCtx){ return; }

    try{

        /*
        (v314)「音の出口のゆとり」が大きめの時は、latencyHint を渡します(上の DECK_OUTPUT_ROOMY_KEY の説明)。
        (v315)大きめが初めの設定。🐛 のスイッチで「ふつう」にした時だけ、v313 までと同じく何も渡しません。
        { latencyHint: 0.1 } は「0.1秒ぶん先まで音を用意しておいてよい」という頼み方です
        (Chrome は端末に合わせて近い大きさに丸めます。実際の値は下のログの baseLatency)。
        */
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        let roomy = isDeckOutputRoomy();

        if(roomy){
            /*
            頼み方を受け付けない古いブラウザでは、ここでエラーになります。その時は今までどおり(ふつう)で作ります
            (外側の catch へ落ちると、音量回路ごと作られなくなるため)。
            */
            try{
                deckAudioCtx = new AudioContextClass({ latencyHint: DECK_OUTPUT_ROOMY_SEC });
            }
            catch(error){
                console.warn("音の出口のゆとりを大きめにできませんでした(ふつうで作ります) :",error.name,error.message);
                deckAudioCtx = null;
                roomy = false;
            }
        }

        if(!deckAudioCtx){ deckAudioCtx = new AudioContextClass(); }

        /*
        全体の音量つまみ(v239)を、デッキの回路より先に作ります。
        デッキの音量つまみは、スピーカーではなくここへつなぎます。
        */
        deckMasterGain = deckAudioCtx.createGain();
        deckMasterGain.gain.value = 1;
        deckMasterGain.connect(deckAudioCtx.destination);

        [deckAudioA,deckAudioB].forEach(function(deck){

            const source = deckAudioCtx.createMediaElementSource(deck);

            const gain = deckAudioCtx.createGain();

            gain.gain.value = 1;

            /*
            源(曲)→ 音量つまみ → 全体の音量つまみ → スピーカー、と
            数珠つなぎにします。connect が「配線する」命令です。
            (v238まではスピーカーへ直接つないでいました)
            */
            source.connect(gain);
            gain.connect(deckMasterGain);

            /*
            ⚠️ <audio> 側の音量を1に戻します(v175で追加した命綱)。

            音は「<audio>.volume × GainNodeの値」という掛け算で決まり
            ます。回路ができる前に <audio>.volume が0にされていると、
            **GainNodeをいくら上げても 0 × 1 = 0 で無音のまま**です。

            v174でまさにこの事故が起きました(竹弘の実機報告:
            「デッキBの再生に失敗。シークだけ動いて音がなりません」)。
            回路ができる前の音量調整が <audio>.volume に書き込まれ、
            回路ができた後は誰もそれを1に戻さなかったためです。

            ここで1に揃えておけば、以後の音量は下の setDeckVolume /
            rampDeckVolume が GainNode だけで受け持ちます。
            */
            deck.volume = 1;

            deckGains.set(deck,gain);

        });

        /*
        (v314)音の出口のゆとりも一緒に書きます。baseLatency は「Chrome が音を用意しておく量(秒)」で、
        ゆとりを大きめにすると増えます。古い Chrome には無いので、無ければ書きません。
        */
        const baseLatencyMs = isFinite(deckAudioCtx.baseLatency) ? Math.round(deckAudioCtx.baseLatency * 1000) : null;

        console.log(
            "デッキの音量回路を作りました(音の出口のゆとり : " +
            (roomy ? "大きめ " + Math.round(DECK_OUTPUT_ROOMY_SEC * 1000) + "ms を頼みました" : "ふつう") +
            (baseLatencyMs !== null ? " / baseLatency " + baseLatencyMs + "ms" : "") +
            " / " + deckAudioCtx.sampleRate + "Hz)"
        );

        /*
        (v332)Chrome の遅れの見張りを始めます(下の 3-5)。同期モードが「② を測った時と今の差」で
        送り出す時刻を直すのに使います(js/sync.js の getSyncChromeFix)。
        */
        startDeckChromeLatencyWatch();

        /*
        (v312)新しい伸び縮み(Signalsmith Stretch)の用意を始めます(js/stretch.js)。
        用意は裏で進み、できたら「音量つまみ → 部品 → 全体の音量つまみ」につなぎ直します
        (上の【回路のかたち】の、音量つまみと全体の音量つまみの間に1つずつ入る)。
        typeof で確かめるのは、js/stretch.js を読まない検証ページでも止まらないためです。
        */
        if(typeof startDeckStretch === "function"){ startDeckStretch(); }

    }
    catch(error){

        /*
        作れなかった時は、今までどおり <audio>.volume で音量を
        変えます(下の各関数が自動的にそちらへ切り替わります)。

        音は普通に鳴り続けるので、竹弘が困ることはありません。
        フェードの滑らかさだけが落ちます。
        */
        console.error(
            "音量回路を作れませんでした(音量は<audio>で制御します) :",
            error.name,error.message
        );

        deckAudioCtx = null;
        deckGains.clear();
        deckMasterGain = null;

    }

}

/**
 * 眠っている音量回路を起こします。
 *
 * AudioContext は、しばらく音を出さないでいるとブラウザやOSに
 * 眠らされる(suspended)ことがあります。眠ったままだと**音が
 * 一切出ません**。曲を鳴らす前と、竹弘が画面に触れた時に起こします。
 *
 * ⚠️ close() は絶対に呼ばないこと。v157で、閉じるとスマホの
 *    オーディオ出力ごと止まり、次に音を出す時「ブッ」というノイズが
 *    出る不具合になりました(竹弘が規則性を見つけて特定)。
 */
function resumeDeckAudio(){

    /*
    【v238】「止めたので出口を休ませる」予約が残っていたら、取り消します
    (下の 3-3 の sleepDeckAudioSoon)。止めてから0.5秒以内に鳴らし直した時、
    鳴り始めた後に休まされてしまわないためです。
    */
    cancelDeckAudioSleep();

    if(!deckAudioCtx){ return; }

    if(deckAudioCtx.state === "suspended"){

        /*
        【v238】すでに起こしている途中なら、二重には起こしません。
        resume() は少し時間がかかり(実測で約0.3秒)、その間 state は
        "suspended" のままです。
        */
        if(deckAudioWakePending){ return; }

        /*
        【開発用調査ログ】(v238)このアプリが自分で休ませていた時だけ、
        「何秒休んでいたか」「起きるまで何msかかったか」を🐛パネルに出します。
        performance.now() は「ページを開いてから何ミリ秒か」を返します。
        */
        const sleptAtMs = deckAudioSleptAtMs;
        const wakeStartMs = performance.now();

        deckAudioSleptAtMs = null;
        deckAudioWakePending = true;

        deckAudioCtx.resume().then(function(){

            deckAudioWakePending = false;

            if(sleptAtMs !== null){

                console.log(
                    "音の出口を起こしました : 休んでいた " +
                    ((wakeStartMs - sleptAtMs) / 1000).toFixed(1) + "秒" +
                    " / 起きるまで " + Math.round(performance.now() - wakeStartMs) + "ms"
                );

            }

        }).catch(function(error){

            deckAudioWakePending = false;

            console.error("音量回路を起こせませんでした :",error.name,error.message);

        });

    }

}


// ==========================================================
// 3-3. 竹弘が止めた時は、音の出口を休ませる(v238)
// ==========================================================
/* ------------------------------------------------------------
   【何が起きていたか(竹弘の報告、2026-10-17)】

       「イヤホンタッチで一時停止した後、1回目のタッチでは一時停止
         解除にならない。必ずもう一度タッチで解除になる。ネイティブ
         アプリでは、そんなことはない」(イヤホンは Victor HA-A6T)

   v237 のログ(js/media-session.js の logMediaSessionAction)と実機の
   テストで、仕組みが分かりました。

       ① ノリRunは一時停止しても、音の出口(上の deckAudioCtx)を開けた
          まま、聞こえない無音を流し続けていた
       ② Bluetooth の音の流れが止まらないので、イヤホンは「まだ鳴って
          いる」と思い、1回目のタッチを ⏸ として送る
       ③ Android 版の Chrome は、止まっている時に届いた ⏸ をページへ渡す
          前に捨てる(Chromium の MediaNotificationController の onPause)
       ④ 2回目のタッチで、やっと ▶ が送られる

   その証拠に、⏸ の後1分待つと1回で再開できました。Chrome は30〜40秒
   無音が続くと、自分で出口を休ませるためです(同期モードの確認A で
   分かったこと)。ネイティブアプリは止めると出口を閉じるので、
   イヤホンにも「止まった」と伝わります。

   ------------------------------------------------------------
   【直し方:竹弘が止めたら、こちらから出口を休ませる】

       止めた(イヤホン・通知・ロック画面の ⏸ / ■)
         → 0.5秒後に出口を休ませる(AudioContext の suspend)
       鳴らし直す(▶ / ■ / 曲のタップ …)
         → 鳴らす前に起こす(上の resumeDeckAudio)

   ⚠️ 代わりに、再開の鳴り出しが毎回 約0.3秒遅れます(出口を起こす時の
      引っかかり)。今までも1分以上止めた後はそうなっていました。曲は
      止めた所から続くだけで、拍はずれません。

   ⚠️ close() は使いません(上の resumeDeckAudio のコメント。v157 の
      「ブッ」というノイズ)。suspend は「一時停止」で、閉じはしません。

   ------------------------------------------------------------
   【なぜ0.5秒待ってから休ませるのか】

   ノリノリアシストは、止めた知らせ('pause')を受けてから、予約済みの
   カチッを取り消します(js/metronome.js)。この知らせは少し遅れて届く
   ので、止めた瞬間に出口を休ませると、取り消す前のカチッが出口の中に
   残り、**再開した瞬間に鳴ってしまう**おそれがあります。カチッは長くても
   0.3秒なので、0.5秒待てば片付いています。

   ------------------------------------------------------------
   【休ませない時】

       ・待っている0.5秒の間に、また鳴り始めた(2枚のデッキのどちらか)
       ・同期モードの画面を開いていて、出口を休ませない信号が流れている
         (js/sync.js の v232。②③のピッ・カチッと、スタートの精度のため)
       ・(v330)同期スタート後(同期モードで走っている間)。止めても休ませない
         (再開した時に、② を測った時と同じ出口の状態のままにするため。isDeckAudioWantedAwake の下の【v330】)

   ------------------------------------------------------------
   【鳴らし直す入口で起こし忘れても、音は出るようにしてある】

   曲を鳴らす入口はいくつもあります(▶・■・曲のタップ・マイピッチ設定や
   のり注入を閉じた時の続き …)。1つでも起こし忘れると、**曲が進んでいる
   のに音が出ない**という、走行中にいちばん困る失敗になります。

   そこで下の「保険」が、曲が鳴り始めた知らせ('play')のたびに出口を
   確かめ、休んでいたら起こします。主な入口(▶・■・曲のタップ)では
   鳴らす前に起こしているので、保険が働くのは起こし忘れた時だけです
   (その時は🐛パネルに知らせを出すので、入口を直せます)。
   ------------------------------------------------------------ */

// 止めてから出口を休ませるまでの待ち(秒)。理由は上の【なぜ0.5秒…】
// ⚠️ (v312)新しい伸び縮みの部品の遅れ(0.15秒。js/stretch.js)より長くしておくこと。部品の中に残った
//    止める前の音が出切ってから休ませないと、次に起こした時に、その古い音が一瞬鳴る
const DECK_AUDIO_SLEEP_DELAY_SEC = 0.5;

// 休ませる予約(setTimeout の番号)。null = 予約なし
let deckAudioSleepTimerId = null;

/*
このファイルが自分で出口を休ませた時刻(performance.now のミリ秒)。
null = 休ませていない。使い道は2つです。

    ・画面に触れた時に起こさない判断(下の resumeDeckAudioOnTouch)… 本番の処理
    ・起こした時に「何秒休んでいたか」を🐛パネルに出す … 【開発用調査ログ】(v238)

⚠️ ログを消す時も、この変数は消さないこと(触っただけで出口が起きて、
   イヤホンの1回目のタッチがまた効かなくなる)。
*/
let deckAudioSleptAtMs = null;

// 出口を起こしている途中か(resume() の答えを待っている間 true。上の resumeDeckAudio)
let deckAudioWakePending = false;

/**
 * 竹弘が曲を止めた後に呼びます。少し待ってから、音の出口を休ませます(v238)。
 *
 *     呼ぶ所 … イヤホン・通知・ロック画面の ⏸(js/media-session.js)
 *              ■ボタン(js/upper-area.js)
 *
 * ⚠️ 呼ぶ側は、audioPlayer.pause() の**後で**呼ぶこと(止めてから休ませる)。
 */
function sleepDeckAudioSoon(){

    if(!deckAudioCtx){ return; }

    // 前の予約が残っていたら置き換えます(2回押された時など)
    cancelDeckAudioSleep();

    deckAudioSleepTimerId = setTimeout(function(){

        deckAudioSleepTimerId = null;

        // 待っている間に、どちらかのデッキがまた鳴り始めていたら休ませません
        if(!deckAudioA.paused || !deckAudioB.paused){ return; }

        // 同期モードが出口を起こしておきたい間は、休ませません
        if(isDeckAudioWantedAwake()){ return; }

        // すでに休んでいる(ブラウザが休ませた)なら、何もしません
        if(deckAudioCtx.state !== "running"){ return; }

        deckAudioCtx.suspend().then(function(){

            /*
            ⚠️ suspend は少し時間がかかります。休ませている途中で、竹弘が
               もう鳴らし直していたら、すぐ起こし直します。

            play() を呼ぶと paused はその場で false になるので、ここで
            確かめれば間に合います。起こし直さないと、**曲は進むのに音が
            出ない**ことになります。
            */
            if(!deckAudioA.paused || !deckAudioB.paused){

                console.warn("音の出口を休ませている間に鳴り始めたので、すぐ起こし直します");

                resumeDeckAudio();

                return;

            }

            deckAudioSleptAtMs = performance.now();

            // 【開発用調査ログ】(v238)
            console.log("音の出口を休ませました(竹弘が止めたため。イヤホンの1回目のタッチで再開できるように)");

        }).catch(function(error){

            console.error("音の出口を休ませられませんでした :",error.name,error.message);

        });

    },DECK_AUDIO_SLEEP_DELAY_SEC * 1000);

}

/**
 * 「出口を休ませる」予約を取り消します(v238)。予約が無ければ何もしません。
 */
function cancelDeckAudioSleep(){

    if(deckAudioSleepTimerId === null){ return; }

    clearTimeout(deckAudioSleepTimerId);

    deckAudioSleepTimerId = null;

}

/**
 * ほかの係が「出口を起こしておきたい」と言っているかを返します(v238)。
 *
 *     ・同期モードの画面を開いている間、js/sync.js が聞こえない小さな信号
 *       (syncKeepAwakeNode)を流して出口を休ませないようにしています(v232)
 *     ・【v245】寝ずの番(レイヤー5。js/keep-awake.js)が起こしている間
 *       (同期スタート後に止めている間。聞こえない信号で、凍結させない)
 *     ・【v330】同期スタート後(syncState.running の間)は、止めても休ませない(下の【v330】の説明)
 *
 * その間に休ませると、その工夫が台無しになります。
 *
 * ⚠️ typeof で確かめるのは、js/sync.js・js/keep-awake.js が無い時(将来消した
 *    時など)にもエラーにならないようにするためです。typeof は、まだ無い名前
 *    でもエラーにならず "undefined" を返します。
 *
 * @return {boolean} true = 休ませない
 */
function isDeckAudioWantedAwake(){

    if((typeof syncKeepAwakeNode !== "undefined") && syncKeepAwakeNode !== null){ return true; }

    // 【v330】同期スタート後は、止めても休ませない(下の説明)
    if((typeof syncState !== "undefined") && syncState.running){ return true; }

    return (typeof isKeepAwakeSounding === "function") && isKeepAwakeSounding();

}

/*
【v330】同期スタート後に止めた時、音の出口を休ませない(すべてのスマホ)

v328 の実機(2026-12-19)で、XPERIA の再開が竹弘の耳で合ったのは、止めた後に出口を起こした直後に
「⚠️ 音の出口がつまずきました +101ms」が出た時だけでした(7回中2回)。出口が動き出すたびに
「隠れた約0.1秒の遅れが入るか・入らないか」が選び直しになり、② を測った時と違う方になると約0.1秒ずれます。
v329 の★実測では、その状態が Chrome の遅れ(AudioContext.playbackStats の averageLatency)に表れていました
(合った区間 344ms・合わなかった区間 275ms。7区間とも竹弘の耳と一致)。

同期の一時停止では、v238 から上の sleepDeckAudioSoon が0.5秒後に出口を休ませ、寝ずの番(js/keep-awake.js)が1.5秒後に
起こしていたので、止めるたびに選び直しになっていました。v329 で🐛の実験のスイッチ「🔌 止めた時」を「休ませない」に
すると、XPERIA の再開は8回とも合いました(竹弘「「休ませない」が正解で効果がありです」2026-12-19)。
→ v330 から、同期スタート後(syncState.running の間)は止めても休ませません。XPERIA 専用にはしません
  (竹弘「メモリ(RAM)が4GBで処理も遅い機種でも、早い機種と同等の機能を実現する為の施策」)。

    ⚠️ 休ませていたのは、イヤホンの1回のタッチで再開できるようにするためでした(上の 3-3 の【何が起きていたか】と、
       js/keep-awake.js の【流れ】)。休ませなくても、止めて1.5秒後には寝ずの番の聞こえない曲で「再生中」になるので、
       イヤホンの ⏸ は届きます(v329 の実機で、イヤホンの1回のタッチで5回とも再開できた)。
    ⚠️ 止めたまま同期モードを終えた時は、ここでは休ませる理由が無くなるので、js/sync-lock.js の finishSyncRun が
       sleepDeckAudioSoon を呼び直して休ませます(v329 までは、止めて1.5秒以内に終えると、起きたまま残ることがあった)。
    ⚠️ 合わせた時(② と 🎯 を決めた時)の出口の状態と、走っている時の状態が違う時(抜けて入り直す・イヤホンを
       つなぎ直す・次の日)のずれは、これでは直りません。v332 から、js/sync.js の getSyncChromeFix が
       「② を測った時と今の Chrome の遅れの差」で自動で直します(下の 3-5 の見張りの値を使う)。
*/

/*
【保険】曲が鳴り始めた時に、出口が休んでいたら起こします(v238)。

上の【鳴らし直す入口で起こし忘れても…】の仕組みです。主な入口では鳴らす
前に起こしているので、ここが働くのは起こし忘れた入口があった時だけです。
その時は🐛パネルに知らせを出します(どの入口かを探す手がかり)。

⚠️ deckAudioA / deckAudioB / audioPlayer は js/config.js で作られていて、
   このファイルより先に読み込まれるので、ここで耳を付けて大丈夫です。
*/
bindDeckEvent("play",function(){

    // 休ませる予約が残っていたら取り消します(鳴り始めたので)
    cancelDeckAudioSleep();

    // ⚠️ 入口で起こしている途中(deckAudioWakePending)なら、起こし忘れではありません
    if(deckAudioCtx && deckAudioCtx.state === "suspended" && !deckAudioWakePending){

        console.warn("曲が鳴り始めたのに音の出口が休んでいたので、起こしました(起こし忘れの入口があります)");

        resumeDeckAudio();

    }

});

/**
 * デッキの音量を、その場で設定します。
 *
 * @param {HTMLAudioElement} deck   - 対象のデッキ
 * @param {number}           volume - 0(無音)〜1(最大)
 */
function setDeckVolume(deck,volume){

    const gain = deckGains.get(deck);

    // 回路が無い時は、今までどおり <audio> の音量を使います
    if(!gain){

        deck.volume = volume;

        return;

    }

    /*
    ⚠️ <audio> 側は必ず1に固定します(v175)。

    音量を持つのは GainNode ただ1つ、と決めておかないと、
    「<audio>.volume × GainNode」の掛け算のどちらかに0が残って
    無音になる事故が起きます(v174で実際に起きました。詳しくは
    ensureDeckAudioGraph のコメント)。
    */
    deck.volume = 1;

    const now = deckAudioCtx.currentTime;

    /*
    先に、予約してある変化を取り消します。

    これを忘れると、進行中のフェードと今回の指定が競合して、
    音量が行ったり来たりします。
    */
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(volume,now);

}

/**
 * デッキの音量を、あらかじめ用意した曲線に沿って変えるよう予約します。
 *
 * **これがv174の心臓部です。** 1回呼ぶだけで、あとは音を作る側が
 * 正確に実行してくれます。メインスレッド(JavaScript)は解放され、
 * 竹弘が画面を触っていても、画面が消えていても、音は乱れません。
 *
 * @param {HTMLAudioElement} deck        - 対象のデッキ
 * @param {Float32Array}     curve       - 音量の道すじ(0〜1の値の並び)
 * @param {number}           durationSec - かける時間(実秒)
 */
function rampDeckVolume(deck,curve,durationSec){

    const gain = deckGains.get(deck);

    if(!gain){

        /*
        回路が無い環境では、フェードせずに終わりの音量へ飛ばします。
        AudioContext に対応していないブラウザはほぼ無いので、実際に
        ここを通ることはまず起きません。
        */
        deck.volume = curve[curve.length - 1];

        return;

    }

    // <audio> 側は必ず1に固定(理由は setDeckVolume のコメント)
    deck.volume = 1;

    const now = deckAudioCtx.currentTime;

    gain.gain.cancelScheduledValues(now);

    /*
    setValueCurveAtTime は「この道すじを、この時間で辿って」という
    予約です。曲線の形を自由に決められるので、クロスフェードの谷も
    そのまま表現できます。
    */
    gain.gain.setValueCurveAtTime(curve,now,durationSec);

}

// ==========================================================
// 3-4. 全体の音量つまみ(v239)
// ==========================================================
/*
曲(2枚のデッキ)とノリノリアシストの音を、まとめて上げ下げするつまみです。

【いまの使い道(v241)】

同期スタート後の一時停止(js/sync.js の 5-5)です。止めた時につまみを 0 にし、
再開した時にみんなの拍へ合わせ直してから 1 に戻します。合わせ直している間
(音量0で曲を鳴らしている間)にまた止められても、各デッキの音量つまみを1に戻す
取りやめ(js/connect.js の cancelConnect)の後ろで消えたままにできるためです。

(v239〜v240 では同期モードの「音だけ消す」に使っていました。イヤホンが
 2回タップになったので、v241 で本当の一時停止 + 合わせ直しに作り替えました)

【なぜ <audio> の消音(muted)を使わないのか】

鳴っている曲の消音を戻すと、曲の位置が約60ms先へ跳びました(同期モードの
確認C、2026-10-12)。みんなと拍を揃えている最中に跳ぶと、その人だけずれます。
音量つまみなら、曲の進み方には一切触りません。

⚠️ クロスフェードの音量の動きは、各デッキの音量つまみ(setDeckVolume /
   rampDeckVolume)のままです。全体のつまみはその後ろで掛け算されるだけ
   なので、繋いでいる途中に消しても戻しても、フェードの形は崩れません。
⚠️ 🔈ボタンもこのつまみに乗せ替える予定です(ルート①)。その時は「🔈 と
   同期の一時停止」の両方を見て値を決める形にすること(片方が戻した時に、
   もう片方で消しているのに鳴り出さないように)。
*/

// 消す・戻す時に、音量を変えきるまでの時間(秒)。一瞬で変えると「プツッ」と鳴るため
const DECK_MASTER_FADE_SEC = 0.03;

/**
 * 全体の音量つまみがあるかを返します(v239)。
 *
 * 音の回路を作れなかった古いブラウザでは無いので、その時は呼ぶ側が
 * デッキの音量で代わりにします(js/sync.js の setSyncResumeVolume)。
 *
 * @return {boolean}
 */
function hasDeckMaster(){

    return deckMasterGain !== null;

}

/**
 * 曲やアシストの音を、どこへつなげばよいかを返します(v239)。
 *
 * 全体の音量つまみがあればそこ、無ければスピーカー(destination)です。
 * js/metronome.js のアシストの音量つまみが使います。
 *
 * @return {AudioNode|null}
 */
function getDeckOutput(){

    if(deckMasterGain){ return deckMasterGain; }

    return deckAudioCtx ? deckAudioCtx.destination : null;

}

/**
 * 全体の音量を変えます(v239)。DECK_MASTER_FADE_SEC 秒かけて変えます。
 *
 * (v312)delaySec を渡すと、その秒数だけ後から変え始めます(今の音量のまま待つ)。
 * 全体の音量つまみは新しい伸び縮みの部品の後ろにあるので、曲に合わせて上げる時は、部品の遅れ
 * (getDeckStretchLatencySec)を渡します(js/sync.js の raiseSyncResume。上の【回路のかたち】の v312)。
 * 渡さなければ 0(今すぐ。v311 までと同じ)。
 *
 * @param {number} volume     - 0(消す)〜1(いつもの大きさ)
 * @param {number} [delaySec] - 何秒後から変え始めるか(省略すると 0)
 */
function setDeckMasterVolume(volume,delaySec){

    if(!deckMasterGain || !deckAudioCtx){ return; }

    const gainParam = deckMasterGain.gain;
    const now = deckAudioCtx.currentTime;

    // 渡されなかった・おかしな値の時は 0(今すぐ)。isFinite は「ふつうの数か」を確かめる命令です
    const waitSec = (isFinite(delaySec) && delaySec > 0) ? delaySec : 0;

    /*
    予約してある変化を取り消し、今の値から始めて、まっすぐ目当ての値へ
    近づけます(linearRampToValueAtTime)。途中で何度押されても、その時の
    値から滑らかに向きを変えます。
    (v312)待つ時は、待ち終わる時刻にも今の値を置いてから、そこから変え始めます
    (置かないと、今から待ち終わりまでの間もゆっくり変わってしまうため)。
    */
    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(gainParam.value,now);

    if(waitSec > 0){ gainParam.setValueAtTime(gainParam.value,now + waitSec); }

    gainParam.linearRampToValueAtTime(volume,now + waitSec + DECK_MASTER_FADE_SEC);

}

/*
画面のどこかが触られたら、音量回路を起こします。

【なぜ「どこでも」なのか】
眠るきっかけ(バックグラウンドへ回る、OSの省電力)は、こちらから
見えません。再生ボタンの中だけで起こす作りにすると、別の操作の
後で眠ったまま曲が始まり、**無音のまま再生が進む**ことがあります。

タップのたびに1回状態を見るだけなので、負担にはなりません。
passive:true は「この処理は画面のスクロールを邪魔しません」という
ブラウザへの申告で、指の動きが滑らかになります。

【v238】このアプリが自分で休ませた出口は、触っただけでは起こしません
(下の resumeDeckAudioOnTouch)。理由は2つあります。

    ① ■ で止めると、同じタップの click がここにも届きます(■ の処理の
       後で、画面全体へ伝わってくる)。起こすと、■ が入れたばかりの
       「休ませる予約」まで取り消してしまいます
    ② イヤホンで止めた後に画面へ触れただけで出口が開くと、イヤホンが
       また「鳴っている」と思い、1回目のタッチが効かなくなります

その代わり、曲を鳴らす入口(▶・■・曲のタップ …)と、曲が鳴り始めた時の
保険(上の 3-3)が必ず起こします。ブラウザやOSが休ませた時は、今までどおり
触ったら起こします。
*/
[ "click","touchstart" ].forEach(function(eventName){

    document.addEventListener(eventName,resumeDeckAudioOnTouch,{passive:true});

});

/**
 * 画面に触れた時に、音の出口を起こします(v238 で上の受け口から分けた)。
 *
 * このアプリが自分で休ませている時(休ませる予約を入れた後も含む)は
 * 何もしません。理由は上のコメントの①②です。
 */
function resumeDeckAudioOnTouch(){

    if(deckAudioSleepTimerId !== null || deckAudioSleptAtMs !== null){ return; }

    resumeDeckAudio();

}


// ==========================================================
// 3-5. Chrome の遅れの見張り(v332)
// ==========================================================
/*
【Chrome の遅れとは】

AudioContext.playbackStats(Chrome 156 から。竹弘の3台とも読めた)の averageLatency・minimumLatency・maximumLatency です。
Chrome が「音を作ってから、スピーカー・イヤホンへ出るまで」として数えている長さ(秒)で、
resetLatency() で数え直すと、それより後に鳴らした音の分だけの「平均・いちばん短い・いちばん長い」になります。
Chrome は約1秒ごとに中身を新しくします(数え直した直後は 0)。

【なぜ見張るのか】(v329・v330 の実機。2026-12-19)

XPERIA は、音の出口が動き出すたびに、隠れた約70ms の遅れが「入る・入らない」のどちらかになります。
その状態は Chrome の遅れに出ます(入った時 336〜344ms・入らない時 275ms)。outputLatency には出ません(224ms のまま)。

    スピーカー … Chrome の遅れの差  69ms / 竹弘が 🎯 で耳で直した量 約80ms
    Bluetooth  … Chrome の遅れの差 −69ms(501 → 432)/ ② を測り直した差 −64ms(729 → 665)

② を測った時と違う状態で走ると、その差だけ耳に届く時刻がずれます(v329 の7区間とも竹弘の耳と一致)。
→ js/sync.js が ② を測った時の値を覚えておき、スタート・再開・🎯 のたびに、いまの値との差だけ
  送り出す時刻をずらします(js/sync.js の getSyncChromeFix。竹弘 OK 2026-12-20)。S20 はいつも 269ms で、差は 0 です。

【v333 Chrome の遅れを2つに分けて控える】(v332 の実機 2026-12-20)

Chrome の遅れは「スマホ(Android)が申告する遅れ」(AudioContext.outputLatency)と「Chrome 自身の分」の足し算です。

    Chrome 自身の分 = Chrome の遅れ − スマホの申告

    XPERIA  … 自身 117 ⇄ 48(隠れた約70ms はここに出る。スピーカーでも Bluetooth でも)/ 申告はほぼ同じ → 耳と合う
    S26     … 自身 53 ⇄ 47(ほぼ同じ)/ 申告 216 ⇄ 456(Bluetooth の出口の状態が2つある)
              → 申告は 240ms 変わるのに、② を状態ごとに並べると本当の差は約50ms だけ(456 の時 636〜653ms / 216 の時 575〜608ms)
    S20     … 自身 45〜53・申告 216〜224 のまま

→ v332 は Chrome の遅れの差(S26 で +234ms)で直して、S26 の Bluetooth で約0.18秒ずれた。v333 から js/sync.js は
  **Chrome 自身の分の差だけ**で直します(readDeckChromeLatencyState の ownMs)。申告(outMs)は、大きく変わった時に
  🐛 で知らせるのに使うだけです(本当のずれは、アプリが読める数字のどこにも出ないため)。

【v333 画面が消えている間の区切りは使わない】

画面が消えている間、Chrome の遅れは申告と同じ値に固まります(S26 は2分間 457〜457・S20 は 220。自身の分が 0 に見える)。
v332 では、S20 が画面をつけて4秒後の再開で、消えていた間の値(220)を使って −49ms 直してしまいました。
→ 画面が見えていない間の区切りは控えず、見えるようになった瞬間に数え直します(handleDeckChromeLatencyVisibility)。
  いちばん短い値といちばん長い値が同じ区切り(固まった数字)も控えません。
  控え(recent)は捨てないので、画面を消したままのイヤホンの再開は、消す前の値で直します。

【測り方】

音の出口が動いている間(state が "running")だけ、DECK_CHROME_LATENCY_WINDOW_MS(2秒)ごとに
「数え直してからの平均」を読んで控え、また数え直します(この2秒ぶんを「区切り」と呼びます)。
いまの値(readDeckChromeLatencyMs)は、直近 DECK_CHROME_LATENCY_KEEP(3)回の区切りのまん中の値です
(約6秒ぶん。出口がつまずいた瞬間をまたいだ区切りが1つ混ざっても、まん中の値は動かない)。
控えが3回に満たない時は、いちばん新しい区切りの値を使います(動き出したばかりの1回目は、つまずきが混ざりやすいため)。

出口を休ませた・起こした(statechange)時は、控えを捨てて数え直します。起こした時に状態が選び直しになるためです。

    ⚠️ 数え直し(resetLatency)を呼ぶのは、ここだけにすること。ほかで呼ぶと、ここの平均が短い間の値になります。
       js/debug-log.js の★実測も、v332 からはここの区切り(getDeckChromeLatencyLast)を集めて書きます
       (v329〜v331 は、★実測が自分で数え直していた)。
    ⚠️ 明らかにおかしい値(0 以下・DECK_CHROME_LATENCY_MAX_MS より長い)は控えません
       (S26 の Bluetooth で、outputLatency が 516296ms と出たことがある。こちらでも起きるかもしれないため)。
    ⚠️ イヤホンをつないだ・切った直後の数秒は、控えにまだ前の道(スピーカー・Bluetooth)の値が残っています
       (区切りが新しくなるまで最大 約4秒)。同期モードのスタートは、先に鳴らし始める直前にもう一度読み直します
       (js/sync.js の refreshSyncStartChromeFix)。
    ⚠️ 読めない端末(playbackStats の無い古い Chrome)では、いつも null です。js/sync.js は直しません(v331 までと同じ)。
    ⚠️ 2秒ごとに数字を3つ読むだけなので、軽さには響きません。出口が休んでいる間は見回りも止まっています。
*/

// 何msごとに区切るか(Chrome は約1秒ごとに中身を新しくするので、2秒なら1回以上は新しくなっている)
const DECK_CHROME_LATENCY_WINDOW_MS = 2000;

// いまの値を、直近何回の区切りのまん中で決めるか
const DECK_CHROME_LATENCY_KEEP = 3;

// これより長い平均はおかしいとみなして控えない(ms。Bluetooth でも 0.5秒前後)
const DECK_CHROME_LATENCY_MAX_MS = 3000;

/*
見張りの控え(v332)。

    timerId   … 2秒ごとの見回りの受付番号(0 = 止まっている)
    listening … 音の出口の statechange の受け口を付けたか
    missing   … この Chrome では読めない(true なら何もしない)
    startMs   … いまの区切りを数え始めた時刻(指の時計 ms)
    recent    … 直近の区切り { avgMs, outMs }(ms。v333 から2つの組。outMs は申告が読めなかった時 null)。
                新しいものが後ろ。出口を休ませた・起こした時に空にする(画面が消えた時は空にしない)
    last      … いちばん新しい区切り { no, avgMs, outMs, minMs, maxMs, atMs, spanMs }。まだ無ければ null(outMs は v333 から)
                (出口を休ませた・起こした時も残す。js/debug-log.js が no で「新しい区切りが来たか」を見分けるため)
    no        … 区切りの通し番号
*/
const deckChromeLatency = {
    timerId: 0,
    listening: false,
    missing: false,
    startMs: 0,
    recent: [],
    last: null,
    no: 0
};

/**
 * Chrome の遅れの見張りを始めます(v332)。ensureDeckAudioGraph が、音の出口を作った直後に1回だけ呼びます。
 */
function startDeckChromeLatencyWatch(){

    if(!deckAudioCtx || deckChromeLatency.listening || deckChromeLatency.missing){ return; }

    const stats = deckAudioCtx.playbackStats;

    if(!stats || typeof stats.averageLatency !== "number" || typeof stats.resetLatency !== "function"){

        deckChromeLatency.missing = true;

        console.log("Chrome の遅れ : この Chrome では読めません(AudioContext.playbackStats が無い)。同期モードの「Chrome の遅れの差」の直しは使いません");

        return;

    }

    deckChromeLatency.listening = true;

    /*
    statechange は、音の出口が動き出した・休んだ時に届く知らせです(running / suspended)。
    addEventListener で付けるのは、js/debug-log.js も同じ知らせを聞いているためです
    (onstatechange に入れる形だと、後から入れた方だけが残る)。
    */
    deckAudioCtx.addEventListener("statechange",handleDeckChromeLatencyState);

    // (v333)画面が消えた・ついた時は、区切りを数え直します(上の【v333 画面が消えている間の区切りは使わない】)
    document.addEventListener("visibilitychange",handleDeckChromeLatencyVisibility);

    // 作った時点の状態で、見回りを始める(もう動いていれば)
    handleDeckChromeLatencyState();

}

/**
 * 画面が消えた・ついた時に呼ばれます(v333)。いまの区切りを捨てて数え直します。
 *
 * 消えていた間の数字が、見えるようになった後の区切りに混ざらないようにするためです。
 * 控え(recent)は捨てません(消す前の値は、画面を消したままの再開でも使える)。
 */
function handleDeckChromeLatencyVisibility(){

    if(deckAudioCtx && deckAudioCtx.state === "running"){ resetDeckChromeLatency(performance.now()); }

}

/**
 * 音の出口が動き出した・休んだ時に呼ばれます(v332)。控えを捨てて、動いている間だけ見回ります。
 */
function handleDeckChromeLatencyState(){

    const watch = deckChromeLatency;

    // 起こした時に状態が選び直しになるので、前の控えは使いません(上の【測り方】)
    watch.recent = [];

    if(deckAudioCtx && deckAudioCtx.state === "running"){

        resetDeckChromeLatency(performance.now());

        if(!watch.timerId){

            watch.timerId = setInterval(function(){ tickDeckChromeLatency(performance.now()); },DECK_CHROME_LATENCY_WINDOW_MS);

        }

    }
    else if(watch.timerId){

        clearInterval(watch.timerId);

        watch.timerId = 0;

    }

}

/**
 * 2秒ごとの見回りです(v332)。「数え直してからの平均」を区切りとして控えて、また数え直します。
 *
 * @param {number} nowMs - いまの指の時計(ms)。検証のページから時刻を渡せるように引数にしてあります
 */
function tickDeckChromeLatency(nowMs){

    const watch = deckChromeLatency;

    if(!deckAudioCtx || deckAudioCtx.state !== "running"){ return; }

    const stats = deckAudioCtx.playbackStats;

    if(!stats){ return; }

    const avgMs = stats.averageLatency * 1000;

    /*
    まだ中身が新しくなっていない(数え直した直後は 0)時は、数え直さずに次の見回りを待ちます。
    「!(avgMs > 0)」は、0・マイナス・数でない(NaN)のどれでも true になる書き方です。
    */
    if(!(avgMs > 0)){ return; }

    // おかしな値(上の ⚠️)は控えず、数え直すだけにします
    if(!(avgMs <= DECK_CHROME_LATENCY_MAX_MS)){

        resetDeckChromeLatency(nowMs);

        return;

    }

    /*
    (v333)画面が見えていない間の区切りは控えず、数え直すだけにします(上の【v333 画面が消えている間の区切りは使わない】)。
    visibilityState は "visible"(見えている)か "hidden"(消えている・ほかのアプリの裏)です。
    */
    if(document.visibilityState !== "visible"){

        resetDeckChromeLatency(nowMs);

        return;

    }

    const minMs = stats.minimumLatency * 1000;
    const maxMs = stats.maximumLatency * 1000;

    // (v333)いちばん短い値といちばん長い値が同じ区切りは、固まった数字なので控えません(同じ【v333 …】)
    if(minMs === maxMs){

        resetDeckChromeLatency(nowMs);

        return;

    }

    /*
    (v333)同じ時のスマホの申告(outputLatency。秒)も控えます。Chrome 自身の分 = avgMs − outMs を求めるためです。
    読めない・おかしな値(S26 で 516296ms と出たことがある)の時は null にして、その区切りでは自身の分を求めません。
    */
    const outRawMs = deckAudioCtx.outputLatency * 1000;

    const outMs = (outRawMs > 0 && outRawMs <= DECK_CHROME_LATENCY_MAX_MS) ? outRawMs : null;

    watch.no++;

    watch.last = {
        no: watch.no,
        avgMs: avgMs,
        outMs: outMs,
        minMs: minMs,
        maxMs: maxMs,
        atMs: nowMs,
        spanMs: nowMs - watch.startMs
    };

    watch.recent.push({ avgMs:avgMs, outMs:outMs });

    // 古い区切りを捨てる(shift は配列の先頭 = いちばん古いものを取り出す命令)
    while(watch.recent.length > DECK_CHROME_LATENCY_KEEP){ watch.recent.shift(); }

    resetDeckChromeLatency(nowMs);

    /*
    同期モードで走っている間に、Chrome の遅れが変わっていないかの見張り(js/sync.js の noteSyncChromeLatency)。
    typeof で確かめるのは、js/sync.js を読まない検証ページでも止まらないためです。
    */
    if(typeof noteSyncChromeLatency === "function"){ noteSyncChromeLatency(); }

}

/**
 * Chrome の遅れを数え直し、新しい区切りを始めます(v332)。
 *
 * @param {number} nowMs - いまの指の時計(ms)
 */
function resetDeckChromeLatency(nowMs){

    deckChromeLatency.startMs = nowMs;

    try{

        deckAudioCtx.playbackStats.resetLatency();

    }
    catch(error){
        // 数え直せなくても、控えは続けます(平均が、前に数え直した時からの長い間の値になるだけ)
    }

}

/**
 * いまの Chrome の遅れ(ms の整数)を返します(v332)。まだ控えが無い・読めない端末では null。
 *
 * 直近 DECK_CHROME_LATENCY_KEEP 回の区切りのまん中の値です。控えが3回に満たない時は、いちばん新しい区切りの値です
 * (上の【測り方】)。
 *
 * @return {number|null}
 */
function readDeckChromeLatencyMs(){

    return pickDeckChromeMiddle(deckChromeLatency.recent.map(function(w){ return w.avgMs; }));

}

/**
 * いまの Chrome の遅れを、2つに分けて返します(v333。js/sync.js の getSyncChromeFix と ② の控えが使う)。
 *
 *     avgMs … Chrome の遅れ(readDeckChromeLatencyMs と同じ)
 *     outMs … スマホ(Android)が申告する遅れ(outputLatency)
 *     ownMs … Chrome 自身の分(区切りごとの avgMs − outMs の、まん中の値)
 *
 * どれも ms の整数。outMs・ownMs は、申告が読めた区切りが無ければ null です。
 * 控えがまだ無い・読めない端末では、答えそのものが null です。
 *
 * ⚠️ ownMs は「まん中の avgMs − まん中の outMs」ではなく、区切りごとに引いてからまん中を取ります
 *    (同じ区切りの2つの数字の組で引くため。申告は 216 ⇄ 224 のように 8ms 刻みで揺れる)。
 *
 * @return {{avgMs:number, outMs:number|null, ownMs:number|null}|null}
 */
function readDeckChromeLatencyState(){

    const recent = deckChromeLatency.recent;

    if(recent.length === 0){ return null; }

    // 申告が読めた区切りだけ(filter は条件に合うものだけを残した新しい配列を作る命令)
    const withOut = recent.filter(function(w){ return w.outMs !== null; });

    return {
        avgMs: pickDeckChromeMiddle(recent.map(function(w){ return w.avgMs; })),
        outMs: pickDeckChromeMiddle(withOut.map(function(w){ return w.outMs; })),
        ownMs: pickDeckChromeMiddle(withOut.map(function(w){ return w.avgMs - w.outMs; }))
    };

}

/**
 * 区切りの値の並びから「いまの値」を1つ選びます(v333 で readDeckChromeLatencyMs から切り出した。決め方は v332 と同じ)。
 *
 * DECK_CHROME_LATENCY_KEEP 回そろっていれば、まん中の値。足りない時は、いちばん新しい値(上の【測り方】)。
 *
 * @param  {number[]} values - 古い順の値(ms)
 * @return {number|null} ms の整数。値が1つも無ければ null
 */
function pickDeckChromeMiddle(values){

    if(values.length === 0){ return null; }

    if(values.length < DECK_CHROME_LATENCY_KEEP){ return Math.round(values[values.length - 1]); }

    // 並べ替えた写しのまん中(slice で写してから並べ替える。sort は元の配列を並べ替えてしまうため)
    const sorted = values.slice().sort(function(a,b){ return a - b; });

    return Math.round(sorted[Math.floor(sorted.length / 2)]);

}

/**
 * いちばん新しい区切りの控えを返します(v332。js/debug-log.js の★実測が、区間ごとに集めて書く)。まだ無ければ null。
 *
 * @return {{no:number, avgMs:number, outMs:number|null, minMs:number, maxMs:number, atMs:number, spanMs:number}|null}
 */
function getDeckChromeLatencyLast(){

    return deckChromeLatency.last;

}

/**
 * いまの Chrome の遅れを🐛パネル用の文字にします(v332)。
 *
 *     「503ms(自身 47・申告 456 / 直近 503・503・503)」(v333 から自身・申告を足した)
 *
 * @return {string}
 */
function describeDeckChromeLatency(){

    if(deckChromeLatency.missing){ return "読めない端末"; }

    const state = readDeckChromeLatencyState();

    if(state === null){ return "まだ測れていない"; }

    return state.avgMs + "ms(" +
           (state.ownMs !== null ? "自身 " + state.ownMs + "・申告 " + state.outMs : "申告が読めない") +
           " / 直近 " + deckChromeLatency.recent.map(function(w){ return Math.round(w.avgMs); }).join("・") + ")";

}


// ==========================================================
// 4. 両デッキで共通の設定
// ==========================================================
/**
 * 1枚のデッキを、指定のテンポで鳴るように設定します(v170)。
 *
 * **倍率ではなく「鳴らしたいBPM」を渡す**のがこの関数の要です。
 * 倍率はデッキに載っている曲の元テンポから、ここで計算します。
 * そうしないと、元テンポの違う曲に他の曲の倍率を当ててしまいます
 * (deckTrackIds のコメント参照)。
 *
 * @param  {HTMLAudioElement} deck     - 設定するデッキ
 * @param  {number}           targetBpm - 鳴らしたいテンポ
 * @return {boolean} 設定できたら true(曲が載っていなければ false)
 */
function applyPitchToDeck(deck,targetBpm){

    const track = getDeckTrack(deck);

    // 何も載っていないデッキには、当てるべき速さがありません
    if(!track){ return false; }

    /*
    (v276)拍倍率が入りました:元ピッチ × そのデッキの曲の倍率(js/beat-multiplier.js)。
    ×2 なら「1拍に2歩」なので、曲の拍を2倍に数えてから速さを決めます。
    🕺 の外・設定が OFF の時は倍率 1 で、今までと同じ式です。
    */
    const base = getEffectiveBaseBpm(track) * getDeckBeatMultiplier(deck);

    // 安全装置。0.5〜2.0倍からはみ出さないようにします(pitch.jsと同じ)
    const rate = Math.min(Math.max(targetBpm / base,RATE_MIN),RATE_MAX);

    /*
    preservesPitch は「速度を変えても音の高さは変えない」という指定です。

    ⚠️ v176から、無条件に true にはしません。

    音量0で助走中のデッキだけは false(音程維持を切る)にします。
    聞こえない音のためにWSOLAという計算を回さないためです
    (詳しい理由は、このファイルの deckSilentPreRoll のコメント。v310 で訂正した所も同じ場所)。

    (v310)速さが 1.0倍の近く(±5%)の時も切ります(WSOLA の雑音を避ける)。
    (v311)キーのずれの違和感が大きかったので、PITCH_FREE_RATE_RANGE を 0 に戻し、今は切りません。
    どちらも applyDeckPreservesPitch → decideDeckPreservesPitch の1か所で決めます。

    ここで名簿を見る形にしているのが要です。この関数は走行中に
    テンポを変えるたびに呼ばれるので、**呼ばれるたびに名簿と速さから
    答えを出し直せば、設定が勝手に元へ戻ることがありません。**
    */
    applyDeckPreservesPitch(deck,rate);
    deck.playbackRate = rate;

    return true;

}

/**
 * 2枚のデッキを、同じテンポで鳴るように揃えます(v170)。
 *
 * 繋ぐ時、**2枚は同じテンポで鳴っていなければなりません**。
 * 片方だけ速いと、繋ぎ目でテンポが変わってランナーが転びます。
 *
 *     竹弘:「ランナーが曲と曲の間でノッて走っていたら
 *             曲のテンポが変わり、コケてしまう」
 *
 * ⚠️ 「同じ速さ(倍率)」ではなく「同じテンポ(BPM)」で揃えます。
 *    曲ごとに元のテンポが違うので、同じ倍率では揃いません。
 *
 * @param {number} targetBpm - 2枚とも、このテンポで鳴らします
 */
function applyPitchToBothDecks(targetBpm){

    [deckAudioA,deckAudioB].forEach(function(deck){

        applyPitchToDeck(deck,targetBpm);

    });

}

/**
 * 消音(ミュート)を、2枚のデッキ両方に当てます(v193)。
 *
 * ------------------------------------------------------------
 * 【なぜ「両方」でないといけないのか】
 *
 * 🔈ボタンは今まで `audioPlayer.muted` だけを切り替えていました。
 * `audioPlayer` は「いま鳴っている方」を指す変数なので、
 * **押した瞬間は正しく消えます。**
 *
 * ところが🕺ノリノリRun再生では、曲が繋がるたびにデッキが交代します。
 * 交代した先のデッキは消音されていないので、
 *
 *     消音にする → 曲が繋がる → **次の曲から音が戻ってしまう**
 *
 * という状態でした(v193で気づいた、v167からの穴)。走行中に消音した
 * つもりが、1曲後に急に鳴り出すことになります。
 *
 * 最初から2枚とも消音しておけば、どちらが主役になっても消えたままです。
 * これは bindDeckEvent()(耳を最初から両方に付ける)とまったく同じ考え方で、
 * **交代のたびに付け替えると、付け替え漏れが必ず起きる**ためです。
 *
 * ⚠️ `muted` は audio要素そのものが持つ性質で、曲(src)を差し替えても
 *    そのまま残ります。だから「今 載せておく」必要はありません。
 *
 * @param {boolean} muted - true=消音する / false=消音をやめる
 */
function setBothDecksMuted(muted){

    [deckAudioA,deckAudioB].forEach(function(deck){

        deck.muted = muted;

    });

}

/**
 * 裏のデッキを完全に片付けます。
 *
 * 曲を止める時や、モードを抜ける時に呼びます。片付けを忘れると、
 * 裏で音量0のまま鳴り続け、電池を食い続けることになります。
 */
function clearIdleDeck(){

    const idle = getIdleDeck();

    idle.pause();

    /*
    src を空にする前に removeAttribute で外しています。

    空文字を入れると、ブラウザによっては「そのページ自身」を
    音楽ファイルとして読みに行こうとし、コンソールに読み込み
    エラーが並ぶことがあるためです。
    */
    idle.removeAttribute("src");
    idle.load();

    /*
    使っていた一時URLも返します(v168)。

    src を外しただけでは住所そのものは生きたままで、そのぶんの
    メモリが解放されません。片付けるならここまでやって一組です。
    */
    releaseDeckUrl(idle);

    // どの曲が載っていたかの記録も消します(v170)
    deckTrackIds.delete(idle);

    /*
    「音量0で助走中」の旗も下ろします(v176)。

    片付けたデッキは、次に主役として使われます。旗が立ったままだと
    音程維持が切れた状態(preservesPitch=false)で鳴り始め、**次の曲の
    声が甲高くなったり低くなったりします。** 片付けの時に必ず下ろす
    ことで、どのデッキもいつでも正しい状態で待てるようにします。

    setDeckSilentPreRoll() は名簿と <audio> の両方を戻すので、
    これ1つで元の状態に復帰します。
    */
    setDeckSilentPreRoll(idle,false);

    /*
    音量を1(最大)に戻しておきます。

    繋いでいる最中に音量を0まで下げたデッキが、そのまま次の出番を
    迎えると、**次の曲が無音で始まってしまう**ためです。片付けの
    たびに元に戻しておけば、どのデッキもいつでも使える状態で待てます。

    v174から setDeckVolume() を通します。音量つまみ(GainNode)が
    音量を持つようになったため、<audio>.volume を直に書き換えても
    効かなくなったためです。
    */
    setDeckVolume(idle,1);

}
