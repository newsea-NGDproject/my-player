/*
================================================================
 metronome.js … 拍を刻むメトロノーム(L3)

 🕺ノリノリRun再生の間、曲の拍に合わせて「カチッ」と鳴らします。

 【何のための機能か】

 竹弘の言葉:「接続検証の為に欲しい機能。完成品に残すかは
 使ってみてでいい」。

 曲と曲を「13拍目=0拍目」で繋いだ時、**本当に拍が繋がっているか**
 は耳で聴いても分かりにくいものです。そこで拍を音で刻んでおけば、

     繋ぎ目でカチッがズレなかった → 接続が正しい ✅
     繋ぎ目でカチッがズレた       → どこかが狂っている ❌

 と、一瞬で判定できます。ノリRunの心臓部を確かめる物差しです。

 【⚠️ なぜ🕺ノリノリRun再生でしか鳴らさないのか】

 竹弘の指示(2026-09-05):

     こちらは、曲のつなぎ方と同じようにノリノリRun再生のみの
     機能でお願いします。理由はノリ注入がないメインメニュー再生では
     メトロノームが合うはずがない為。

 メインメニューの曲は、拍の位置(startTS)を測っていません。拍が
 どこにあるか分からない曲で刻んでも、まったく無関係な位置で鳴る
 だけです。**合うはずのないものを鳴らさない**、が正解です。

 【L3という呼び名について】

 移植元の仕様書は、この機能を「L3(レイヤー3)」と呼んでいます。

     L1 デッキA(先行曲)   … 自律して鳴る
     L2 デッキB(後続曲)   … 自律して鳴る
     L3 メトロノーム       … 自律して鳴る(別室の審判)
     L4 司令塔             … 全レイヤーへ予約票を配る

 「別室の審判」という位置づけが要点です。曲がどうなろうと、
 **メトロノームは自分の時計だけを見て正確に刻む。** だから
 曲がズレた時に、それを見つけられます。

 ================================================================
 【このファイルが他のファイルを汚さない作りにした理由】

 再生の開始・停止・曲の切り替えは js/player.js や js/queue.js が
 やっています。ふつうに作るなら、そこに「メトロノームを始めろ」と
 いう呼び出しを足すことになります。

 しかしそれは、**完成して動いている再生処理に手を入れる**という
 ことです(CLAUDE.mdのデグレード防止ルール)。

 そこでこのファイルは、**自分から再生の様子を見に行きます。**

     ・bindDeckEvent("play"/"pause") で、鳴り始め/止まりを知る
     ・見張りの中で isNoriRunMode と currentTrackId を毎回見る

 こうすると player.js も queue.js も norirun.js も1文字も変えずに
 済み、この機能を丸ごと消す時も**このファイルを消すだけ**で戻せます。
 ================================================================
*/


// ==========================================================
// 1. 調整できる数値
// ==========================================================
/*
何秒先まで拍を予約しておくかです。

【なぜ「予約」なのか ―― setInterval で鳴らしてはいけない】

setInterval(「0.35秒ごとに鳴らせ」)という作りにすると、画面の
描き直しや他の処理に押されて、実際には数十ミリ秒ずれて鳴ります。
人間の耳はリズムのズレに敏感なので、これでは審判になりません。

Web Audio には「**この時刻ちょうどに鳴らせ**」と先に予約する仕組み
(start(when))があります。予約した時刻は音を作るハードウェアが
守ってくれるので、JavaScriptが多少もたついてもズレません。

    見張りは 0.5秒ごとに起きる  ← 多少遅れても平気
    その時「2秒先まで」の拍を予約しておく
    → 見張りが1秒遅れても、まだ1秒ぶんの予約が残っている

タップ補正(js/tap.js)のメトロノームも同じ考え方で作ってあります。
*/
const METRONOME_LOOKAHEAD_SEC = 2.0;

// 見張りが起きる間隔(ミリ秒)。上の予約窓より十分に短くします
const METRONOME_TIMER_MS = 500;

/*
ノリノリアシストの音量です(v181で音色ごとに分けました)。

【竹弘の要望(2026-09-05)】

    のり注入に行く際に、曲のボリュームを落としていた。今回の曲に
    合わせてのメトロノームの「ピッ」なんだけど、逆に同じ割合で
    ボリュームをあげて欲しい。

【ノリ注入とノリノリアシストは、音の環境がまるで違う】

    ノリ注入(js/tap.js)  … 曲を 0.5 に**落として**、拍を 0.6 で鳴らす
                            → 曲より拍の方が大きい(1 : 1.2)
    ノリノリアシスト     … 曲は 1.0 のまま(走りながら音楽を楽しむ
                            ためのものなので、落とせない)

つまり同じ「聞こえ方」にするには、**曲を落とせないぶん、拍の方を
上げる**しかありません。竹弘の言うとおりです。

【v180までの実際の音量 ―― 「ピッ」だけ二重に絞られていた】

    カチッ … click.wav(最大)      × 0.6            = 0.6
    ピッ   … 矩形波(最大) × 0.6   × 0.6            = 0.36  ← 二重掛け

「ピッ」は音の高さと長さを js/tap.js から借りていますが、**音量まで
借りたのが誤り**でした。そこへ共通の音量つまみ(0.6)が重ねて掛かり、
ノリ注入時の比率(1.2)の3分の1ほどまで小さくなっていました。

→ **音の「形」(高さ・長さ)は tap.js から借り、「音量」はこちらで
   決める。** 用途が違うのだから、音量まで揃える理由はありません。

【なぜ 1.2 ではなく 1.0 にしたか】

竹弘の言う「同じ割合」を厳密に守るなら、曲が1.0なので拍は1.2です。
しかし音は 1.0 を超えると**波の頭が切り落とされて歪みます**
(クリッピング)。せっかく大きくしても音が汚れては本末転倒なので、
歪まないぎりぎりの 1.0 にしました。

**それでも「ピッ」は今までの約2.8倍**になります。実機で聴いて
まだ足りないようなら、この数字を上げれば済みます(歪みと引き換え)。

⚠️ 音色ごとに分けているのは、click.wav と矩形波では**同じ数字でも
   聞こえる大きさが違う**ためです(矩形波はずっと最大値の近くに
   いるので、同じ数字だと大きく聞こえます)。耳で合わせられるよう、
   最初から別々の数字にしてあります。
*/
const METRONOME_GAIN_CLICK = 1.0;
const METRONOME_GAIN_BEEP  = 1.0;

/*
1回の見張りで予約する拍の数の上限です。

計算がおかしくなった時(元テンポが0など)に、拍を無限に予約し続けて
アプリが固まるのを防ぐ安全装置です。マイピッチ340・予約窓2秒でも
12拍ほどなので、64もあれば普通は絶対に届きません。
*/
const METRONOME_MAX_BEATS_PER_TICK = 64;

/*
「再生位置が飛んだ」と判断する幅(秒)です(v180)。

シークバーで位置をずらした時に、古い拍と新しい拍が重なって鳴るのを
防ぐために使います(詳しくは metronomeLastSongSec のコメント)。

0.5秒にしているのは、**ふつうの誤差では絶対に届かず、意味のある
シークなら必ず超える**ところに線を引くためです。静かに再生している
間の食い違いはふつう数十ミリ秒しかありません。
*/
const METRONOME_SEEK_GAP_SEC = 0.5;

/*
音色の名前です(v178)。

竹弘の要望(2026-09-05):
「音色をマイピッチ設定で使っている音色か、のり注入で使っている
  波形音か選択式にしてもらう事は可能かな」

  "click" … click.wav。初期設定の定規(js/setup.js)で鳴っている音
  "beep"  … 1500Hzの矩形波。ノリ注入(js/tap.js)で鳴っている電子音

⚠️ "beep" の音の作り方(高さ・長さ・音量)は、**js/tap.js の
   TAP_CLICK_* をそのまま借ります。** 自前で同じ数値を書き写すと、
   タップ補正側の音を調整した時に、こちらだけ古い音のまま残って
   「同じ音のはずなのに違う」という食い違いが起きるためです。
*/
const METRONOME_SOUND_CLICK = "click";
const METRONOME_SOUND_BEEP  = "beep";

/*
click.wav の先頭を、何秒ぶん読み飛ばすか(v179)。

【⚠️ 竹弘の実機報告から見つかった、かなり厄介な落とし穴】

    「『カチッ』と『ピッ』の鳴ってるタイミングが合っていない」

原因は**音源ファイルそのもの**でした。click.wav の中身を調べると:

    0〜189ms  … 振幅 168〜440(最大32767に対して1%ちょっと)＝ほぼ無音
    190ms〜   … 振幅 32768(最大)  ← ここでやっと「カチッ」が始まる

つまり **click.wav は先頭に約190ミリ秒の無音を抱えています。**
「この時刻に鳴らせ」と予約すると、再生自体はその時刻に始まるものの、
**耳に届くのは190ms後**になります。マイピッチ170なら1拍が353msなので、
**半拍以上ずれて聞こえていた**わけです。

一方「ピッ」はその場で合成する音なので、立ち上がりは一瞬。予約した
時刻ぴったりに鳴ります。だから2つを聞き比べるとズレていました。

【なぜ190msなのか】
190msまでの微弱な値は録音時のノイズで、耳には聞こえません。
本体が立ち上がるのは193.9ms地点なので、190msから鳴らせば残る無音は
4ms足らず ―― 人間には知覚できない差です。手前から始めることで、
立ち上がりを削ってしまう危険も避けています。

⚠️ **音源ファイルを編集して直す道は選びませんでした。** click.wav は
   初期設定の定規(js/setup.js)でも使っており、ファイルを切り詰めると
   そちらの鳴り方まで変わってしまうためです(完成した機能は触らない)。
   読み飛ばす方式なら、影響はこのファイルの中だけで収まります。

【ついでに分かった大事なこと】
ノリ注入(js/tap.js)のメトロノームは矩形波なので、この190msの遅れは
**一切入っていません**。竹弘が耳で合わせて入れた startTS / endTS は
正しい値です。
*/
const METRONOME_CLICK_OFFSET_SEC = 0.190;


// ==========================================================
// 2. 状態
// ==========================================================

// 竹弘が設定画面で選んだON/OFF。初期値はOFF(ふだん走る時は鳴らさない)
let metronomeEnabled = false;

/*
選んでいる音色(v178)。初期値は click.wav の方です。

マイピッチ設定の定規で聞き慣れている音なので、初めて鳴らした時に
「何の音か分からない」とならないためです。
*/
let metronomeSound = METRONOME_SOUND_CLICK;

/*
最後に拍を予約した時のマイピッチです(v178)。

竹弘の要望「このマイピッチに合わせて鳴るように」を、**走りながら
変えた時にもすぐ効かせる**ために持っています。

【なぜ必要か】
拍は2秒先まで先に予約してあります。走行中にマイピッチを変えても、
予約済みのぶんは**古い歩数のまま鳴り続けます。** 2秒とはいえ、
足を合わせている最中にズレた音が鳴るのは走りを乱します。

→ マイピッチが変わったことに気づいたら、予約を取り消して
   新しい歩数で入れ直します。

⚠️ この形にしたのは、**js/pitch.js に手を入れないため**でもあります
   (向こうから「変わったよ」と教えてもらう作りにすると、完成して
   動いている定規の処理を触ることになります)。
*/
let metronomeLastPitch = null;

/*
click.wav を音として使える形にしたものです。

読み込み(fetch)と変換(decodeAudioData)には少し時間がかかるので、
一度だけ用意して使い回します。鳴らすたびに読み直すと間に合いません。
*/
let metronomeClickBuffer = null;

// 読み込み中に何度も取りに行かないための札
let metronomeLoading = false;

// 音量つまみ。ここを通してから音を出します
let metronomeGainNode = null;

// 見張りの番号(止める時に使います)
let metronomeTimerId = null;

/*
予約済みの音の一覧です。

止める時(OFFにした・曲を変えた)に、**まだ鳴っていない予約を
取り消す**ために持っています。持っていないと、OFFにしたのに
2秒間カチカチ鳴り続けることになります。

⚠️ v180から、音そのものではなく **{ node, atCtxSec } という組**で
   持ちます。「いつ鳴る予定か」を一緒に覚えておくためです。

【なぜ必要になったか ―― 竹弘の実機報告】

    「繋ぎ目で音が変になる時がある」

v179までは、取り消す時に一覧の**全部**を stop() していました。
ところが stop() は「今すぐ止めろ」という命令なので、**ちょうど
鳴っている最中の音まで途中でぶった切ります。**

    ♪♪♪♪|      ← 波形の途中で断ち切られる = 「プツッ」

音の波は途中で切ると、そこに段差ができてノイズになります(v156で
タップ補正のノイズを直した時と同じ理屈)。曲の繋ぎ目はまさに
「取り消しが起きる瞬間」なので、そこで鳴っていた拍が切られて
いました。

→ 予定時刻を覚えておけば、**まだ鳴っていないものだけ**を取り消し、
   鳴っている音は最後まで鳴らしきれます。
*/
let metronomeScheduled = [];

/*
前回の見張りで見た再生位置です(v180)。

**シークバーで再生位置を飛ばしたこと**を見つけるために持っています。

【なぜ必要か ―― 竹弘の実機報告】

    「シークバーで再生位置をずらした時に、新たな拍の鳴り始めと
      古い拍のが2拍くらい被ってなっているような事象が発生する」

拍は2秒先まで予約してあります。シークしても曲もマイピッチも
変わらないため、v179までは**古い位置の予約を取り消す機会が
どこにもありませんでした。**

    前へ飛ばした → 古い予約が残ったまま、新しい拍も鳴る = 二重
    後ろへ飛ばした → 「前回どこまで予約したか」の記録が先に進んだ
                     ままなので、**飛んだ先とは無関係な遠い未来**の
                     拍を予約してしまい、しばらく鳴らなくなる

⚠️ 曲が変わった時と違い、シークは currentTrackId も noriRunMyPitch も
   変えません。**何も変わっていないように見えて、位置だけが飛ぶ**の
   がこの問題の厄介なところでした。
*/
let metronomeLastSongSec = null;
let metronomeLastCtxSec = null;

/*
最後に予約した拍の時刻(AudioContextの時計)です(v192)。

**曲が止まっている間も拍を刻み続ける**ために持っています。

【何のために要るのか ―― 頭出し接続の無音】

🎬 頭出し接続では、先行曲を最後まで鳴らしきってから止め、無音をはさんで
次の曲を頭から鳴らします。その無音の間、**曲の位置は止まったまま**です。

メトロノームはふだん「今の曲の位置」から拍を計算しますが、位置が止まって
いるとその計算が使えません(同じ場所を指し続けるので、拍の間隔が
めちゃくちゃになります)。

→ 無音の間は**曲を見ずに、最後に鳴らした拍から一定の間隔で**刻みます。
   その起点になるのがこの値です。

    竹弘の要望(2026-09-06):
    「曲と曲の間だけ無音となるのは、『ノリノリアシスト』機能を
      OFFにしている時だけ」
*/
let metronomeLastScheduledCtx = null;

/*
無音の間、次に鳴らす拍の時刻(AudioContextの時計)です(v192)。

無音が明けたら null に戻し、また曲の位置から計算する形へ戻ります。
*/
let metronomeFreeRunNextCtx = null;

/*
「どの曲の、何番目の拍まで予約したか」の記録です。

同じ拍を二度予約すると、カチッが二重に鳴って濁ります。前回どこまで
予約したかを覚えておき、その続きから予約します。

trackId も一緒に持つのは、**曲が変わったら拍の数え方が最初から
やり直しになる**ためです(曲ごとに0拍目の位置が違う)。
*/
let metronomeTrackId = null;
let metronomeLastBeatIndex = null;


// ==========================================================
// 3. 音の準備
// ==========================================================
/**
 * click.wav を読み込んで、鳴らせる形に変換します。
 *
 * 初期設定の定規(js/setup.js)で使っているものと同じ音源です。
 * ⚠️ CDNから読まず、リポジトリに同梱したものを使います
 *    (走っている最中=電波の悪い所で使うアプリのため)。
 */
async function loadMetronomeClick(){

    // すでに用意できている / 今まさに読み込み中なら、何もしません
    if(metronomeClickBuffer || metronomeLoading){ return; }

    /*
    音を変換するには AudioContext が要ります。deck.js が作ったものを
    borrow します。

    ⚠️ **自分で新しく作らないこと。** v157で、AudioContextを作っては
       閉じることが「ブッ」というノイズの原因だったと判明しています。
       アプリ全体で1つだけ作り、閉じずに使い回すのが決まりです。
    */
    if(!deckAudioCtx){ return; }

    metronomeLoading = true;

    try{

        const response = await fetch("click.wav");

        const arrayBuffer = await response.arrayBuffer();

        /*
        decodeAudioData は、ファイルの中身(圧縮された数値の並び)を
        「そのまま鳴らせる波形」に開く処理です。開いた状態で持って
        おくことで、鳴らす瞬間に計算が要らなくなります。
        */
        metronomeClickBuffer = await deckAudioCtx.decodeAudioData(arrayBuffer);

        console.log("メトロノームの音を読み込みました");

    }
    catch(error){

        console.error("click.wavの読み込みに失敗 :",error.name,error.message);

    }

    metronomeLoading = false;

}

/**
 * メトロノーム専用の音量つまみを用意します。
 *
 * 曲の音量つまみとは別に持ちます。曲がクロスフェードで小さくなって
 * いる間も、メトロノームは同じ大きさで鳴り続けてほしいためです
 * (審判が曲に合わせて声を小さくしたら審判になりません)。
 */
function ensureMetronomeGain(){

    if(!deckAudioCtx){ return; }

    if(!metronomeGainNode){

        metronomeGainNode = deckAudioCtx.createGain();

        /*
        【v239】つなぎ先は「全体の音量つまみ」です(js/deck.js の getDeckOutput)。
        つまみを下げた時に、曲と一緒にカチッも消えるようにするためです
        (いまの使い道は js/deck.js の 3-4。v241 では同期スタート後の一時停止)。
        (v238まではスピーカー(deckAudioCtx.destination)へ直接つないでいました)
        */
        metronomeGainNode.connect(getDeckOutput());

    }

    /*
    音量は毎回、今の音色に合った値へ揃えます(v181)。

    音色を切り替えた時に音量も変わるので、つまみを作った時に一度
    決めるだけでは足りません。ここで毎回揃えておけば、**どの経路で
    音色が変わっても音量が置き去りにならない**ので確実です
    (拍を鳴らす直前に必ず通る関数なので、置き場所としても適切)。
    */
    metronomeGainNode.gain.value = getMetronomeGain();

}

/**
 * いまの音色に合った音量を返します(v181)。
 *
 * click.wav と矩形波では、同じ数字でも聞こえる大きさが違うため、
 * 音色ごとに別々の値を持っています(理由は定数のコメント)。
 */
function getMetronomeGain(){

    return (metronomeSound === METRONOME_SOUND_BEEP)
        ? METRONOME_GAIN_BEEP
        : METRONOME_GAIN_CLICK;

}


// ==========================================================
// 4. 拍を予約する
// ==========================================================
/**
 * いま鳴らしてよい状態かどうかを返します。
 *
 * ここに条件を1か所へまとめているので、「鳴るはずなのに鳴らない」
 * 時は、この関数だけを見れば理由が分かります。
 */
function canRingMetronome(){

    const reason = findMetronomeBlockReason();

    // 【開発用調査ログ】理由が変わった時だけ知らせます(v218)
    logMetronomeBlockReason(reason);

    return (reason === "");

}

/*
============================================================
【開発用調査ログ】前回出した「鳴らない理由」(v218)

⚠️ **本番リリース前に消すもの**(CLAUDE.mdの削除リストに登録済み)。

canRingMetronome() は**毎秒2回**呼ばれるので、そのたびに
console.log すると🐛パネルが埋まります。**理由が変わった時だけ**
出すために、前回の理由を覚えておきます
(js/queue.js の wrapLoggedFromTrackId と同じ手口)。
============================================================
*/
let metronomeLastBlockReason = "(まだ)";

/** 【開発用調査ログ】理由が変わった時だけ知らせます(v218) */
function logMetronomeBlockReason(reason){

    if(reason === metronomeLastBlockReason){ return; }

    metronomeLastBlockReason = reason;

    console.log(
        "ノリノリアシスト : " + (reason === "" ? "★鳴らせます" : "鳴らせない理由 = " + reason)
    );

}

/**
 * 鳴らせない理由を1つ返します。鳴らせるなら空文字を返します。
 *
 * ⚠️ **v218で canRingMetronome から中身を切り出しました。**
 *    判断の順番も中身も1つも変えていません。変えたのは
 *    「false を返す」だけだったところを「**なぜ**false なのか」も
 *    返すようにした点だけです。
 *
 *    竹弘の実機で「メインメニューから戻っても復帰しない」が出た時、
 *    **鳴らない理由がどこにも出ていなかった**ため、当てずっぽうで
 *    直すしかありませんでした。理由が見えれば1回のテストで分かります
 *    (v200で「ログに何も写っていないこと自体が手がかり」になったのと
 *    同じ考え方)。
 *
 * ⚠️ v232で理由を1つ足しました:「同期スタートの準備中」(🔇 消音中の
 *    すぐ後)。ほかの判断の順番と中身は変えていません。
 */
function findMetronomeBlockReason(){

    // 設定でOFFなら鳴らしません
    if(!metronomeEnabled){ return "設定がOFF"; }

    // 🕺ノリノリRun再生の時だけです(竹弘の指示。冒頭のコメント参照)
    if(!isNoriRunMode){ return "ノリノリRun再生ではない"; }

    // 音を出す回路そのものが無ければ鳴らせません
    if(!deckAudioCtx){ return "音を出す回路がまだ無い"; }

    /*
    🔇 消音中は鳴らしません(v193)。

    竹弘の要望(2026-09-13):
        「スピーカーoffにしたらメトロノームも音量offにして欲しい」

    ⚠️ **アシストは `<audio>` を通っていません。** Web Audioで直接
       音を作っているので、`audioPlayer.muted` の影響を受けません。
       だから、こうして自分で見に行く必要があります。

    ⚠️ 🔈ボタン側(js/upper-area.js)で、**押した時に予約済みの音を
       取り消す**処理も入れてあります。ここの判断は「これから予約する
       音」にしか効かず、すでに2秒先まで入っている予約は止められない
       ためです。片方だけでは「押したのに数回鳴る」状態になります。
    */
    if(audioPlayer.muted){ return "🔇 消音中"; }

    /*
    【v232】みんなで走る同期モードで、曲を先に鳴らしている間は鳴らしません。

    同期スタートでは、開始の6秒前から曲を音量0で先に鳴らし、位置を
    揃えてから音量を上げます(js/sync.js の syncWarmup)。この間に
    アシストが鳴ると、まだ聞こえない曲に合わせて、カチッだけが先に
    鳴り出してしまいます。

    v231までは、この6秒の間は曲を🔇消音にしていたので、すぐ上の
    「🔇 消音中」で止まっていました。ところが竹弘の実機の確認
    (2026-10-12)で、**鳴っている曲の消音を戻すと、曲の位置が約60ms
    先へ跳ぶ**と分かり、v232から消音は使わず音量0だけにしました。
    その代わりに、ここで止めます。

    ⚠️ isSyncWarmingUp() は js/sync.js にあります。sync.js はこのファイル
       より後に読み込まれますが、ここが呼ばれるのは曲が鳴っている時だけで、
       その頃には全部読み終わっているので困りません(読み込んだその場で
       使うと困る。CLAUDE.md の⑩の「読み込み順の罠」)。万一 sync.js が
       読めなかった時のために、typeof で「あるか」を先に確かめます。
    */
    if(typeof isSyncWarmingUp === "function" && isSyncWarmingUp()){ return "同期スタートの準備中"; }

    /*
    「カチッ」の時だけ、音源(click.wav)の読み込み待ちがあります。

    「ピッ」は録音ではなくその場で合成する音なので、読み込みを
    待つ必要がありません(v178)。ここを音色で分けずに書くと、
    click.wav が読めない環境で「ピッ」まで鳴らなくなります。
    */
    if(metronomeSound === METRONOME_SOUND_CLICK && !metronomeClickBuffer){

        return "カチッの音源をまだ読み込めていない";

    }

    /*
    曲が止まっていたら刻む必要がありません。

    ⚠️ ただし**頭出し接続の無音の間は例外**です(v192)。曲は止まって
       いますが、**拍は続いています。** ここで止めてしまうと、竹弘の
       言う「曲と曲の間だけ音がなくなる」状態になり、繋ぎ目がうまく
       いったかを耳で確かめられません。
    */
    if(audioPlayer.paused && !isConnectSilence()){ return "曲が止まっている"; }

    const track = libraryMap[currentTrackId];

    if(!track){ return "鳴っている曲が分からない"; }

    /*
    ノリ注入(タップ補正)がまだの曲では鳴らしません。
    判断は下の hasNoriBeatData() にまとめてあります。
    */
    if(!hasNoriBeatData(track)){ return "🛌 ノリ注入がまだの曲"; }

    // ここまで来たら鳴らせます
    return "";

}

/**
 * その曲に「拍の情報」があるかどうかを返します(v217で切り出し)。
 *
 * startTS(1拍目の位置)と manualBPM(測ったテンポ)が無いと、拍が
 * どこにあるか分かりません。当てずっぽうで鳴らすと、曲と無関係な
 * 位置でカチカチ鳴って**かえって走りを乱します。**
 *
 * 🕺ノリノリRun再生の曲一覧には注入済みしか並びませんが、
 * メインメニューから未注入の曲を持ち込んだ直後だけ、この状態に
 * なりえます(js/connect.js が「繋がない」と判断するのと同じ場面)。
 *
 * ⚠️ **判断を1か所にまとめているのが肝心です。** v217から
 *    js/settings.js も「ノリノリアシストの設定を開けるか」を決めるのに
 *    この関数を使います。同じ条件を2か所に書くと、片方だけ直した時に
 *    **「設定は開けるのに鳴らない」「鳴るのに設定が開けない」**という
 *    食い違いが起きます(getTrackCover を1か所にまとめたのと同じ考え方)。
 *
 * @param  {Object}  track … libraryMap から取り出した1曲分のデータ
 * @return {boolean} 拍の情報があれば true
 */
function hasNoriBeatData(track){

    if(!track){ return false; }

    return !!(track.startTS && track.manualBPM);

}

/**
 * これから先の拍を、まとめて予約します。
 *
 * 見張り(setInterval)から繰り返し呼ばれます。
 */
function scheduleMetronomeBeats(){

    /*
    🕺ノリノリRun再生から出ていたら、見張りごと自分を片付けます。

    メインメニューに戻った後もこの見張りが回り続けるのは無駄です。
    **モードを抜ける処理(js/norirun.js)に手を入れずに済ませる**ため、
    見張り自身が気づいて終わる形にしています。

    次に🕺へ入って曲が鳴れば、bindDeckEvent("play") が
    refreshMetronome() を呼ぶので、また動き出します。
    */
    if(!isNoriRunMode){

        stopMetronomeTimer();

        return;

    }

    if(!canRingMetronome()){

        /*
        鳴らせない状態になったら、予約済みの音も取り消します。

        OFFにした・曲を止めた瞬間に、まだ2秒ぶんの予約が残っている
        ためです。取り消さないと、止めたのにカチカチ鳴り続けます。

        ⚠️ ここでは見張りは止めません。**曲が止まっているだけなら、
           再開した時にすぐ刻み直したい**からです。上のモード判定
           だけが「もう出番が無い」と言える条件です。
        */
        clearScheduledClicks();

        return;

    }

    /*
    ---- 曲が止まっている間(頭出し接続の無音)は、実時間で刻みます ----

    曲の位置が止まっているので、下の「曲の時間軸で求める」計算は使え
    ません(同じ場所を指し続け、拍の間隔が壊れます)。最後に鳴らした拍
    から、マイピッチの間隔でそのまま続けます(v192)。
    */
    if(audioPlayer.paused){

        scheduleMetronomeFreeRun();

        return;

    }

    /*
    無音が明けました。実時間モードを終わりにします(v192)。

    この後の計算は曲の位置から拍を出し直すので、**無音の間に刻んでいた
    拍とつながります**(頭出し接続は、後続曲の0拍目が同じ格子に乗るよう
    無音の長さを決めているためです)。
    */
    metronomeFreeRunNextCtx = null;

    const track = libraryMap[currentTrackId];

    /*
    ---- 拍の位置を、その曲の時間軸で求めます ----

    ⚠️ ここが一番間違えやすい所です。**2つの時間軸があります。**

        曲内秒 … 曲のファイルの中での位置(音楽プレイヤーの表示)
        実秒   … 腕時計で測った時間

    再生速度が1.2倍なら、曲内秒は実秒の1.2倍の速さで進みます。
    拍の位置は「曲の中のどこか」なので曲内秒で求め、鳴らす時刻は
    「腕時計で何秒後か」なので実秒に直す、という往復が要ります。
    */

    /*
    0拍目の位置(曲内秒)。1拍目(startTS)の1拍前です。
    (v277)×½・×¼ の曲は「走る拍1つ前」(曲の拍2つ・4つ前)。js/connect.js の getBeat0AtSec の説明
    */
    const beat0Sec = getBeat0AtSec(track);

    /*
    走る1拍の長さ(曲内秒)。

    ⚠️ (v276)拍倍率が入りました。v275 までは「曲の1拍」(60 ÷ 元ピッチ)でしたが、
       カチッは足を出す拍で鳴らすので「走る1拍」= 60 ÷(元ピッチ × 倍率)にしました
       (js/beat-multiplier.js の getRunnerBeatSongSec)。×2 なら曲の1拍に2回鳴ります。
       0拍目(beat0Sec)から数えるので、曲の拍の上でも必ず鳴ります。倍率 1 なら今までと同じ値。
    ⚠️ (v277)×½ なら曲の2拍に1回、×¼ なら4拍に1回鳴ります。どの拍で鳴るかは0拍目で決まり、
       0拍目を走る拍1つ前にしてあるので、**1拍目(竹弘がノリ注入で決めた拍)と同じ側**で鳴ります
       (作戦会議の資料の6章)。ここで側を選び直す計算はしません(0拍目が決める)。
    */
    const beatDurSongSec = getRunnerBeatSongSec(track);

    // いまのマイピッチで鳴らす時の再生速度(倍率)
    const rate = getTrackRate(track);

    // おかしな値なら、何もしないで戻ります(0で割る事故を防ぎます)
    if(!isFinite(beatDurSongSec) || beatDurSongSec <= 0){ return; }
    if(!isFinite(rate) || rate <= 0){ return; }

    const nowSongSec = audioPlayer.currentTime;
    const nowCtxSec  = deckAudioCtx.currentTime;

    /*
    曲が変わったら、拍の数え直しです。

    曲ごとに0拍目の位置が違うので、前の曲の「何番目まで予約した」は
    そのまま使えません。接続で曲が入れ替わった時もここを通ります。
    */
    if(metronomeTrackId !== currentTrackId){

        metronomeTrackId = currentTrackId;

        /*
        ⚠️ 拍の番号を捨てるだけでなく、**予約済みの音も取り消します**
           (v179。竹弘の要望「曲ごとに、のり注入情報からメトロノームの
           鳴りだしをリセットして欲しい」)。

        【v178に残っていた穴】
        拍は2秒先まで予約してあります。曲が入れ替わった時に取り消さ
        ないと、**前の曲の拍が最大2秒ぶん鳴り続けてから**、新しい曲の
        拍に切り替わります。前後の曲でノリ注入の精度が違うと、
        繋ぎ目でその2つが混ざって聞こえ、「どちらがズレているのか」が
        判別できなくなります。

        取り消せば、接続の瞬間から**新しい曲のノリ注入情報だけ**で
        刻み直します。これで竹弘の狙いどおり、繋ぎ目のズレが
        「後続曲の注入がズレている」という形ではっきり出ます。

        clearScheduledClicks() は metronomeLastBeatIndex も空にするので、
        この下の計算は新しい曲の0拍目から始まります。
        */
        clearScheduledClicks();

    }

    /*
    走りながらマイピッチを変えたら、予約を入れ直します(v178)。

    竹弘の要望「このマイピッチに合わせて鳴るように」。予約済みの
    2秒ぶんは古い歩数のまま鳴るので、そのままでは足を合わせている
    最中にズレた音が鳴ります。

    clearScheduledClicks() は予約を取り消したうえで
    metronomeLastBeatIndex も空にするので、この下の計算が
    **新しいマイピッチで最初から**やり直されます。

    ⚠️ 曲の切り替え判定より後に置くこと。曲が変わった時は
       どのみち数え直しになるので、順番を逆にすると
       「変わっていないのに取り消す」無駄が生じます。
    */
    if(metronomeLastPitch !== null && metronomeLastPitch !== noriRunMyPitch){

        clearScheduledClicks();

    }

    metronomeLastPitch = noriRunMyPitch;

    /*
    再生位置が飛んでいたら、予約を入れ直します(v180)。

    竹弘の実機報告:「シークバーで再生位置をずらした時に、新たな拍の
    鳴り始めと古い拍のが2拍くらい被ってなっている」

    【どうやって見つけるか】
    ふつうに再生されているなら、前回この見張りが起きてからの経過時間
    だけ曲は進んでいるはずです。

        あるべき今の位置 = 前回の位置 + 経過した実時間 × 再生速度

    この予想と実際が大きく食い違っていたら、**誰かが再生位置を
    飛ばした**ということです。

    ⚠️ シークは曲もマイピッチも変えないため、上の2つの判定では
       まったく引っかかりません。**何も変わっていないように見えて、
       位置だけが飛ぶ**のがこの問題の厄介なところでした。

    ⚠️ 0.5秒という幅は「ふつうの誤差では絶対に届かず、意味のある
       シークなら必ず超える」ところに置いています。再生中の誤差は
       ふつう数十ミリ秒で、見張りの間隔(0.5秒)ぶんの進み方も
       計算に入っているので、静かに再生している限り引っかかりません。
    */
    if(metronomeLastSongSec !== null && metronomeLastCtxSec !== null){

        const elapsedSec  = nowCtxSec - metronomeLastCtxSec;
        const expectedSec = metronomeLastSongSec + elapsedSec * rate;

        if(Math.abs(nowSongSec - expectedSec) > METRONOME_SEEK_GAP_SEC){

            console.log("ノリノリアシスト : 再生位置が飛んだので拍を取り直します");

            clearScheduledClicks();

        }

    }

    metronomeLastSongSec = nowSongSec;
    metronomeLastCtxSec  = nowCtxSec;

    /*
    どこまで予約するか(曲内秒)。

    予約窓は「腕時計で2秒先まで」なので、曲内秒に直すには再生速度を
    掛けます(速く鳴らしているほど、2秒で曲は先まで進むため)。
    */
    const untilSongSec = nowSongSec + METRONOME_LOOKAHEAD_SEC * rate;

    /*
    新しい伸び縮みの遅れ(秒)。部品を使っていない時は 0(v311 までと同じ)。
    typeof で確かめるのは、js/stretch.js を読まない検証ページでも止まらないためです。
    */
    const stretchLatencySec = (typeof getDeckStretchLatencySec === "function") ? getDeckStretchLatencySec() : 0;

    /*
    いま耳に届いている曲の位置(曲内秒)(v313)。

    (v312)曲の音は新しい伸び縮みの部品を通るので、0.15秒遅れて耳に届きます。部品の中には
    「曲はもう通り過ぎたけれど、まだ耳に届いていない」0.15秒ぶん(曲内秒では × 再生速度)の音が入っています。
    部品を使っていない時は stretchLatencySec が 0 なので、nowSongSec と同じ値になります(v311 までと同じ)。
    */
    const heardSongSec = nowSongSec - stretchLatencySec * rate;

    /*
    まだ耳に届いていない、最初の拍の番号を求めます。

    Math.ceil は切り上げです。「0拍目から何拍ぶん進めば、耳に届いている位置を
    追い越すか」を切り上げると、次に聞こえる拍の番号になります。

    ⚠️ (v313)v312 は「いまの位置(nowSongSec)より後の拍」から数えていたので、カチッが1つ抜けることがありました
       (竹弘の実機報告 2026-12-06:「シークが次の曲に移った瞬間にメトロノームが、同じ接続曲にも関わらず
       たまに1拍消える」。XPERIA・S20・S26 のどれでも)。
       曲が繋がった瞬間・シークした時・マイピッチを変えた時は、clearScheduledClicks() がまだ鳴っていない
       カチッを取り消します。曲の位置では通り過ぎたが、部品の中にあってまだ耳に届いていない拍
       (0.15秒以内)のカチッも、このとき取り消されます。v312 は数え直しを「いまの位置より後」から
       始めたので、その拍だけ誰も鳴らしませんでした。1拍が 0.46秒(マイピッチ 130)なら、
       およそ3回に1回この0.15秒の窓に当たる =「たまに」。
       耳に届いている位置から数えれば、その拍は「これから鳴らす拍」に入り、取り消された時刻と同じ時刻に
       鳴らし直されます(下の atCtxSec の式で、今より後の時刻になる)。
       すでに鳴り始めているカチッは取り消されずに残っているので、同じ拍をもう一度予約しても
       shouldSkipDoubleHit() が見送ります(2打にはならない)。
    */
    let beatIndex = Math.ceil((heardSongSec - beat0Sec) / beatDurSongSec);

    /*
    前回の続きから予約します。

    これが無いと、見張りが起きるたびに同じ拍をもう一度予約し、
    カチッが重なって濁ります。
    */
    if(metronomeLastBeatIndex !== null && metronomeLastBeatIndex >= beatIndex){

        beatIndex = metronomeLastBeatIndex + 1;

    }

    let count = 0;

    while(count < METRONOME_MAX_BEATS_PER_TICK){

        // この拍は、曲内秒でいうとどこか
        const beatSongSec = beat0Sec + beatIndex * beatDurSongSec;

        // 予約窓の先まで来たら終わりです
        if(beatSongSec > untilSongSec){ break; }

        /*
        曲内秒を、AudioContextの時刻(実秒)に直します。

            今から何秒後か = (拍の位置 − 今の位置) ÷ 再生速度
            鳴らす時刻     = 今の時刻 + 上の秒数 + 新しい伸び縮みの遅れ

        (v312)曲の音は新しい伸び縮みの部品(js/stretch.js)を通るので、0.15秒遅れて耳に届きます。
        カチッは部品を通らない(全体の音量つまみへ直につながる)ので、同じだけ後ろで鳴らします。
        部品を使っていない時は 0(v311 までと同じ式)。
        🎬 の無音の間の刻み(下の scheduleMetronomeFreeRun)は、ここで予約した最後のカチッから
        数えるので、自動で同じだけずれます。
        stretchLatencySec は、上の「耳に届いている位置」と同じ値を使います(v313 でループの外へ出した)。
        */
        const atCtxSec = nowCtxSec + (beatSongSec - nowSongSec) / rate + stretchLatencySec;

        scheduleMetronomeClick(atCtxSec);

        metronomeLastBeatIndex = beatIndex;

        beatIndex++;
        count++;

    }

}

/**
 * 曲が止まっている間、実時間で拍を刻み続けます(v192)。
 *
 * 頭出し接続(🎬)の無音の間だけ通ります。
 *
 * 【ふだんの刻み方と何が違うのか】
 *
 *     ふだん … 曲の位置から「次の拍は曲の何秒目か」を求め、実時刻に直す
 *     ここ   … **最後に鳴らした拍から、マイピッチの間隔で足していくだけ**
 *
 * 曲の位置が止まっている以上、曲を物差しにはできません。かわりに
 * AudioContext の時計だけを頼りに、同じ間隔で刻み続けます。
 *
 * 【無音が明けた後、拍がずれない理由】
 *
 * 頭出し接続は、**後続曲の0拍目が同じ拍の格子に乗るように無音の長さを
 * 決めています**(js/connect.js の startHeadConnect)。だから曲の位置から
 * 計算し直しても、ここで刻んでいた拍と地続きになります。
 */
function scheduleMetronomeFreeRun(){

    const beatSec = getBeatSec();

    if(!isFinite(beatSec) || beatSec <= 0){ return; }

    const nowCtxSec = deckAudioCtx.currentTime;

    /*
    刻み始める起点を決めます。

    通常の刻みで最後に予約した拍の**次**から続けるのが基本です。まだ
    一度も鳴らしていない時(いきなり無音から始まった時)だけ、今から
    1拍後にします。
    */
    if(metronomeFreeRunNextCtx === null){

        const base = (metronomeLastScheduledCtx !== null)
            ? metronomeLastScheduledCtx
            : nowCtxSec;

        metronomeFreeRunNextCtx = base + beatSec;

    }

    /*
    もう過ぎてしまった拍は鳴らせないので、今より後まで進めます。

    見張りが遅れた時や、一時停止をはさんだ時に起こります。何拍か
    まとめて飛ばすことになりますが、**格子の位置(位相)は保たれます**。
    */
    while(metronomeFreeRunNextCtx <= nowCtxSec){

        metronomeFreeRunNextCtx += beatSec;

    }

    const untilCtxSec = nowCtxSec + METRONOME_LOOKAHEAD_SEC;

    let count = 0;

    while(metronomeFreeRunNextCtx < untilCtxSec && count < METRONOME_MAX_BEATS_PER_TICK){

        scheduleMetronomeClick(metronomeFreeRunNextCtx);

        metronomeFreeRunNextCtx += beatSec;

        count++;

    }

}

/**
 * カチッという音を1つ、指定の時刻に予約します。
 *
 * @param {number} atCtxSec - AudioContextの時計で、いつ鳴らすか
 */
function scheduleMetronomeClick(atCtxSec){

    // すでに過ぎた時刻は予約できません
    if(atCtxSec <= deckAudioCtx.currentTime){ return; }

    /*
    「タタン」になる予約は、ここで見送ります(v201)。

    すぐ近く(半拍より近く)にもう音がいる時だけ true が返ります。
    その拍は先客がすでに鳴らしているので、**二度目を鳴らさない**のが
    正しい形です。詳しい理由は shouldSkipDoubleHit() のコメントに。

    ⚠️ 音を作る部品(createMetronomeClick 等)を作る**前**に置いています。
       後ろに置くと、鳴らさない音のために部品を作って捨てることになります。
    */
    if(shouldSkipDoubleHit(atCtxSec)){ return; }

    ensureMetronomeGain();

    if(!metronomeGainNode){ return; }

    /*
    音を鳴らす部品は、**1回鳴らすたびに作り捨て**ます。

    Web Audio の決まりで、一度 start() した音源は二度目が使えません
    (使い捨ての花火のようなものです)。作る負担はごく軽いので、
    これが正しい使い方です。

    音色によって、作る部品の種類が変わります(v178):

        "click" … createBufferSource … 録音された音(click.wav)を鳴らす
        "beep"  … createOscillator   … その場で電子音を合成して鳴らす

    どちらも「予約して鳴らし、鳴り終わったら捨てる」点は同じなので、
    下の後片付けは共通で使えます。
    */
    const source = (metronomeSound === METRONOME_SOUND_BEEP)
        ? createMetronomeBeep(atCtxSec)
        : createMetronomeClick(atCtxSec);

    if(!source){ return; }

    /*
    取り消せるように控えておきます。

    「いつ鳴る予定か(atCtxSec)」を一緒に持つのが要です。取り消す時に
    **もう鳴り始めているかどうか**を見分けられないと、鳴っている音を
    途中で切ってノイズを出してしまいます(v180)。
    */
    const entry = { node: source, atCtxSec: atCtxSec };

    metronomeScheduled.push(entry);

    /*
    最後に予約した拍の時刻を控えます(v192)。

    曲が止まった時(頭出し接続の無音)に、**ここから拍を続ける**ための
    起点になります。詳しくは metronomeLastScheduledCtx のコメント。
    */
    if(metronomeLastScheduledCtx === null || atCtxSec > metronomeLastScheduledCtx){

        metronomeLastScheduledCtx = atCtxSec;

    }

    /*
    鳴り終わったら、控えから自分を外します。

    外さないと、走っている間ずっと一覧が伸び続けます(1時間で
    1万個以上)。鳴り終わった音は取り消す必要がないので、
    その場で片付けます。
    */
    source.onended = function(){

        const index = metronomeScheduled.indexOf(entry);

        if(index >= 0){ metronomeScheduled.splice(index,1); }

    };

}

/**
 * 「カチッ」(click.wav)を1つ予約します。
 *
 * マイピッチ設定の定規(js/setup.js)で鳴っているのと同じ音源です。
 *
 * @param  {number} atCtxSec - いつ鳴らすか
 * @return {AudioNode|null} 予約した音(取り消しに使います)
 */
function createMetronomeClick(atCtxSec){

    // 音源がまだ読めていなければ、この拍は諦めます
    if(!metronomeClickBuffer){ return null; }

    const source = deckAudioCtx.createBufferSource();

    source.buffer = metronomeClickBuffer;

    source.connect(metronomeGainNode);

    /*
    start() の第2引数は「**音源の何秒目から**鳴らすか」です(v179)。

    click.wav は先頭に約190msの無音を抱えているので、そこを読み
    飛ばして「カチッ」の本体から鳴らします。これを入れないと、
    予約した時刻より190ms遅れて聞こえます(詳しくは
    METRONOME_CLICK_OFFSET_SEC のコメント)。

    第1引数が「いつ鳴らすか(壁の時計)」、第2引数が「音源のどこから
    鳴らすか(曲でいう再生位置)」―― **意味の違う2つの時間**を
    並べて渡している点に注意してください。
    */
    source.start(atCtxSec,METRONOME_CLICK_OFFSET_SEC);

    return source;

}

/**
 * 「ピッ」(1500Hzの矩形波)を1つ予約します。
 *
 * ノリ注入(js/tap.js)で鳴っているのと同じ電子音です。竹弘の実機
 * テストで「派手な曲でも埋もれない」と確認済みの音でもあります。
 *
 * ⚠️ 高さ・長さ・音量は js/tap.js の TAP_CLICK_* を借ります
 *    (同じ音であり続けるため。理由は冒頭の定数のコメント参照)。
 *
 * @param  {number} atCtxSec - いつ鳴らすか
 * @return {AudioNode|null} 予約した音(取り消しに使います)
 */
function createMetronomeBeep(atCtxSec){

    /*
    オシレーターは「決まった高さの音を作り続ける発振器」です。
    録音を鳴らすのではなく、その場で波形を合成します。
    矩形波(square)は角のある硬い音で、曲に埋もれにくい音色です。
    */
    const osc = deckAudioCtx.createOscillator();

    osc.type = TAP_CLICK_TYPE;
    osc.frequency.setValueAtTime(TAP_CLICK_HZ,atCtxSec);

    /*
    発振器は放っておくと「ピー」と鳴り続けます。**音量をすとんと
    落として「ピッ」という短い音に切り取る**のがここの役割です。

    exponentialRampToValueAtTime は「その時刻に向けて、なめらかに
    音量を変える」命令です。0にはできない決まりがあるので、
    0.001というほぼ無音の値まで落としています
    (js/tap.js のメトロノームと同じ作り方)。

    ⚠️ この音専用の音量つまみを、鳴らすたびに作っています。
       共通の metronomeGainNode に直接つなぐと、**次の拍の
       「音量を上げる」と、今の拍の「音量を下げる」が同じつまみを
       取り合って**音が途切れたり伸びたりします(v156でタップ補正の
       ノイズを直した時と同じ理屈)。
    */
    const gain = deckAudioCtx.createGain();

    /*
    ⚠️ v181から、ここは **1.0(そのまま)から落とします。**

    v180までは js/tap.js の TAP_CLICK_GAIN(0.6)を使っていましたが、
    この後さらに共通の音量つまみ(0.6)を通るため、**0.36まで二重に
    絞られて**いました(竹弘の「ピッの音を上げてほしい」の原因)。

    音の**形**(高さ・長さ)は tap.js から借りますが、**大きさ**は
    共通の音量つまみ側だけで決めます。絞る場所を1か所にまとめて
    おけば、二度と二重掛けは起きません。
    */
    gain.gain.setValueAtTime(1.0,atCtxSec);
    gain.gain.exponentialRampToValueAtTime(0.001,atCtxSec + TAP_CLICK_SEC);

    osc.connect(gain);
    gain.connect(metronomeGainNode);

    osc.start(atCtxSec);

    /*
    止める時刻も一緒に予約します。

    これが無いと発振器が動き続け、走っている間ずっと数が増えます。
    少し余裕(2倍)を持たせているのは、音量が落ちきる前に切ると
    「プツッ」という切り口の音が出るためです。
    */
    osc.stop(atCtxSec + TAP_CLICK_SEC * 2);

    return osc;

}

/**
 * 「タタン」(2打)になる予約を見送ります(v201)。
 *
 * ------------------------------------------------------------
 * 【原因は実測で確定した(2026-09-20)】
 *
 * 竹弘の報告(2026-09-13):「ノリノリアシストが、たまにタタンと2打鳴る」。
 * v199で実測ログを仕込み、竹弘の実機で3件つかまえました。
 *
 *     間隔 30ms  (1拍 429ms)  接続の直後      先客 : 鳴り始め済み
 *     間隔 96ms  (1拍 429ms)  接続の直後      先客 : 鳴り始め済み
 *     間隔 128ms (1拍 429ms)  ⚠️ 接続ではない  先客 : 鳴り始め済み
 *     間隔 179ms (1拍 462ms)  ⚠️ 接続ではない  先客 : 鳴り始め済み
 *
 * **4件とも「鳴り始め済み」。** 見立てどおりでした。
 *
 * ⚠️ 3件目が大事です。近くに「★接続の瞬間」が無く、`playTrack開始` の
 *    直後でした。つまりタタンは接続だけの問題ではなく、**「拍を取り直す」
 *    場面すべて**(曲を手でタップした時など)で起きます。
 *
 * 【なぜ二度鳴るのか ―― 同じ拍を二度鳴らしている】
 *
 *     曲が繋がる瞬間、先行曲の13拍目と後続曲の0拍目は
 *     **設計上まったく同じ瞬間**です(それが「13=0」接続)。
 *
 *       ① 先行曲の格子で13拍目が鳴り始める                     ♪
 *       ② 再生位置が飛んだので clearScheduledClicks() が走る
 *          → ①はもう鳴り始めているので、鳴らしきらせる(v180)
 *       ③ 後続曲の格子で予約し直す → **0拍目**を予約する
 *       ④ ①と③は同じ拍なのに、数十ms差で二度鳴る               ♪
 *          → 「タタン」
 *
 * ------------------------------------------------------------
 * 【どう直すか ―― 見送っても拍は抜けない】
 *
 * 半拍より近いところに先客がいたら、**これから入れる予約を1つ見送ります。**
 *
 * ⚠️ 竹弘へ:「拍が1つ抜けるのでは?」と心配になるところですが、
 *    **抜けません。** 先客(すでに鳴っている音)が、その拍を担当して
 *    いるからです。見送るのは「二度目」の方だけです。
 *
 *     直す前   ♪♪ … … ♪ … ♪     ← タタン
 *     直した後 ♪  … … ♪ … ♪     ← 先客がその拍を鳴らしている
 *
 * ⚠️⚠️ **境目を「半拍」より狭くしてはいけません。**
 *
 *    半拍より近い音は「別の拍」ではあり得ません(ふつうの拍は1拍ぶん、
 *    マイピッチ170なら353ms離れている)。だから半拍が正しい境目です。
 *
 *    見送ると次の拍まで少し間延びするので、のりは一度「1/3拍まで
 *    狭めようか」と考えました。**それは間違いでした。**
 *    4件目の実測がこうだったためです:
 *
 *        間隔 179ms / 1拍 462ms
 *          半拍  = 231ms → 179ms は内側 ⭕ 見送れる
 *          1/3拍 = 154ms → 179ms は外側 ❌ 取りこぼす
 *
 *    **実測に合わせること。狭めると取りこぼします。**
 *
 * ⚠️ 見送っても、拍の数え方は進みます(呼び出し元の
 *    scheduleMetronomeBeats / scheduleMetronomeFreeRun が、予約できたか
 *    どうかに関わらず次の拍へ進めるため)。**格子はずれません。**
 *
 * ------------------------------------------------------------
 * 【ログ】
 *
 * 見送った時だけ1行出します。ふつうに鳴っている間は何も出ません。
 *
 *     ★ノリノリアシスト 2打を見送りました : 間隔 30ms (1拍 429ms)
 *       / 先客 : 鳴り始め済み
 *
 *     鳴り始め済み … 上の①〜④どおり(想定内。これが出れば直っている証拠)
 *     予約中       … ⚠️ 別の原因(同じ拍を二重に予約している)。
 *                    この文字が出たら、のりに知らせてください
 *
 * ⚠️ 竹弘の実機で「タタン」が再発しないと確認できたら、この関数と
 *    scheduleMetronomeClick() の中の呼び出し1行を削除してよい
 *    (CLAUDE.md の「本番リリース前に削除するもの」に登録済み)。
 *    ただし**接続はノリRunの心臓部**なので、接続ログと同じく
 *    しばらく残して実走で見張るのが安全です。
 *
 * @param  {number}  atCtxSec - これから予約する音の時刻(AudioContextの時計)
 * @return {boolean} true なら見送る(予約しない)
 */
function shouldSkipDoubleHit(atCtxSec){

    // 1拍の長さ(実秒)。js/connect.js の getBeatSec() を借ります
    const beatSec = getBeatSec();

    // 1拍の長さが分からない時は、判断できないので見送りません
    if(!isFinite(beatSec) || beatSec <= 0){ return false; }

    const now = deckAudioCtx.currentTime;

    /*
    半拍より近い「先客」を1つ探します。

    find は「条件に合った最初の1つを返す」命令です(見つからなければ
    undefined)。forEach と違って**見つかった時点で探すのをやめる**ので、
    1秒に何度も通るこの場所に向いています。
    */
    const neighbor = metronomeScheduled.find(function(entry){

        // Math.abs は「差の大きさ」だけを取り出す命令(前後どちらでも正の数になる)
        return Math.abs(atCtxSec - entry.atCtxSec) < beatSec / 2;

    });

    // 先客がいなければ、ふつうの拍なのでそのまま予約します
    if(!neighbor){ return false; }

    const gapSec = Math.abs(atCtxSec - neighbor.atCtxSec);

    const state = (neighbor.atCtxSec <= now) ? "鳴り始め済み" : "予約中";

    console.log(
        "★ノリノリアシスト 2打を見送りました : 間隔 " + Math.round(gapSec * 1000) + "ms" +
        " (1拍 " + Math.round(beatSec * 1000) + "ms)" +
        " / 先客 : " + state
    );

    return true;

}

/**
 * まだ鳴っていない予約を、すべて取り消します。
 */
function clearScheduledClicks(){

    const now = deckAudioCtx ? deckAudioCtx.currentTime : 0;

    /*
    ⚠️ **まだ鳴り始めていない予約だけ**を取り消します(v180)。

    stop() は「今すぐ止めろ」という命令なので、鳴っている最中の音に
    使うと**波形を途中でぶった切って「プツッ」というノイズ**を出します
    (竹弘の実機報告「繋ぎ目で音が変になる時がある」の原因)。

    予定時刻がまだ先のものは、まだ音が出ていないので安全に取り消せます。
    すでに鳴り始めているものは触らず、**最後まで鳴らしきらせます。**
    カチッもピッも0.05〜0.3秒の短い音なので、放っておいてもすぐ
    終わり、次の拍と混ざる心配はありません。

    filter は「条件に合うものだけを残した新しい一覧を作る」書き方です。
    ここでは「取り消さなかったもの(＝まだ鳴っている音)」だけを残します。
    */
    metronomeScheduled = metronomeScheduled.filter(function(entry){

        // まだ鳴っていない → 取り消して、一覧からも外す
        if(entry.atCtxSec > now){

            /*
            try で囲むのは、ちょうど鳴り終わった直後の音に stop() を
            呼ぶとエラーになることがあるためです。止めたいだけなので、
            エラーは黙って捨てて構いません。
            */
            try{ entry.node.stop(); }
            catch(error){ /* もう終わっていた音。何もしません */ }

            return false;

        }

        // 鳴っている最中 → そのまま鳴らしきる(一覧に残す)
        return true;

    });

    // 次に鳴らす時は、拍を数え直します
    metronomeLastBeatIndex = null;

    /*
    実時間モードの状態も忘れます(v192)。

    ここへ来たということは「予約をやり直す」場面なので、無音の間の
    刻みも引き継ぎません。次に必要になった時、その時点の
    metronomeLastScheduledCtx から組み直します。
    */
    metronomeFreeRunNextCtx = null;

}


// ==========================================================
// 5. 見張りの開始と停止
// ==========================================================
/**
 * 拍の予約を続ける見張りを始めます。
 */
function startMetronomeTimer(){

    if(metronomeTimerId !== null){ return; }

    // 待たずに1回目を予約します(0.5秒待つと最初の拍を逃すため)
    scheduleMetronomeBeats();

    metronomeTimerId = setInterval(scheduleMetronomeBeats,METRONOME_TIMER_MS);

}

/**
 * 見張りを止めて、予約も取り消します。
 */
function stopMetronomeTimer(){

    if(metronomeTimerId !== null){

        clearInterval(metronomeTimerId);

        metronomeTimerId = null;

    }

    clearScheduledClicks();

}

/**
 * いまの状況に合わせて、見張りを動かすか止めるかを決めます。
 *
 * 設定を変えた時・再生が始まった時・止まった時に呼びます。
 */
function refreshMetronome(){

    /*
    ⚠️ ここでは metronomeEnabled と isNoriRunMode だけを見ます。

    「曲が鳴っているか」まで見て止めてしまうと、曲の切り替わりの
    一瞬(前の曲が止まって次が始まるまで)に見張りが落ちます。
    細かい可否の判断は canRingMetronome() が毎回やるので、ここでは
    大きく構えておく方が安定します。
    */
    const shouldRun = (metronomeEnabled && isNoriRunMode);

    /*
    【開発用調査ログ】見張りを動かすか止めるかを知らせます(v218)。

    ⚠️ **本番リリース前に消すもの**(CLAUDE.mdの削除リストに登録済み)。

    ここが呼ばれること自体が少ない(設定変更・再生開始・モード復帰の
    時だけ)ので、毎回出しても🐛パネルは埋まりません。
    「復帰したのに鳴らない」時に、**見張りは動いたのか / そもそも
    呼ばれていないのか**を切り分けるための1行です。
    */
    console.log(
        "ノリノリアシスト : 見張りを" + (shouldRun ? "動かします" : "止めます")
        + "(設定=" + (metronomeEnabled ? "ON" : "OFF")
        + " / ノリノリRun=" + (isNoriRunMode ? "はい" : "いいえ")
        + " / いま動作中=" + (metronomeTimerId !== null ? "はい" : "いいえ") + ")"
    );

    if(shouldRun){

        // 音がまだ無ければ、ここで用意を始めます
        loadMetronomeClick();

        startMetronomeTimer();

    }
    else{

        stopMetronomeTimer();

    }

}


// ==========================================================
// 6. 設定の切り替えと保存
// ==========================================================
/**
 * メトロノームのON/OFFを切り替えて、保存します。
 *
 * 設定画面(js/settings.js)のボタンから呼ばれます。
 *
 * @param {boolean} on - true=鳴らす / false=鳴らさない
 */
async function setMetronomeEnabled(on){

    metronomeEnabled = (on === true);

    console.log("メトロノーム :",metronomeEnabled ? "ON" : "OFF");

    /*
    設定を切り替えた瞬間に効かせます。

    ONにしたら即座に刻み始め、OFFにしたら予約ごと取り消します
    (走りながら切り替えた時、次の曲まで変わらないのでは困るため)。
    */
    refreshMetronome();

    try{

        // settings ストアはキーを自分で指定する形です(繋ぎ方の保存と同じ)
        await idbPut(STORE_SETTINGS,metronomeEnabled,"metronome_enabled");

    }
    catch(error){

        console.error("メトロノーム設定の保存に失敗 :",error.name,error.message);

    }

}

/**
 * 音色を切り替えて、保存します(v178)。
 *
 * 設定画面(js/settings.js)のボタンから呼ばれます。
 *
 * @param {string} sound - METRONOME_SOUND_CLICK / METRONOME_SOUND_BEEP
 */
async function setMetronomeSound(sound){

    /*
    知らない値が来たら、安全な方(カチッ)に倒します。

    保存してある値が将来の版と食い違った時に、音が出なくなるのを
    防ぐための関門です(繋ぎ方の設定と同じ守り方)。
    */
    if(sound !== METRONOME_SOUND_CLICK && sound !== METRONOME_SOUND_BEEP){

        sound = METRONOME_SOUND_CLICK;

    }

    metronomeSound = sound;

    console.log("ノリノリアシストの音色 :",metronomeSound);

    /*
    予約済みの拍を取り消します。

    2秒先まで予約してあるので、取り消さないと**切り替えた後も
    2秒間は前の音色で鳴り続けます。** 竹弘が聞き比べる時に、
    押した音色がすぐ鳴らないと比べようがありません。
    */
    clearScheduledClicks();

    // カチッに切り替えたなら、音源が要ります(まだ無ければここで読みます)
    if(metronomeSound === METRONOME_SOUND_CLICK){

        loadMetronomeClick();

    }

    try{

        await idbPut(STORE_SETTINGS,metronomeSound,"metronome_sound");

    }
    catch(error){

        console.error("音色の保存に失敗 :",error.name,error.message);

    }

}

/**
 * 保存してあるON/OFFと音色を読み込みます。
 *
 * js/main.js の起動処理から呼ばれます。
 */
async function loadMetronomeSetting(){

    try{

        const savedSound = await idbGet(STORE_SETTINGS,"metronome_sound");

        // 今のコードが知っている音色の時だけ受け入れます
        if(savedSound === METRONOME_SOUND_CLICK || savedSound === METRONOME_SOUND_BEEP){

            metronomeSound = savedSound;

        }

    }
    catch(error){

        console.error("音色の読み込みに失敗 :",error.name,error.message);

    }

    try{

        const saved = await idbGet(STORE_SETTINGS,"metronome_enabled");

        /*
        true/false が入っている時だけ受け入れます。

        まだ一度も設定していない時は undefined が返るので、その時は
        初期値(OFF)のままにします。ふだん走る時に、いきなり
        カチカチ鳴り出さないようにするためです。
        */
        if(saved === true || saved === false){

            metronomeEnabled = saved;

        }

    }
    catch(error){

        console.error("メトロノーム設定の読み込みに失敗 :",error.name,error.message);

    }

}


// ==========================================================
// 7. 再生の様子を見張る
// ==========================================================
/*
⚠️ bindDeckEvent(js/deck.js)を通します。

デッキは2枚あり、繋いでいる最中は2曲が同時に鳴っています。
bindDeckEvent は「いま主役のデッキからの知らせ」だけを通すので、
裏で鳴っている曲の pause に反応してメトロノームが止まる、といった
事故を防げます。

【なぜ play/pause なのか】
曲が鳴り始めた時・止まった時が、メトロノームを動かす/止める
きっかけそのものだからです。曲の切り替えや接続は、見張りの中で
currentTrackId を毎回見ているので、ここで知る必要はありません。
*/
bindDeckEvent("play",function(){

    refreshMetronome();

});

/*
======================================================================
 🕺ノリノリRun再生に「戻ってきた」時に復帰する(v217)
======================================================================

【何が起きていたか(竹弘の要望)】

    「ノリノリアシスト設定の復帰 … メインメニューから戻ったら
      復帰させる」

v216までは、こうなっていました。

    ① 🕺でアシストが鳴っている
    ② メインメニューへ戻る
       → 見張りが自分で気づいて止まる(scheduleMetronomeBeats の冒頭)
    ③ 🕺へ戻る
       → **曲は鳴り続けているので play が起きない**
       → **アシストが戻ってこない**
    ④ 次の曲に変わって、ようやく復帰

復帰のきっかけが `play` しか無かったのが原因です。モードを切り替えても
音は途切れない作りなので、**戻ってきたこと自体に気づく相手がいません**
でした。

【なぜモード側(js/norirun.js)に1行足さないのか】

このファイルの約束は「**消す時はこのファイルを消すだけで戻せる**」
です(冒頭の解説)。norirun.js に呼び出しを書くと、アシストをやめる時に
あちらも直す必要が出てきます。だから**こちらから様子を見に行きます**
(bindDeckEvent で再生を見に行っているのと同じ考え方)。

【どうやって気づくか】

🕺モードは `#app` に `norirun-mode` というクラスが付く/外れるだけで
表されます(js/norirun.js)。MutationObserver は「その要素に変化が
あったら教えて」とブラウザに頼む仕組みで、**class が書き換わった
瞬間**に呼んでもらえます。0.5秒ごとに見に行くような無駄がありません。

⚠️ **「付いた瞬間」だけを拾います。** class は検索モードの出入りでも
   書き換わるので、毎回 refreshMetronome を呼ぶと無駄が出ます。
   前回の状態を覚えておいて、**OFF→ON に変わった時だけ**動きます。

⚠️ **未注入曲(🛌)の時は、これでも鳴りません。** それで正しい動きです
   (竹弘の指定:「今鳴っているのが未注入曲なら、次のノリ注入曲から
   復帰」)。見張りは動き出しますが、canRingMetronome() が
   startTS / manualBPM の無い曲を弾くので音は出ず、**次に注入済みの
   曲が鳴り始めた時に自然と鳴り出します。**
*/
/*
⚠️⚠️ **js/norirun.js の noriRunAppEl は使えません。**

   c014.html の読み込み順は metronome.js(6738行目) → norirun.js
   (6744行目)です。あちらの `const noriRunAppEl` は**この時点では
   まだ生まれていない**ので、ここで名前を書くと**読み込んだ瞬間に
   エラーになり、ノリノリアシストが丸ごと動かなくなります。**

   ⚠️ 中で使うだけ(関数の中から読む)なら順番は関係ありません。
      曲が鳴る頃には全部のファイルが読み終わっているためです。
      **危ないのは、こういう「読み込んだその場で使う」場合だけ**です。

   だから同じ要素を自分で取り直します。#app は <script> より前に
   書かれているので、必ず見つかります。
*/
const metronomeAppEl = document.getElementById("app");

if(metronomeAppEl){

    // 前回見た時、🕺モードだったか
    let metronomeWasNoriRun = metronomeAppEl.classList.contains("norirun-mode");

    const metronomeModeObserver = new MutationObserver(function(){

        const nowNoriRun = metronomeAppEl.classList.contains("norirun-mode");

        // 変わっていなければ何もしません
        if(nowNoriRun === metronomeWasNoriRun){ return; }

        metronomeWasNoriRun = nowNoriRun;

        if(!nowNoriRun){ return; }

        /*
        🕺へ入った(戻ってきた)ところです。

        ⚠️ isNoriRunMode(js/norirun.js の変数)は、クラスを付ける前に
           true になっています。順番が入れ替わっても困らないよう、
           refreshMetronome() は変数の方を見て判断します。
        */
        console.log("ノリノリアシスト : ノリノリRunに戻ったので復帰します");

        refreshMetronome();

    });

    /*
    attributes:true で「属性が変わったら」、attributeFilter で
    「その中でも class だけ」を見張ります。中身(子要素)の変化は
    見ないので、曲一覧を作り直しても呼ばれません。
    */
    metronomeModeObserver.observe(metronomeAppEl,{
        attributes: true,
        attributeFilter: ["class"]
    });

}

bindDeckEvent("pause",function(){

    /*
    ⚠️ 頭出し接続の無音では、何もしません(v192)。

    曲は止まりますが**拍は続いています。** ここで予約を取り消すと、
    竹弘の言う「曲と曲の間だけ音がなくなる」状態に戻ってしまいます。
    */
    if(isConnectSilence()){ return; }

    /*
    ⚠️ 見張りは止めず、予約だけ取り消します。

    一時停止から再開した時に、また play が来るので見張りは
    生き続けていて構いません。ただし予約済みのカチッは、止めた後も
    2秒ぶん鳴ってしまうので、ここで取り消します。
    */
    clearScheduledClicks();

    /*
    位置の記録も忘れます(v180)。

    止まっている間、曲は進みませんが**壁の時計は進みます。** 記録を
    残したまま再開すると、その差を「再生位置が飛んだ」と読み違えて
    しまいます。空にしておけば、再開した時に新しく測り直します。
    */
    metronomeLastSongSec = null;
    metronomeLastCtxSec  = null;

});

/*
🕺ノリノリRun再生から出た時は、見張り自身が自分を片付けます
(scheduleMetronomeBeats の中を参照)。

【なぜ「常に動く見張り」を置かなかったか】

モードの切り替えは js/norirun.js がやっていますが、**あちらには
1文字も手を入れない**方針です(冒頭のコメント参照)。そこで最初は
「5秒ごとにモードを確認するタイマー」を別に置こうとしました。

しかしそれでは、**メトロノームを使っていない人の端末でも、
アプリが開いている間ずっとタイマーが回り続けます。** v176で
「聞こえない音のためにCPUを使うのをやめる」という掃除をした
ばかりなのに、その裏で新しい常時処理を増やしては本末転倒です。

→ すでに動いている見張りの中で確かめれば、追加のタイマーは
   要りません。**必要な時にだけ動くものが、いちばん軽い。**
*/
