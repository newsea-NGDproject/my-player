/*
================================================================
 sync.js … みんなで走る同期モード(追加1。v221で新設)

----------------------------------------------------------------------

【何をする機能か】

 一緒に走る人と**同じマイピッチ**を設定し、**曲のスタート時刻を
 決めて**同時に再生します。お互い好きな曲を聴きながら、一緒に
 同じノリで走れます。

     条件 … ノリ注入済みの曲 / 🕺ノリノリRun再生モード
     色   … 暁色(ノリノリRunの機能なので)

 竹弘が最優先と決めた機能です(2026-09-21):

     「ノリRunでしかできない機能なので、モチベーションと
       アプリの存在意義につながる為」

 📘 **仕様の全文は CLAUDE.md の「追加1」の中の「✅✅ 2026-09-22
    竹弘と詰めた仕様」が正**です。ここには作りの要点だけ書きます。

 経緯 → devlog/同期モード.md(段②〜段④・実機テスト。v319・v320 の ② の答えを選ぶ範囲も)。しくみの図解は docs/sync-mode.html

----------------------------------------------------------------------

【流れ(順を追って1つずつ表示する)】

     ① みんなで走るピッチ … 定規で決める。「決定」で灰色にロック
     ② Bluetooth遅延     … ピッに合わせて12回タップして測る
     ③ みんなの拍を合わせる … みんなで同じ音を聴いて12回タップ(v225)
                            (v227までの名前は「みんなの時計を合わせる」)
     ④ 曲開始時刻ボタン   … 10〜20秒後の時刻(10秒刻み)を1つ出す
                            (v225までは4つ。v226で1つに)
     ⑤ 薄暗いロック画面   … 音量ボタン以外の操作を止める

 1機能ずつ実機で確かめる決まりに合わせて、4段に分けて作ります。

     段①(v221) … 画面の開け閉め・入った時の一時停止・①ピッチ
     段②(v222) … ②Bluetooth遅延の測定と保存
          (v223) … ターンテーブルの作り込み(モニタ・「く」の字アーム・
                    ノブ・フェーダー・サンプラー・暁色の仲間の色)と、
                    前回と大きく違う時の一言
     段③(v224) … 時刻ボタンと、その時刻に拍を揃えたスタート
     段⑤(v225) … ③みんなの時計を合わせる「音合わせ」
                    ⚠️ スマホの時計は信用できないと実機で判明したため、
                       時計を使う設計をやめた(下の「なぜ2台が揃うのか」)
          (v226) … 2台での試験をしやすくするブラッシュアップ
                    ・叩いて数えるのはプラッター(丸い盤)の上だけ
                      (台のほかの所ではスクロールできる)
                    ・③のリードランナーの音は「決定」まで鳴らし続ける
                    ・③の音を「ピッ」から「カチッ」に(外の騒音に負けない)
                    ・③の役割ボタンと「決定」の後に、確認のポップ
                    ・④の時刻ボタンを4つから1つに
          (v227) … ④の時計を「みんなの時計」にしようとした → 失敗
          (v228) … 「みんなの拍を合わせる」に作り直し
                    ・③の名前を「みんなの拍を合わせる」に
                    ・④の時計は「このスマホの時計」と正直に出す
                    ・④に「みんなの拍ランプ」(毎拍、強弱なし)
                    ・リードだけに「🔊 もう一度カチッを鳴らす」
                    ・開き直した時は①②を決めたまま開く
                    (下の【v227の失敗と、v228の考え方】)
          (v229) … 拍合わせ画面と、②の穴
                    ・④の小さなランプを「👀 みんなの拍を見比べる」画面に
                      (画面の縁が太く光る・DJ風モニタ・早める/遅らせるパッド)
                    ・②③で12回に届かず止まった時に、黙って前の値に戻らない
                    ・②③で盤の外を叩いたら一言出す
                    (下の【v229 拍合わせ画面】)
          (v230) … 先に鳴らす間に「鳴り出しの遅れ」を打ち消す
                    (追いかけ補正 / 試し頭出し。syncWarmup の【2つのやり方】)
          (v232) … 音の出口を休ませない・先に鳴らす間は消音を使わない
                    (下の【v232 音の出口と消音】)
          (v233) … スタートの1拍目からノリノリアシストのカチッを鳴らす
                    (下の【v233 1拍目のカチッ】)
          (v235) … カウントダウンをやめた時は、曲を止めていた位置へ戻す ← いまここ
                    (下の【v235 やめた時の曲の位置】)
     段④        … 薄暗いロック画面・走行タイマー・イヤホン操作・時刻からの再開

----------------------------------------------------------------------

【なぜ2台がズレずに揃うのか】

 同じマイピッチなら、2台の歩調は永久に同じ速さです。揃える必要が
 あるのは「どの瞬間を拍にするか」だけです。

 ⚠️⚠️ **v224まではそれを「スマホの時計」で決めていましたが、実機で
    破綻しました。** 竹弘の再測定(2026-09-23)で、2台の時計が44ms
    ずれていたためです(1拍の1/8)。スマホの時計は電波の状況で勝手に
    合わせ直されるので、**測った時刻の値でしかありません。**

 → v225から、**みんなで同じ音を聴いて各自が叩いた結果**を基準にします
   (③ 音合わせ。竹弘の案)。

     拍の格子 = みんなの基準 + 1拍の長さ × n
     送り出す時刻 = 拍の格子 − 自分の遅延(②で測った値)

 この形にすると、次のものが**まとめて打ち消されます。**

   ・2台の時計のズレ … 基準が各自の時計で記録されるので消える
   ・画面が指を感じる遅れ … ②と③の両方に同じだけ入るので消える
   ・Bluetoothの遅れ … 各スマホが自分の遅れぶん早く出すので消える
                        (遠い人ほど早く家を出る ―― 竹弘と合意した考え方)
   ・残るのは「その人の早めに踏む癖」だけ(人による差 10〜30ms)

----------------------------------------------------------------------

【v227の失敗と、v228の考え方】

 ---- 合わせられるのは「拍」。「時刻」は合わせられない ----

 手拍子にたとえると分かりやすいです。

     先生(リードランナー)が「パン、パン、パン」と同じ間隔で手を叩く。
     みんなはそれを聞いて、すぐに同じリズムで足踏みできる。 ← 拍合わせ
     でも手拍子はどれも同じ音なので、「今のが何回目のパンか」は
     分からない。腕時計が2秒ずれていたら、「12時ちょうどのパン」も
     2秒ずれる。                                         ← 時刻は無理

 ③の音合わせで全員が共有できるのは**拍(いつ足を踏むか)だけ**です。
 「今が何時何分何秒か」は、各スマホの時計(スマホが自分で「日付と時刻を
 自動設定」で合わせたもの。ノリRunはネットから時刻を取っていません)に
 頼るしかなく、その時計は**スマホごとに数秒ずれることがあります。**

 ---- v227 でやろうとしたこと(失敗) ----

 v227 は、④の時計を「みんなの時計」(リードランナーの時計)にしようと
 しました。リードのカチッを、リードの時計の目盛りに乗せて鳴らし、
 ほかの人は自分の時計を「端数だけ」直す作りです。**スマホの時計どうしの
 ずれが0.4秒以内**なら、これで全員が同じ時刻を出せます。

 ところが竹弘の実機(2026-10-04)では、表示が約2秒ずれました。time.is で
 測ると XPERIA が1.8秒遅れ、GALAXY がぴったり。9/23 には同じ XPERIA が
 0.147秒だったので、**スマホの時計は日によってここまで変わります。**
 端数だけ直す作りでは、この2秒は直せません。しかもアプリには、相手の
 時計がずれていることを知る方法がありません。

 竹弘の判断(2026-10-04):

     「『みんなの時計』と言うのはちょっと違う気がして、『みんなの拍を
       合わせる』というのが適切。本題である拍を合わせる事が重要なので、
       ランプで拍を確認できるようにして、それがリードランナーと合って
       いるかを確認してもらうのが重要」

 ---- v228 の形 ----

     ・③は「みんなの拍を合わせる」
     ・④の時計は「このスマホの時計」と正直に出す(数秒ずれることがある、
       と添える)。時刻ボタンも、このスマホの時計で動く(v226と同じ)
       → 時計が2秒ずれていれば、曲の始まりも約2秒ずれる。**拍は揃う**
     ・④に「みんなの拍ランプ」。③で合わせた拍ごとに、**同じ強さで**光る
       (強弱は付けない。竹弘の判断「拍は合っているのに強弱が合わないと、
       強弱も合わせないとと不安になる。右足・左足と同じで重要でない」)
     ・ランプがリードと合わない人は、③の「合わせ直す」で叩き直す。
       リードは「🔊 もう一度カチッを鳴らす」で音を出す
       (⚠️ カチッは**最初と同じリズムの位置**で鳴らす。startSyncLeadClicks)

 📘 QRコードとカメラで時計を配る案は、カメラの遅れ(0.05〜0.15秒・
    機種や明るさで違う)が消せず精度が落ちるので採らなかった
    (竹弘と合意、2026-10-04)。叩く方式には「②と③を同じ人が同じ癖で
    叩くので、早めに叩く癖が打ち消し合う」という長所もあります。

----------------------------------------------------------------------

【v229 拍合わせ画面】

 竹弘の要望(2026-10-04):

     「拍のランプが小さくてわかりにくいので、一時的に画面遷移しても
       構わないので、スマホ画面の縁を少し太めのラインで光らせる。
       みんなでスマホを並べて、拍が合ってるかを確認する。
       タップ補正と同じように微調整画面を用意して、遅延補正のボタンを
       押し、スマホ同士の拍を完全に合わせる」
     「デザインは、DJ風の大きいモニタとパッドボタンのみのテーブル」

 → ④の「👀 みんなの拍を見比べる」で、全画面の拍合わせ画面を開きます。

     画面の縁   … 聴き合わせた音の間隔(③と同じ。140なら0.86秒)ごとに光る
                  (毎拍だと速すぎて、何台も同時に見比べられないため)
     モニタ     … 拍の印が中央の線へ流れてくる(DJソフトの波形の見せ方)。
                  線に重なった瞬間に縁が光る。③の位置は薄い印で残す
     メーター   … ③で叩いた位置から、どれだけ早めた/遅らせたか
     パッド     … ◀ 早める 50 / 10 、遅らせる 10 / 50 ▶(合わせる人だけ)
                  「③の位置に戻す」で0に戻る

 ⚠️ 正直な限界が2つあります(竹弘に説明済み)。
    ・スマホは相手の拍を知らないので、「リードとの差」は表示できません。
      見比べるのは人の目です。モニタが示すのは「自分がどれだけ動かしたか」
    ・画面が光るまでの遅れはスマホごとに数十ms違うので、目で合わせられる
      精度は ±20〜30ms くらい。叩き損ね(150〜200msずれる)を直すには十分

 ⚠️⚠️ **縁が光るのは「③で叩いた瞬間」なので、その人の叩き癖が出ます。**
    曲の拍は「②の遅延」と「③の基準」の両方に同じ叩き癖が入って打ち消し
    合うので、**光が10〜30msずれていても、耳に届く曲の拍は揃っています。**
    その小さなずれまで目で直すと、かえって曲がずれます(2台の模擬テストで
    確かめた:叩き損ねを目で直すと、曲の差は2人の叩き癖の差30msぶん残る)。
    → 画面には「ほんの少しのずれは普通。はっきりずれている時だけ直す」と
      出しています。目で直すのは叩き損ね(大きなずれ)のためのものです。

 ⚠️ 早める/遅らせるは、基準(syncAnchorPerfMs)そのものを動かします。
    曲の送り出しもこの基準から決まるので、目で揃えた拍がそのまま
    曲の拍になります。③で叩いた元の位置は syncAnchorTapPerfMs に残します。

 ⚠️ リードランナーのスマホにはパッドを出しません(竹弘と合意)。リードは
    基準なので、リードが動かすと全員が合わせ直しになるためです。

----------------------------------------------------------------------

【v232 音の出口と消音】

 竹弘の実機の確認(2026-10-12。アプリは v231 のまま)で、時刻を合わせたい
 音が「ずれる仕組み」が2つ見つかりました。

 ---- ① 音の出口が休んでいると、約0.2秒の引っかかりが入る ----

 Chrome は、アプリの音が30秒ほど無音のままだと、電池のために本物の
 「音の出口」(スピーカー・イヤホンへの通り道)を休ませます(のりの理解)。
 次に音を出した瞬間に起こし直しますが、起きるまでの約0.2秒が、
 時刻の合わせ方に入り込みます。

     確認A … ②を5回。40秒以上 無音だった回だけ高く出た
             GALAXY 131 / -56 / -41 / 146 / -32ms(高い回は +175〜190ms)
             XPERIA 158 / -59 / -45 / 172 / -49ms(高い回は +210〜220ms)
     確認B … スタートの直前に約80秒無音 → スタート位置の実測 -171ms
             約11秒無音(リードのカチッの後)→ +60ms(差は 231ms)

 v229 までは、②も同期スタートも「無音の後」に来ることが多かったので、
 ②が高く出たぶん早く送り出し、スタートが遅れたぶんと**偶然打ち消し
 合って**、耳では揃っていました(2台の数字が食い違うのに耳では揃って
 いた、の正体)。でも打ち消し合う量は機種で違い、無音だったかどうかで
 毎回変わります。

 → 同期モードの画面を開いている間、**聞こえないごく小さな信号**を流して、
   出口を休ませないようにしました(startSyncKeepAwake。5-3c節)。
   ②も③もスタートも、いつも「起きている出口」で測って鳴らします。

 ---- ② 鳴っている曲の消音を戻すと、曲の位置が約60ms先へ跳ぶ ----

     確認B 後半 … 出口は起きている・スタートで消音を戻す → +60ms
     確認C      … 出口は起きている・🔇のままスタート     → -1ms

 v231 までは、先に鳴らす6秒の間は曲を「消音・音量0」にして、スタートの
 瞬間に消音を戻していました。その瞬間に曲の位置が跳んでいました
 (確認C の後、竹弘が鳴っている曲の🔇を戻した10秒間だけ、曲の進みが
 35〜55ms 多かったのも同じ現象。GALAXY で確認)。

 → v232 から、先に鳴らす間は**音量0(音量つまみ)だけ**にして、消音は
   使いません(接続の助走と同じ形。あちらは同じ追いかけ補正で ±5ms に
   収まっている)。竹弘が自分で🔇にしている時は、そのまま触りません。

 ⚠️ 消音は「先に鳴らす間、ノリノリアシストを鳴らさない」役目も兼ねて
    いました。その役目は js/metronome.js の「同期スタートの準備中」に
    移しました(isSyncWarmingUp)。

 ⚠️ 見張り:走っている途中で🔈を押して消音を戻すと、その人の曲だけ
    約50ms先へずれます(GALAXY)。同期モードでは段④のロック画面で🔈を
    押せなくする予定です。1人で走る時は、アシストも曲の位置から刻むので
    困りません。

----------------------------------------------------------------------

【v233 1拍目のカチッ】

 竹弘の実機(2026-10-12、宿題12):「曲再生と同時にはならない。拍に合った
 音が2拍目から鳴りだす感じ」。録音で確かめると、曲の鳴り始めからちょうど
 1拍後に最初のカチッが鳴っていました(1拍目だけ無い。2拍目からは格子どおり)。

 ---- なぜ1拍目を逃していたのか ----

 ノリノリアシスト(js/metronome.js)の見張りは0.5秒おきに起きて、「その時の
 曲の位置より先の拍」を2秒先まで予約します。

     先に鳴らす6秒の間 … 見張りは起きているが「同期スタートの準備中」で黙っている
     音量を上げる瞬間  … 印が外れる(1拍目はその14ms後)
     次に見張りが起きる … 0〜0.5秒後。その時には1拍目が過ぎている → 2拍目から予約

 曲をタップした時は「待たずにすぐ1回目を予約する」が効いて1拍目を逃しません
 (startMetronomeTimer)。同期スタートでは見張りがもう起きていて、印で黙って
 いただけなので、その「すぐ1回目」がありませんでした(v231 から同じ)。

 ---- v233 の直し方(metronome.js は触らない。今ある予約の命令を呼ぶだけ) ----

     続きから … 追いかけ補正は開始の0.5秒前に終わり、そこからは曲が予定の位置を
                本来の速さで進んでいる。そこで**開始の0.4拍前**に印を外して、
                すぐ予約させる(releaseSyncMetronome)。1拍目は少し前に予約される。
                1つ前の拍は1拍前なので、スタート前にカチッは鳴らない
     頭から   … 開始の瞬間に曲を頭出しし直すので、それまでの曲の位置は当てに
                ならない。**開始の15ms後**(曲が予定の位置から進み出した後)まで
                印を外さず、外した瞬間にすぐ予約させる(holdSyncMetronomeUntilStart)
     やめる   … 印を外した後なら、すぐ見張りを1回動かして予約を取り消させる

 ⚠️ 「頭から」は v232 まで、音量を上げる瞬間(開始の約0.15秒前。試し頭出しで測った
    待ちのぶん早い)に印が外れていました。その間に見張りが起きると、止まって
    いる曲の位置から拍を計算して、1拍目を早めに予約してしまうおそれがありました。
    v233 で「開始の15ms後まで外さない」にしたので、この穴も一緒に塞がります。

----------------------------------------------------------------------

【v235 やめた時の曲の位置】

 竹弘の実機(2026-10-12、テスト5)で、カウントダウンを「やめる」と、曲の位置が
 止めていた所より3.4秒手前に戻っていました(76.73秒 → 73.35秒)。▶ を押すと、
 もう聴いた所をもう一度聴くことになります。竹弘「直しておきたい」。

 ---- なぜ手前に戻っていたのか ----

 「続きから」のスタートは、開始の6秒前に、狙いの位置より6秒ぶん手前
 (テスト5の曲で約7.4秒手前)から音量0で先に鳴らし始めます(syncWarmup の
 【2つのやり方】①)。やめると、その途中の位置で止まったままでした。
 やめるのが早いほど大きく戻ります(最大7秒くらい)。
 (v229 までは、止めた所から先へ鳴らしていたので、逆に数秒先へ進んでいたはず)

 ---- v235 の直し方 ----

 先に鳴らし始める直前の位置(= 曲を止めていた位置)を覚えておき、やめた時は
 曲を止めてから、そこへ戻します(restoreSyncPausedPosition)。

     続きから … 止めていた位置へ戻る(テスト5なら 76.73秒)
     頭から   … 頭から鳴らす準備をする前の位置へ戻る
                (一覧のトップの曲を載せた時は、載せた所 = 曲の頭)
     ✕で閉じた時も同じです。開いた時に鳴っていた曲は、止めた所から続きが鳴ります

 ⚠️ 先に鳴らし始める前(開始の6秒より前)にやめた時は、曲の位置にまだ触って
    いないので、何もしません。
 ⚠️ 戻すのは、同じデッキに同じ曲が載っている時だけです(別の曲に替わって
    いたら、覚えた位置はその曲の位置ではないため)。
================================================================
*/


// ==========================================================
// 1. 決まった数値
// ==========================================================

/*
定規で選べるピッチの下限と上限です。

初期設定の定規(js/setup.js の minBpm / maxBpm)と同じ 100〜250 に
しています。**みんなで決める値も、ふだんのマイピッチと同じ範囲で
選べる**ようにするためです。

⚠️ setup.js の値は、あのファイルの中に閉じ込めてあって(IIFE)
   外から読めないため、ここにも書いています。範囲を変える時は
   両方を直すこと。
*/
const SYNC_PITCH_MIN = 100;
const SYNC_PITCH_MAX = 250;

/*
定規を触った時に鳴らす「テンポの音」の予約の仕方です。

    SYNC_TEMPO_TIMER_MS      … 何ミリ秒ごとに予約の見回りをするか
    SYNC_TEMPO_LOOKAHEAD_SEC … 見回りのたびに、何秒先までの音を予約するか

【なぜ「先に予約」するのか】

setTimeout や setInterval は、スマホが忙しいと数十ミリ秒遅れることが
あります。その時刻に「今鳴らして」と命令すると、音の間隔がガタガタに
なります。

Web Audio は「◯秒後にこの音を鳴らして」と**予約**でき、予約した音は
音を作る側が正確な時刻に鳴らします。見回りが多少遅れても、少し先まで
予約してあれば音はずれません(js/metronome.js と同じ考え方)。

見回りの間隔(25ms)より十分長く先まで予約しておく(120ms)のがコツです。
*/
const SYNC_TEMPO_TIMER_MS = 25;
const SYNC_TEMPO_LOOKAHEAD_SEC = 0.12;

/*
定規に触ってから最初の音が鳴るまでの間(秒)です。

「今この瞬間」に予約すると、予約が届いた時にはもう過ぎていて、
最初の1打が欠けることがあります。ほんの少し先にしておきます。
*/
const SYNC_TEMPO_FIRST_DELAY_SEC = 0.05;

/*
---- ② Bluetooth遅延の測り方(v222) ----

竹弘の指定(2026-09-22):

    BPM100の電子メトロノーム(ピッ)に合わせて、12回タップしてもらう。
    採用タップはノリ注入と同じ(5回目から12回目)

    SYNC_LATENCY_BPM     … ピッの速さ。100なら0.6秒に1回
    SYNC_LATENCY_TAPS    … 叩いてもらう回数
    SYNC_LATENCY_WARMUP  … 最初の何回を「ならし」として捨てるか
                           (4 = 5回目から使う。ノリ注入と同じ)

【なぜ最初の4回を捨てるのか】

人は最初の数回、音を「聴いてから」叩きます(反応)。何回か続けると
次の音を「予想して」叩くようになり(同期)、タイミングが安定します。
測りたいのは走っている時の足と同じ「予想して踏む」タイミングなので、
安定する前の4回は使いません。
*/
const SYNC_LATENCY_BPM = 100;
const SYNC_LATENCY_TAPS = 12;
const SYNC_LATENCY_WARMUP = 4;

/*
枠を押してから、最初のピッが鳴るまでの間(秒)。

押した指を離して、構え直すための時間です。すぐ鳴らすと、1打目に
間に合わず慌てて叩くことになります(どうせ「ならし」の4回には
入りますが、落ち着いて始められる方が気持ちよく測れます)。
*/
const SYNC_LATENCY_LEAD_SEC = 0.6;

/*
遅延として「ありえる」と考える範囲の下限(ミリ秒)。範囲は
ここから1拍ぶん(BPM100なら600ms)、つまり -150〜450ms です。

【なぜ範囲が要るのか】

ピッは0.6秒ごとに鳴るので、「叩いたのはどのピッに対してか」は
0.6秒ごとに同じ見た目になり、区別できません。たとえば 250ms 遅れて
叩いたのと、350ms **早く**次のピッに向けて叩いたのは、同じ位置です。

そこで「遅延はだいたいこの範囲」と決めて、その中の答えを選びます。

    -150ms … 有線イヤホンで、少し早めに叩く人(人は音を予想して
              わずかに早く叩く癖があります)
     450ms … 遅いBluetoothイヤホン(一般に0.1〜0.3秒程度)にも十分な余裕

⚠️⚠️ (v320)**今は「音の出口の見込みから数えた」範囲です。** findSyncLatencyWindow が、
   Chrome の教える見込み(baseLatency + outputLatency)の分だけ、この範囲を後ろへずらします。
       範囲 = 見込み − 150ms 〜 見込み + 450ms
   -150 と 450 の意味は上のまま(早めに叩く癖 / **Chrome が見込みに入れていない** Bluetooth の遅れ)。
   見込みが読めない端末(outputLatency が無い・0)では、見込み 0 として v318 までと同じ -150〜450ms。

   【経緯】v315 で音の出口のゆとりを大きめにしてから、スピーカーでも約0.3秒・Bluetooth では
   0.6秒を超える端末が出て、450ms を超えた分が1拍(600ms)前へ回り込んでいました
   (竹弘の実機 2026-12-12:S26 + Bluetooth で 62ms と出た。同じ S26 のスピーカーで 330ms あるので、
    Bluetooth で 62ms はありえず、1拍後の約662ms が本当の値と見ている。そのため同期スタートで
    S26 だけ曲が約0.6秒遅れ、ノリノリアシストが合わなかった)。
   v319 は「見込みの前後 ±300ms」にしたが、**S26 の Chrome は Bluetooth の遅れを outputLatency に入れない**
   ことが分かった(v319 の実機:Bluetooth でも out 216〜224ms のまま・測った値は 603ms で、範囲 25〜625ms の
   上の端の 22ms 手前でたまたま通った。662ms なら v319 でも 62ms になっていた)。→ v320 で今の形にした
*/
const SYNC_LATENCY_WINDOW_MIN_MS = -150;

/*
叩いた8回のばらつき(標準偏差)がこれを超えたら、測り直しを勧めます。

人がメトロノームに合わせて叩くと、ふつう20〜40ms くらいはばらつきます。
8回の平均をとるので、50ms のばらつきでも平均の誤差は 50÷√8 ≒ 18ms に
収まります(接続の合格基準30msの内側)。それを超える時は、途中で
リズムを見失ったなど、測り方そのものがうまくいっていない可能性が
高いので、数字を出したうえで「もう一度」を勧めます。

⚠️ この50は理屈から決めた目安です。竹弘の実機の値を見て、必要なら直すこと。
*/
const SYNC_LATENCY_SPREAD_WARN_MS = 50;

/*
叩き終わらないまま鳴り続けるのを防ぐ、ピッの上限の回数です。

40回 = 24秒。12回叩くには十分すぎる長さで、これを超えたら
「途中で止まりました」と知らせて止めます。
*/
const SYNC_LATENCY_MAX_BEEPS = 40;

/*
続けて叩いたとみなさない間隔(ミリ秒)。

指が画面で跳ねたり、2本の指が同時に触れたりすると、1回のつもりが
2回と数えられます。BPM100(0.6秒おき)に合わせて叩くのに、0.2秒より
短い間隔で叩くことはないので、それより短いものは数えません。
*/
const SYNC_LATENCY_DEBOUNCE_MS = 200;

/*
測った遅延を保存する名前(DB の settings ストア)です。

⚠️ タップ補正の `latency` とは**別の名前**にしています(竹弘と合意、
   2026-09-22)。中身はほぼ同じ量ですが、タップ補正は完成済みの機能で、
   同じ場所を2つの機能が書き換えると、片方の都合でもう片方が変わって
   しまうためです。いずれ繋ぐかどうかは CLAUDE.md のTODOに登録済み。
   📘 docs/db-schema.md の v2.17 を参照。
*/
const SYNC_LATENCY_SETTING_KEY = "sync_latency_ms";

/*
前回の値からこれ以上離れたら「もう一度測ってみて」と勧める差(ミリ秒)。v223。

【竹弘の実測(2026-09-22)から決めた数字】

    同じBluetoothイヤホンで6回 : 432 / 247 / 257 / 283 / 288 / 263

432 だけが飛び抜けていて、ほかの5回(平均約265)との差は約167ms。
これは人が「音を聴いてから反応する」のにかかる時間(約150〜180ms)と
ほぼ同じで、**リズムに乗って叩く代わりに、ピッを聴いてから叩いた回**
だと考えられます(竹弘の言葉では「油断すると400とか出ちゃう」)。

    ふつうの測り直しのばらつき … 5回で 247〜288(幅41ms)
    反応で叩いてしまった時     … +150〜180ms 跳ねる

その間の 80ms を境目にしました。イヤホンを替えた時は本当に値が
変わるので、止めはせず、一言添えるだけにしています。
*/
const SYNC_LATENCY_PREV_WARN_MS = 80;

/*
ターンテーブルの台の幅(px)。v223。

中身は、この幅の台の上に px で置いてあります(c014.html の
「同期モード ② ターンテーブル」の【大きさの決め方】)。画面がこれより
狭い時は、fitSyncDeck() が台ごと縮めます。
⚠️ c014.html の .sync-deck-stage の width と必ず同じ値にすること。
*/
const SYNC_DECK_STAGE_WIDTH = 320;

/*
---- ③ 曲開始時刻(v224) ----

    SYNC_START_GRID_SEC   … 時刻ボタンの刻み(10秒)。2台に同じ時刻が
                            並ぶので「40秒のやつ押そう」と声を掛け合える
*/
const SYNC_START_GRID_SEC = 10;

/*
時計を書き換えるのを、秒の境目から何ms遅らせるか(v227)。

⚠️ v226までは「0.2秒ごと」(SYNC_CLOCK_TIMER_MS)に書き換えていました。
   それだと、スマホの時計の秒が変わってから画面に出るまでに最大0.2秒
   遅れます。v227から、**このスマホの時計の秒の境目に合わせて**書き換え、
   ステータスバーの時計と同じ瞬間に秒が進むようにしました。

境目ちょうどを狙うと、タイマーがわずかに早く起きた時に前の秒のまま
書いてしまうおそれがあるので、15msだけ後ろにずらします(目では
分からない長さです)。

⚠️ v228で「みんなの時計」をやめたので、2台の時計がそろって見えるわけでは
   ありません。2台の時計は、スマホの時計のずれ(数秒のこともある)の
   ぶんだけずれて見えます(冒頭の【v227の失敗と、v228の考え方】)。
*/
const SYNC_CLOCK_TICK_MARGIN_MS = 15;

/*
拍合わせ画面の縁を1回光らせる長さ(ms。v228で「拍ランプ」として作り、
v229で画面の縁に移した)。

光って、この長さで消えます。点滅の間隔(140なら0.86秒)に対して短めに
しています(光っている時間が長すぎると、どこが拍の頭なのか見分けにくく
なるため)。⚠️ c014.html の .sync-beat-frame.sync-beat-on の animation の
長さと同じ値にすること。

(v244)光り方そのもの(光り始めは海色・余韻は暁色)は c014.html の
@keyframes sync-beat-flash だけで決めています。このファイルは印
(.sync-beat-on)を付け外しするだけです。v243 で試した「ぐるっと回って
消える」光り方は、2台を並べると接している辺の見え方が違って比べにくい
ので戻しました(経緯は c014.html の @keyframes sync-beat-flash の説明)。
*/
const SYNC_LAMP_FLASH_MS = 160;

/*
拍合わせ画面のパッドで、1回に動かす量(ms。v229)。

    SYNC_NUDGE_SMALL_MS … 「10」のパッド。細かく合わせる
    SYNC_NUDGE_LARGE_MS … 「50」のパッド。叩き損ね(150〜200msずれる)を
                          3〜4回で戻せる大きさ

竹弘と決めた値です(2026-10-04)。±1 は目に見えない(人が光の一瞬を
見分けられるのは20〜30msくらいから)ので置いていません。
*/
const SYNC_NUDGE_SMALL_MS = 10;
const SYNC_NUDGE_LARGE_MS = 50;

/*
拍合わせ画面のモニタに、印を何周期ぶん見せるか(中央の線から左右それぞれ)。

1.5周期なら、中央の線へ向かってくる印が常に1〜2個見えます。少なすぎると
次の印が来るのが予想できず、多すぎると印が詰まって見分けにくくなります。
*/
const SYNC_FLOW_VIEW_PERIODS = 1.5;

/*
リードランナーに Bluetooth を切ってもらう時の説明(v228)。

③の「音を出す」と、④の「もう一度カチッを鳴らす」の2か所で同じ文を
出すので、ここに1つだけ書いておきます(2か所に書くと、片方だけ直し
忘れるため)。なぜ切ってもらうのかは askSyncClockRole() のコメント。
*/
const SYNC_BLUETOOTH_OFF_TEXT =
    "このスマホのスピーカーから鳴らすため、<br>" +
    "イヤホンをケースにしまうか、<br>" +
    "Bluetoothをオフにしてください";

/*
「スマホが眠った」などで、拍がずれたとみなす境目(ms。v227)。

③の基準は performance.now()(ページを開いてからの時計)で持っています。
この時計は、**スマホが深く眠っている間は止まる端末がある**と言われて
います。止まると、その間に進んだ時間だけ基準がずれ、拍が合わなくなります。

そこで、スマホの時計(Date.now)との差を、基準を決めた時と見比べます。
ふつうはこの2つは一緒に進むので、差はほぼ0のままです。差が開いたら
「眠った」か「スマホの時計が合わせ直された」かのどちらかなので、
③の合わせ直しを勧めます。

⚠️ 100ms は理屈から決めた目安です。実機で「点検」のログを見て見直すこと。

【v242:実機で確かめられた → 眠った分は自動で直す】

2026-10-18 の v241 のテスト2で、止めて画面を消している間に、指の時計が
GALAXY は 327秒(5分43秒のうち)、XPERIA は 131秒止まっていました。
スマホの時計は眠っている間も進むので、**差が開いた分 = 指の時計が止まっていた
時間**です。そこで、差がプラスにこの境目を超えていたら、その分だけ基準を
手前へ戻します(fixSyncAnchorAfterSleep)。止まる前と同じ「みんなの拍」に戻ります。

    マイナスに開いた時(スマホの時計が戻された)は直しません。今までどおり
    ③に「拍がずれたおそれ」を出します。
*/
const SYNC_SHARED_DRIFT_WARN_MS = 100;

/*
開始の何秒前から、曲を「音量0」で先に鳴らしておくか。
(v231までは「音量0・消音」。v232から消音は使いません。冒頭の【v232 音の出口と消音】)

🎬頭出し接続と同じ考え方です。いきなり鳴らし始めると、鳴り出すまでの
時間(数十ms、端末や曲で違う)が読めません。**先に鳴らして通り道を
温めておきます。**

v229までは3秒でした。v230から、この間に「鳴り出しの遅れ」を速さの
微調整で取り返す(syncWarmup の【2つのやり方】)ので、取り返す時間を
確保するため6秒にしました。XPERIAの実測の遅れ(約0.26秒)でも、
4秒ほどで揃います。
*/
const SYNC_WARMUP_SEC = 6;

/*
【v249】時刻ボタンを押してから曲が本当に鳴り始めるまで、寝ずの番(レイヤー5。
js/keep-awake.js)に掛けておく札の名前と、スタートの後に「本当に鳴ったか」を
確かめるまでの時間(ms)。

竹弘の実機(2026-10-24):時刻ボタンを押してカウントダウンが始まったところで、
電源ボタンを押して画面を消すと、曲が鳴らないことがあった(ロック画面の
走行タイマーが 0:00:00 のまま止まっていた)。規則性はつかめなかった。

    のりの解析:カウントダウンの間、曲は止まっていて無音です(同期モードの
    画面の −80dB の信号も、画面が消えた時に電池のため止める。v232)。
    開始の6秒前(syncWarmup)に、アプリが曲を音量0で鳴らし始めますが、
    **画面が消えた無音のページが自分で呼ぶ play() は、Android の Chrome に
    断られることがある**(v144 の教訓と同じ。js/player.js の loop 属性のコメント)。
    開始の瞬間の play()(syncFire の保険)も同じく断られ、それでもスタートの
    片付け(finishSyncStart)は進むので、ロック画面が出て、タイマーは曲が鳴るのを
    待ったまま 0:00:00 で止まる。
    電源ボタンを押したのが開始の6秒前より後なら、もう鳴っているので無事。
    だから規則性が見えにくかった。

→ 時刻ボタンを押した瞬間から寝ずの番を起こし、聞こえない曲で「鳴っている
  ページ」のままにします(holdSyncStartKeepAwake)。画面を消しても play() が断られず、
  タイマーの間引き(1秒単位にまとめられる。v247 の XPERIA)も起きません。
  札を外すのは、スタートの SYNC_START_CHECK_MS 後に確かめた時
  (checkSyncStartedPlaying)と、やめた時(cancelSyncCountdown)です。

⚠️ それでも鳴らなかった時の保険も checkSyncStartedPlaying にあります
   (「止めています」の姿にして、再開したらみんなの拍に合わせ直す)。
*/
const SYNC_START_KEEP_AWAKE_TAG = "同期スタートの待ち";
const SYNC_START_CHECK_MS = 1500;

/*
狙いの位置へ動かす命令(頭出し)を、何ms早く出すか。

⚠️ v230から、これは「試し頭出しで測れなかった時の予備の値」です。
   ふだんは、その場で測った値(syncProbeSeekLag)を使います。

v224〜v229は、🎬頭出し接続の待ち時間(seeked が届くまで)を21回測った
平均14ms を使っていました。ところが竹弘の2台テスト(2026-09-27、10-04)で、
**seeked が届いた後も、曲が実際に進み出すまでにさらに時間がかかる**ことが
分かりました(スタート位置の実測が Galaxy で約-160ms / XPERIAで約-250ms)。
14ms はその一部しか見ていなかったことになります。
*/
const SYNC_SEEK_LEAD_MS = 14;

/*
「追いかけて揃える」やり方で、開始の何秒前に補正を終えて本来の
速さに戻すか(実秒。v230)。

**音量を上げる瞬間には、必ず本来の速さに戻っていなければなりません。**
補正は0.2秒ごとなので、余裕を持って0.5秒前に終えます。
(万一それより遅れても、syncFire() が音量を上げる前に必ず戻します)
*/
const SYNC_CHASE_END_SEC = 0.5;

/*
「追いかけて揃える」やり方を使うのに、開始まで最低何秒ほしいか(v230)。

予約が遅れたり、開始の直前に準備が終わったりして、先に鳴らし始めた
時点で残りが少ないと、取り返す時間がありません。その時は
「頭出しで揃える」やり方に回します。
*/
const SYNC_CHASE_MIN_SEC = 2;

/*
「頭出しで揃える」やり方で使う、試し頭出しの決めごと(v230)。

    SYNC_PROBE_LEAD_MS           … 開始の何ms前に、試しの頭出しをするか
    SYNC_PROBE_SAMPLE_START_MS   … 試し頭出しから何ms後に測り始めるか
    SYNC_PROBE_SAMPLE_COUNT      … 何回測って平均するか
    SYNC_PROBE_SAMPLE_INTERVAL_MS… 測る間隔
    SYNC_PROBE_MAX_LAG_MS        … これより大きい待ちは「測り損ね」とみなす

試しの結果が出るのは開始の 1800 − 500 − 100×2 = 1100ms 前です。本番の
頭出しは「開始 − 待ち」に命令するので、待ちが1100msより短ければ
間に合います。上限を600msにしてあるので、必ず間に合います。
*/
const SYNC_PROBE_LEAD_MS = 1800;
const SYNC_PROBE_SAMPLE_START_MS = 500;
const SYNC_PROBE_SAMPLE_COUNT = 3;
const SYNC_PROBE_SAMPLE_INTERVAL_MS = 100;
const SYNC_PROBE_MAX_LAG_MS = 600;

/*
⚠️ v224の途中まで、ここに SYNC_SPIN_MS(最後の40msを「時計を見張って
   待つ」)がありました。やめた理由は syncFire() の【遅れの打ち消し】。
*/

/*
止めていた曲を「続きから」鳴らすのに、繋ぐ位置まで最低何秒ほしいか。

続きの位置が繋ぐ位置(13拍目)に近すぎると、次の曲へ繋ぐ準備(助走は
15秒前から)が間に合わず、繋がらずに曲が終わってしまいます。そうなると
次の曲が拍と無関係に始まり、**同期がそこで切れます。** 足りない時は、
その曲の頭から鳴らします。
*/
const SYNC_RESUME_MARGIN_SEC = 20;

/*
スタートした後に、曲の位置が予定どおりかを測る回数と間隔です。
結果は🐛パネルに出します(実測で確かめるため)。
*/
const SYNC_MEASURE_COUNT = 10;
const SYNC_MEASURE_INTERVAL_MS = 100;
const SYNC_MEASURE_DELAY_MS = 300;

/*
開始時刻を過ぎても始まらなかった時に、諦めて知らせるまでの時間(ms)。
画面が消えてタイマーが止められた時などの保険です。
*/
const SYNC_LATE_GIVEUP_MS = 2000;

/*
---- 音の出口を休ませない「聞こえない小さな信号」(v232) ----

    SYNC_KEEP_AWAKE_LEVEL          … 信号の大きさ(ずっと同じ値の「直流」。1が最大)
    SYNC_KEEP_AWAKE_RAMP_SEC       … 流し始め・止める時に、何秒かけて0から
                                     その大きさへ(その大きさから0へ)変えるか
    SYNC_KEEP_AWAKE_AFTER_START_MS … スタートした後、何ms流し続けてから止めるか

【なぜ 0.0001 なのか】

    大きすぎると … Chrome が「この画面は音を鳴らしている」と見なし、ほかの
                   アプリの音を小さくさせたり、通知に「再生中」を出したり
                   するおそれがあります。目安の境目は約 −72dB(のりの理解)
    0 だと      … 「無音」と見なされ、出口を休ませる判定に掛かってしまう
                   (Chrome はぴったり0かどうかで無音を見ている、とのりは理解)

 0.0001 は −80dB です。境目より小さく、0でもありません。しかも直流(振動
 しない信号)なので、スピーカーもイヤホンも音として鳴らしません。

⚠️ 「本当に出口が休まなくなったか」は、実機で②を無音の後に測って確かめる
   (確認A のやり直し)。休んでしまうようなら、この値を見直します。

【なぜスタートの後も3秒流すのか】

 スタートの瞬間からは曲が鳴るので、もう信号は要りません。ただ、曲の音量は
 30msかけて上がり、スタート直後の位置の実測(約1.3秒)も続いています。その間に
 万一にも出口が休まないよう、少しだけ重ねてから止めます。

【経緯の記録:v239〜v240 の「音だけ消す」と −60dB(v241 で外した)】

 v239〜v240 では、同期モード中のイヤホンの ⏸ を「音だけ消す」にしていて、
 消している間だけこの信号を 0.001(−60dB)に上げていました。−80dB のままだと、
 Chrome から見て完全な無音になり、画面を消すと約90秒でページが**凍結**されて
 曲が止まったためです(2026-10-17 の2台の試験。曲を鳴らしたまま無音にすると、
 Chrome は「音を鳴らしていない裏の画面」として間引き・凍結する)。

 v241 で「音だけ消す」をやめ、本当の一時停止に戻したので(5-5)、−60dB も
 外しました。⚠️ 将来また「曲を進めたまま音だけ消す」ような仕組みを作る時は、
 この凍結を思い出すこと。
*/
const SYNC_KEEP_AWAKE_LEVEL = 0.0001;
const SYNC_KEEP_AWAKE_RAMP_SEC = 0.05;
const SYNC_KEEP_AWAKE_AFTER_START_MS = 3000;

/*
---- スタートの1拍目からアシストを鳴らす(v233) ----

    SYNC_METRONOME_RELEASE_BEATS … 「続きから」のスタートで、開始の何拍前に
                                   アシストの「準備中」の印を外すか
    SYNC_METRONOME_KICK_AFTER_MS … 「頭から」のスタートで、開始の何ms後に
                                   印を外してすぐ予約させるか

【なぜ 0.4拍前なのか】

 次の2つを、ピッチ100〜250のどれでも満たす値です。

   ① 追いかけ補正が終わった後であること
      補正は「開始の0.5秒前」の見回り(0.2秒おき)で終わるので、遅くとも
      0.3秒前には本来の速さに戻っています。0.4拍はいちばん遅いピッチ100
      (1拍0.6秒)でも0.24秒なので、必ずその後になります
   ② 1つ前の拍が、もう過ぎていること
      1つ前の拍は開始の1拍前です。0.4拍前なら、それはもう過ぎているので、
      予約されるのは開始の瞬間の拍(1拍目)からになります。スタート前に
      カチッが鳴ることはありません

 いちばん速いピッチ250(1拍0.24秒)でも、1拍目の約0.1秒前に予約できます
 (予約は数msあれば間に合う)。

【なぜ「頭から」は開始の15ms後なのか】

 頭出しで揃える時は、開始の瞬間まで曲は止まっていて(頭出しの待ち)、そこから
 予定の位置で進み出します。進み出す前に予約させると、止まった位置から計算して
 拍を早めに予約してしまうので、進み出した後(15ms後)にします。
 曲の最初の拍がそれより後なら、1拍目から鳴ります(頭から鳴らす時の最初の拍は
 ふつう曲の頭から少し後にある)。
*/
const SYNC_METRONOME_RELEASE_BEATS = 0.4;
const SYNC_METRONOME_KICK_AFTER_MS = 15;

/*
---- ③ みんなの時計を合わせる(v225) ----

    SYNC_CLOCK_TAPS   … 叩いてもらう回数(②と同じ12回)
    SYNC_CLOCK_WARMUP … 最初の何回を「ならし」として捨てるか(②と同じ4回)
    SYNC_CLOCK_LEAD_SEC … 「音を出す」を押してから最初の音までの間
    SYNC_CLOCK_MAX_SEC  … 音を鳴らし続ける上限(秒。止め忘れた時の保険)

【SYNC_CLOCK_MAX_SEC を「回数」から「秒」に変えた理由(v226)】

v225までは「60回鳴らしたら止める」(SYNC_CLOCK_MAX_BEEPS)で、
リードランナーが12回叩き終わった時点でも音を止めていました。

竹弘の実機報告(2026-09-27):

    「リードランナーが合わせるみんなより早くタップを終えてしまうと
      メトロノームの音が止まってしまい、その他の『合わせる』メンバーが
      音が聴けなくなってしまう」

→ v226から、リードランナーの音は**「決定」を押すまで**鳴り続けます。
  ほかの人が叩き直すこともあるので、どれくらい鳴らすかは決められません。
  そこで上限は「止め忘れた時の保険」だけにして、長めの3分にしました。
  回数ではなく秒にしたのは、聴き合わせる音の速さ(70〜139BPM)によって
  60回が29秒にも51秒にもなり、長さが読めないためです。
*/
const SYNC_CLOCK_TAPS = 12;
const SYNC_CLOCK_WARMUP = 4;
const SYNC_CLOCK_LEAD_SEC = 1.0;
const SYNC_CLOCK_MAX_SEC = 180;

/*
聴き合わせる音を「マイピッチの半分」にする境目(BPM)。

    140以上 … 半分にする(70〜125BPM。音1個 = ちょうど2拍)
    140未満 … マイピッチのまま(100〜139BPM。音1個 = ちょうど1拍)

⚠️⚠️ **必ず「1拍の整数倍」になる速さにすること。** 固定の85BPMにすると、
   マイピッチ180では2.12拍、200では2.35拍と半端になり、基準が音1個ぶん
   ずれた時に端数(39ms / 106ms)が残ります。全部同じ音なので「何個目を
   基準にしたか」は原理的に決められず、**1個ずれること自体は防げません。**
   だから「ずれても害が無い速さ」にしておきます。
   📘 図解: docs/sync-shared-beat.html
*/
const SYNC_CLOCK_HALF_LIMIT = 140;

/*
叩いた8回のばらつきが、これを超えたら合わせ直しを勧める目安(ms)。

②(BPM100)より少し甘い60msにしてあります。一般に、音の間隔が長いほど
1回ごとのばらつきは大きくなるためです。⚠️ これも実測で見直すこと。
*/
const SYNC_CLOCK_SPREAD_WARN_MS = 60;

/*
基準が「古い」とみなすまでの時間(ms)。まずは2時間。

スマホの内部の時計も、長い時間がたつと少しずつ流れます。どれくらいで
気になるかは、2台を並べて1時間後にどれだけずれるかを実測してから決めます。
*/
const SYNC_CLOCK_STALE_MS = 2 * 60 * 60 * 1000;


// ==========================================================
// 2. 今の状態
// ==========================================================
/*
同期モードの画面で決めたことを、ここにまとめて持ちます。

⚠️ **ここで決めたピッチは今回だけ使います**(竹弘の判断、2026-09-22)。
   DB の my_pitch(初期設定のマイピッチ)には書き込みません。
   みんなに合わせたピッチなので、自分の基準は残しておくためです。
*/
const syncState = {

    // ①で決めたピッチ(決定を押すまでは使いません)
    pitch: NORIRUN_DEFAULT_PITCH,

    // ①の「決定」が押されているか
    pitchDecided: false,

    /*
    この画面を開いた時に、曲が鳴っていたか。

    閉じる時に「鳴っていた場合だけ」続きから鳴らし直すために覚えます
    (マイピッチ設定 js/setup.js の wasPlayingBeforeMyPitch と同じ考え方)。
    もともと止まっていた曲が、閉じたとたん勝手に鳴り出さないようにします。
    */
    wasPlaying: false,

    // ---- ② Bluetooth遅延(v222) ----

    /*
    ②の枠がいまどの姿か。

        "idle"      … まだ測っていない(枠を押すと測りはじめる)
        "measuring" … ピッが鳴っていて、タップを数えている
        "done"      … 値が出ている(測った直後、または前回の値)
    */
    latencyPhase: "idle",

    // 遅延の値(ミリ秒の整数)。まだ無ければ null
    latencyMs: null,

    // 叩いた8回のばらつき(ミリ秒)。前回の値を読んだだけの時は null
    latencySpreadMs: null,

    // 今の値が「前回保存した値」か(true)、「今測った値」か(false)
    latencyFromSaved: false,

    /*
    前回保存した値(比べるための控え。v223)。まだ無ければ null。

    測り直した値がこれから大きく離れていたら、一言添えます
    (SYNC_LATENCY_PREV_WARN_MS のコメント)。
    */
    latencyPrevMs: null,

    // ②の「決定」が押されているか
    latencyDecided: false,

    // 枠の中に一時的に出す知らせ(途中で止まった時など)。無ければ空
    latencyNotice: "",

    // ---- ③ 曲開始時刻(v224) ----

    /*
    ③の準備で、開いた時と**違う曲**を載せたか。

    ✕で閉じた時は「開いた時に鳴っていた曲を続きから鳴らす」決まり
    ですが、その曲をもう載せ替えてしまっていたら、鳴らし直すと
    知らない曲が鳴り出します。その時は鳴らし直さないために覚えます。
    */
    trackChanged: false,

    // 同期スタートした後か(段④の薄暗いロック画面で使います)
    running: false,

    // ④の下に出す知らせ(準備に失敗した時など)。無ければ空
    startNotice: "",

    // ---- ③ みんなの時計を合わせる(v225) ----

    // "" (まだ) / "lead" (音を出す) / "follow" (合わせる)
    clockRole: "",

    // "idle"(役割を選ぶ前) / "measuring"(叩いている) / "done"(基準あり)
    clockPhase: "idle",

    // ③の「決定」が押されているか
    clockDecided: false,

    // 叩いた8回のばらつき(ms)。前に合わせた基準を出しているだけの時は null
    clockSpreadMs: null,

    // ③の枠に一時的に出す知らせ。無ければ空
    clockNotice: "",

    // ④の「もう一度カチッを鳴らす」の下に一時的に出す知らせ(v228)。無ければ空
    replayNotice: ""

};

// ---- ③ で使うもの(v225) ----

/*
みんなの基準です。**この瞬間に、みんなの拍が来ます。**

⚠️ performance.now() の物差し(ページを開いてからのミリ秒)で持ちます。
   スマホの時計(Date.now)は電波で勝手に直されることがあり、直された
   瞬間に基準が飛ぶためです。ページを開き直すと作り直されるので、
   その時は音合わせもやり直しになります。
*/
let syncAnchorPerfMs = null;

// 聴き合わせた音の間隔(ms)と、いつ合わせたか(Date.now。画面に出すため)
let syncAnchorPeriodMs = 0;
let syncAnchorTakenAtMs = 0;

/*
基準を決めた時の「スマホの時計 − 指の時計」(ms。v227)。

あとで同じ差を測り直し、開いていたら「眠った」などで基準が狂ったと
分かります(SYNC_SHARED_DRIFT_WARN_MS のコメント)。
*/
let syncAnchorWallOffsetMs = 0;

// 「狂ったかも」を🐛パネルに1回だけ出すための印(毎秒出さないように)
let syncDriftLogged = false;

/*
リードランナーのカチッの「リズムの位置」(v228)。

    syncLeadGridPerfMs   … 最初に鳴らしたカチッの瞬間(performance.now の物差し)
    syncLeadGridPeriodMs … そのカチッの間隔(ms)

**このスマホがリードランナーとしてカチッを鳴らした時だけ**値が入ります
(合わせる人なら null)。

【なぜ覚えておくのか】

「🔊 もう一度カチッを鳴らす」で鳴らし直す時、**最初と同じリズムの位置**に
乗せるためです。適当な瞬間に鳴らし直すと、叩き直した人だけ別の
リズムに合ってしまい、ほかの人とランプがずれます。

    最初のカチッ   |   |   |   |   |      ← みんながこれで合わせた
    鳴らし直し     .   .   .   |   |   |  ← 同じ位置の続きに乗せる

リードが③を「合わせ直す」で最初からやった時も、同じリズムの位置で
鳴らします(ほかの人の基準がそのまま使えるように)。ピッチを変えると
間隔が変わるので、その時だけ新しく作ります。

⚠️ v227の「リードの時計の目盛りに乗せる」作りは、v228でこれに置き換えました。
   目盛りは Date.now(スマホの時計)で数えるので、スマホの時計が合わせ
   直されると位置が飛びます。こちらは performance.now で覚えるので飛びません。
*/
let syncLeadGridPerfMs = null;
let syncLeadGridPeriodMs = 0;

/*
拍合わせ画面の縁を光らせる見回り係(setTimeout の受付番号。v228で
「拍ランプ」として作り、v229で縁に移した)。止まっている間は0。
*/
let syncLampTimerId = 0;

/*
③で叩いて求めた、元の基準(v229)。

拍合わせ画面で「早める/遅らせる」を押すと、基準(syncAnchorPerfMs)
そのものを動かします。動かす前の位置をここに残しておき、

    syncAnchorPerfMs = syncAnchorTapPerfMs + syncAnchorNudgeMs

の関係を保ちます。「③の位置に戻す」は syncAnchorNudgeMs を0にするだけです。
*/
let syncAnchorTapPerfMs = null;

// 早めた(マイナス)/遅らせた(プラス)量の合計(ms。v229)
let syncAnchorNudgeMs = 0;

// 拍合わせ画面のモニタを描き続ける係(requestAnimationFrame の受付番号。v229)
let syncFlowRafId = 0;

// 叩いた時刻の並び
let syncClockTaps = [];

/*
リードランナーが鳴らす音の見回り係と、次に鳴らす瞬間・鳴らすのをやめる時刻。

    syncClockBeepNextPerfMs … 次のカチッの瞬間(performance.now の物差しのms)
    syncClockBeepEndSec     … やめる時刻(deckAudioCtx の時計で何秒か)

⚠️ v226で「鳴らした数」(syncClockBeepCount)を「やめる時刻」
   (syncClockBeepEndSec)に置き換えました(SYNC_CLOCK_MAX_SEC のコメント)。

⚠️ v228で、次のカチッを「音の時計」(syncClockBeepNextSec)ではなく
   「指の時計」で持つようにしました。「もう一度カチッを鳴らす」で、最初と
   同じリズムの位置に乗せるためです(syncLeadGridPerfMs のコメント)。
   音の時計に直すのは、予約する直前です(scheduleSyncClockBeeps)。

⚠️ 見回り係が動いている(0でない)= **いま音を鳴らしている**、という
   意味でも使います(ターンテーブルを回したままにする data-playing)。
*/
let syncClockBeepTimerId = 0;
let syncClockBeepNextPerfMs = 0;
let syncClockBeepEndSec = 0;

/*
カチッを鳴らしている間に測った「音の時計 − 指の時計」の、いちばん大きい値
(秒。v228)。鳴らし始めるたびに -Infinity に戻します。

【なぜ「いちばん大きい値」なのか】

音の時計(deckAudioCtx.currentTime)は、なめらかに進むのではなく、音を
まとめて作るたびに数ms〜数十msずつ飛んで進みます。測るたびに差が少し
違い、「飛んだ直後」がいちばん大きくなります(②の noteSyncClockOffset と
同じ考え方)。いちばん大きい値を使えば、最初に鳴らした時も、鳴らし直した
時も「飛んだ直後」という同じ条件でそろい、**同じリズムの位置**に乗ります。
*/
let syncLeadOffsetMaxSec = -Infinity;

/*
③の「カチッ」専用の音量つまみです(v226)。

②のピッ(syncBeepGainNode)や、①の定規のカチッ(syncTempoGainNode)とは
別に持ちます。あちらは🔇消音中に鳴らさない / 鳴らすの決まりが違い、
音量を変えた時に互いに影響しないようにするためです。
*/
let syncClockGainNode = null;

// ---- ③ で使うもの(v224) ----

/*
時計・ボタン・カウントダウンを書き換える見回り係(setTimeout の受付番号)。
止まっている間は0。

v227から setInterval ではなく、**次の秒の境目に1回だけ起きる** setTimeout を
毎回かけ直しています(SYNC_CLOCK_TICK_MARGIN_MS のコメント)。
*/
let syncClockTimerId = 0;

/*
カウントダウン中の約束ごと。カウントダウンしていない時は null。

    token          … この約束の目印(「やめる」で別の約束になったか見分ける)
    targetWallMs   … 開始時刻(このスマホの時計のミリ秒。耳に届く時刻)
                     ⚠️ v227だけ「みんなの時計」(targetSharedMs)でしたが、
                        v228でこのスマホの時計に戻しました
    plan           … どの曲を、どの位置から鳴らすか(prepareSyncPlan の答え)
    planText       … 画面に出す説明(曲名入り)
    wPerfMs        … 狙いの位置が鳴り始める瞬間(performance.now の物差し)
    warmStarted    … 音量0で先に鳴らし始めたか

    ---- v230 で足したもの(syncWarmup の【2つのやり方】) ----
    mode           … "chase"(追いかけて揃える)/ "seek"(頭出しで揃える)
    chase          … 追いかけ補正の係(js/connect.js の startDeckChase の戻り値)
    seekLeadMs     … 頭出しを何ms早く命令するか(seek のみ。試し頭出しで測る)
    fireTimerId    … その瞬間の予約(試し頭出しの結果で取り直すため、番号を持つ)

    ---- v233 で足したもの(冒頭の【v233 1拍目のカチッ】) ----
    metronomeReleased … ノリノリアシストの「準備中」の印を外したか
                        (続きからで、開始の0.4拍前。releaseSyncMetronome)
                        ⚠️ 最初の形(scheduleSyncStart)には書いていません。
                           書いていない間は undefined で、「まだ外していない」と同じ扱い
*/
let syncCountdown = null;

/*
「頭から」のスタートで、ノリノリアシストを黙らせておく期限(v233)。
performance.now() の物差しのミリ秒で、0 なら期限なし。
holdSyncMetronomeUntilStart() が入れ、isSyncWarmingUp() が見ます。
*/
let syncMetronomeHoldUntilMs = 0;

// カウントダウン中に予約した setTimeout の受付番号(やめる時に全部取り消す)
let syncStartTimerIds = [];

/*
⚠️ v231まではここに syncMutedBefore(先に鳴らす間だけ消音にするので、元の
   消音の状態を覚えておく値)がありました。v232で消音を使わなくなったので
   消しました(冒頭の【v232 音の出口と消音】)。
*/

// 画面を消さないための「お願い」(Wake Lock)。持っていない時は null
let syncWakeLock = null;

/*
音の出口を休ませない信号を出している部品(v232。ConstantSourceNode)。
流していない時は null。詳しくは 5-3c節の startSyncKeepAwake()。
*/
let syncKeepAwakeNode = null;

// スタートした後に信号を止める予約(setTimeout の受付番号)。予約していない時は0
let syncKeepAwakeStopTimerId = 0;

/*
【v249】スタートの後に「曲が本当に鳴ったか」を確かめる予約(setTimeout の受付番号)。
予約していない時は0。checkSyncStartedPlaying() のコメント。
*/
let syncStartCheckTimerId = 0;

/*
同期モードの画面を「開いている途中」か(v240。v241 で使い道を変えた)。

openSyncPanel() は、曲を止めてから画面を出すまでの間に、DBを読むために
2回待ちます(await)。その間に曲の 'pause' の知らせが届くので、画面は
まだ出ていません。

v241:5-5 の 'pause' の受け口は、この印が立っている時の一時停止を
「竹弘が止めた一時停止」とは見なしません(同期モードの画面を開くための
一時停止で、再開する時は画面の側が決めるため)。
(v240 では「音だけ消す」の信号を止めない見分けに使っていました)
*/
let syncPanelOpening = false;

// ---- ② の測定中だけ使うもの ----

// ピッの見回り係(setInterval の受付番号)。止まっている間は0
let syncBeepTimerId = 0;

// 最初のピッを鳴らす時刻 / 次のピッを鳴らす時刻(deckAudioCtx の時計で何秒か)
let syncBeepFirstSec = 0;
let syncBeepNextSec = 0;

// これまでに予約したピッの数(SYNC_LATENCY_MAX_BEEPS で打ち切るため)
let syncBeepCount = 0;

// ピッ専用の音量つまみ(テンポの音と分けておく理由は syncTempoGainNode と同じ)
let syncBeepGainNode = null;

// 叩いた時刻(performance.now() と同じ物差しのミリ秒)を順に並べたもの
let syncMeasureTaps = [];

/*
「音の時計」と「指の時計」の対応を覚えておく値です(v222)。
詳しくは下の sampleSyncClockOffset() のコメント。
*/
let syncClockOffsetMaxSec = -Infinity;

// テンポの音の見回り係(setInterval の受付番号)。止まっている間は0
let syncTempoTimerId = 0;

// 次にテンポの音を鳴らす時刻(deckAudioCtx の時計で何秒か)
let syncTempoNextSec = 0;

/*
テンポの音専用の音量つまみです。

曲の音量つまみ(js/deck.js)やノリノリアシストの音量つまみ
(js/metronome.js)とは別に持ちます。この画面の音を大きくしたり
小さくしたりしても、ほかの音に影響しないようにするためです。
*/
let syncTempoGainNode = null;


// ==========================================================
// 3. 画面部品
// ==========================================================

const syncPanelEl = document.getElementById("sync-panel");

const syncPitchNumberEl = document.getElementById("sync-pitch-number");
const syncPitchLabelEl = document.getElementById("sync-pitch-label");

const syncStepPitchEl = document.getElementById("sync-step-pitch");
const syncStepLatencyEl = document.getElementById("sync-step-latency");

const syncPitchDecideBtn = document.getElementById("sync-pitch-decide-btn");
const syncPitchResetBtn = document.getElementById("sync-pitch-reset-btn");
const syncPitchGuideEl = document.getElementById("sync-pitch-guide");

// ---- ② Bluetooth遅延(v222) ----

/*
ターンテーブル(竹弘の要望「DJのターンテーブル風にはしてくれないの?」)。

    #sync-latency-pad … ターンテーブル全体。ここを叩いて測ります
    #sync-pad-big     … レコードのラベル(真ん中の暁色の丸)の大きな字
    #sync-pad-small   … 同じく小さな字(「/ 12」「ms」など)
    #sync-pad-caption … ターンテーブルの下の一言
    #sync-pad-sub     … その下の小さな説明

ターンテーブルが今どの姿か(止まっている / 回っている / 値が出た)は、
data-phase という印で CSS に伝えます。回転やトーンアームの上げ下げは
すべて CSS 側で、JavaScript は印を書き換えるだけです。
*/
const syncLatencyPadEl = document.getElementById("sync-latency-pad");
const syncPadBigEl = document.getElementById("sync-pad-big");
const syncPadSmallEl = document.getElementById("sync-pad-small");
const syncPadCaptionEl = document.getElementById("sync-pad-caption");
const syncPadSubEl = document.getElementById("sync-pad-sub");

/*
レコードの周りのストロボの点(12個)。

本物のターンテーブル(Technics の SL-1200 など)の縁には、回転の速さを
確かめるための点(ストロボ)が並んでいます。それに見立てて、**叩いた
回数ぶんだけ時計回りに点を灯します**(12時の位置が1回目)。

HTMLに最初から12個並べてあり、querySelectorAll で全部まとめて取ります。
*/
const syncDotEls = document.querySelectorAll("#sync-dots .sync-dot");

/*
左上のモニタ(v223)。竹弘の指定「タップ開始後の情報をモニタに表示したい」。

    #sync-mon-status … 1行目の状態(READY / ● REC / DONE …)
    #sync-mon-big    … 2行目の大きな字(06/12、250ms)
    #sync-mon-sub    … 3行目のひとこと(WARM-UP / MEASURE / ±9ms OK …)
*/
const syncMonStatusEl = document.getElementById("sync-mon-status");
const syncMonBigEl = document.getElementById("sync-mon-big");
const syncMonSubEl = document.getElementById("sync-mon-sub");

// 左下のサンプラーの4つのパッド(叩くたびに順に光らせます。v223)
const syncSamplerPadEls = document.querySelectorAll("#sync-latency-pad .sync-sampler-pad");

const syncLatencyDecideBtn = document.getElementById("sync-latency-decide-btn");
const syncLatencyRedoBtn = document.getElementById("sync-latency-redo-btn");
const syncLatencyGuideEl = document.getElementById("sync-latency-guide");

// ---- ③ みんなの時計を合わせる(v225) ----

const syncStepClockEl = document.getElementById("sync-step-clock");

const syncRoleLeadBtn = document.getElementById("sync-role-lead-btn");
const syncRoleFollowBtn = document.getElementById("sync-role-follow-btn");

const syncClockPadEl = document.getElementById("sync-clock-pad");
const syncClockBigEl = document.getElementById("sync-clock-big");
const syncClockSmallEl = document.getElementById("sync-clock-small");
const syncClockCaptionEl = document.getElementById("sync-clock-caption");
const syncClockSubEl = document.getElementById("sync-clock-sub");

const syncClockMonStatusEl = document.getElementById("sync-clock-mon-status");
const syncClockMonBpmEl = document.getElementById("sync-clock-mon-bpm");
const syncClockMonBigEl = document.getElementById("sync-clock-mon-big");
const syncClockMonSubEl = document.getElementById("sync-clock-mon-sub");

const syncClockDotEls = document.querySelectorAll("#sync-clock-dots .sync-dot");
const syncClockSamplerEls = document.querySelectorAll("#sync-clock-pad .sync-sampler-pad");

const syncClockDecideBtn = document.getElementById("sync-clock-decide-btn");
const syncClockRedoBtn = document.getElementById("sync-clock-redo-btn");
const syncClockGuideEl = document.getElementById("sync-clock-guide");

// ④ 曲開始時刻(v224。v225で③→④に繰り下げ)
const syncStepStartEl = document.getElementById("sync-step-start");


// ④の上に出す「基準はいつ合わせたか」の行(v225)
const syncAnchorStateEl = document.getElementById("sync-anchor-state");

const syncStartChooseEl = document.getElementById("sync-start-choose");
const syncStartCountdownEl = document.getElementById("sync-start-countdown");
const syncClockTimeEl = document.getElementById("sync-clock-time");

/*
時刻ボタン。どれも data-min-sec(最低何秒後か)を持っています。
v226で4つから1つに減らしましたが(c014.html の④の説明)、HTMLに
並んでいる数だけ扱う書き方のままにしてあります(増やす時にJSを直さずに済む)。
*/
const syncTimeBtnEls = document.querySelectorAll("#sync-step-start .sync-time-btn");

/*
④のリードだけの「もう一度カチッを鳴らす」(v228)。

    #sync-replay-box   … リードだけに見せる枠(ボタンと説明)
    #sync-replay-btn   … 🔊 もう一度カチッを鳴らす / 🔇 カチッを止める
    #sync-replay-note  … その下の説明

⚠️ v228の小さな「みんなの拍ランプ」(#sync-beat-lamp)は、v229で
   拍合わせ画面(下)に置き換えました(竹弘「小さくてわかりにくい」)。
*/
const syncReplayBoxEl = document.getElementById("sync-replay-box");
const syncReplayBtn = document.getElementById("sync-replay-btn");
const syncReplayNoteEl = document.getElementById("sync-replay-note");

// ④の「👀 みんなの拍を見比べる」ボタン(v229)
const syncBeatOpenBtn = document.getElementById("sync-beat-open-btn");

/*
拍合わせ画面(v229)。#sync-panel の中の全画面です。

    #sync-beat-screen      … 画面ぜんたい
    #sync-beat-frame       … 光る縁(光り方は CSS の .sync-beat-on)
    #sync-beat-mon-bpm     … モニタの右上の「BPM70」
    #sync-beat-flow        … 拍の印が流れる canvas
    #sync-nudge-mark       … メーターの「今の位置」の印
    #sync-nudge-value      … メーターの大きな数字(−30ms など)
    #sync-nudge-caption    … その下の一言
    #sync-nudge-box        … 合わせる人だけのパッドの枠
    .sync-nudge-pad        … パッド(data-nudge に動かす量)
    #sync-nudge-reset-btn  … ③の位置に戻す
    #sync-beat-lead-box    … リードだけの枠(説明と「もう一度カチッを鳴らす」)
    #sync-beat-replay-btn  … ④の #sync-replay-btn と同じ働きのボタン
    #sync-beat-close-btn   … 終わる
*/
const syncBeatScreenEl = document.getElementById("sync-beat-screen");
const syncBeatFrameEl = document.getElementById("sync-beat-frame");
const syncBeatMonBpmEl = document.getElementById("sync-beat-mon-bpm");
const syncBeatFlowEl = document.getElementById("sync-beat-flow");
const syncNudgeMarkEl = document.getElementById("sync-nudge-mark");
const syncNudgeValueEl = document.getElementById("sync-nudge-value");
const syncNudgeCaptionEl = document.getElementById("sync-nudge-caption");
const syncNudgeBoxEl = document.getElementById("sync-nudge-box");
const syncNudgePadEls = document.querySelectorAll("#sync-beat-screen .sync-nudge-pad");
const syncNudgeResetBtn = document.getElementById("sync-nudge-reset-btn");
const syncBeatLeadBoxEl = document.getElementById("sync-beat-lead-box");
const syncBeatReplayBtn = document.getElementById("sync-beat-replay-btn");
const syncBeatCloseBtn = document.getElementById("sync-beat-close-btn");

const syncCountdownTargetEl = document.getElementById("sync-countdown-target");
const syncCountdownRestEl = document.getElementById("sync-countdown-rest");
const syncCountdownPlanEl = document.getElementById("sync-countdown-plan");
const syncCountdownCancelBtn = document.getElementById("sync-countdown-cancel-btn");
const syncStartGuideEl = document.getElementById("sync-start-guide");

// ---- 確認のポップ(v226) ----

const syncDialogEl = document.getElementById("sync-dialog");
const syncDialogIconEl = document.getElementById("sync-dialog-icon");
const syncDialogTitleEl = document.getElementById("sync-dialog-title");
const syncDialogMessageEl = document.getElementById("sync-dialog-message");
const syncDialogButtonsEl = document.getElementById("sync-dialog-buttons");
const syncDialogOkBtn = document.getElementById("sync-dialog-ok");
const syncDialogCancelBtn = document.getElementById("sync-dialog-cancel");

/*
ポップの「はい」「OK」が押された時にすることです。出すたびに入れ替えます。
ポップを閉じた時は null に戻します(古い約束が後から動かないように)。
*/
let syncDialogOnOk = null;

/*
定規の部品(js/ruler.js)を、①の箱の中に組み立てます。

⚠️ **この時点ではまだ描き始めません。** 画面が隠れている間は箱の幅が
   0と測られ、定規が描けないためです。描き始めるのは画面を開いた後
   (openSyncPanel の ruler.start())です。
*/
const syncRuler = createSwipeRuler(document.getElementById("sync-ruler"),{

    min: SYNC_PITCH_MIN,
    max: SYNC_PITCH_MAX,
    value: NORIRUN_DEFAULT_PITCH,

    // 定規が動いて数字が変わるたびに、大きな数字と絵文字を書き換えます
    onChange: function(bpm){

        updateSyncPitchDisplay(bpm);

    },

    // 触り始めたら、テンポの音を鳴らし始めます(初期設定の定規と同じ)
    onTouchStart: function(){

        startSyncTempoSound();

    }

});


// ==========================================================
// 4. 画面を開く・閉じる
// ==========================================================
/**
 * 同期モードの画面を開きます(設定 ⚙️ のメニューから呼ばれます)。
 */
async function openSyncPanel(){

    if(!syncPanelEl){ return; }

    /*
    ---- ノリ注入済みの曲が足りなければ、開かずに知らせます ----

    この機能は🕺ノリノリRun再生の上で動くので、ノリノリRunに入れる
    条件(ノリ注入済みの曲が2曲以上)を満たしていないと使えません。

    ピッチを決めて、遅延を測って…と進めた最後で「使えません」と
    言われるのがいちばん困るので、**入口で先に**知らせます。
    文言は js/norirun.js の enterNoriRunMode() と揃えています
    (同じ理由で入れないのだから、同じ言い方で案内する)。
    */
    const injectedCount = countNoriInjectedTracks();

    if(injectedCount < NORIRUN_MIN_TRACKS){

        showTapToast(
            "ノリ注入した曲が" + NORIRUN_MIN_TRACKS + "曲以上必要です" +
            "(いま" + injectedCount + "曲)。" +
            "曲一覧の🛌を押してノリを注入してください"
        );

        console.log(
            "みんなで走る同期モードに入れません :",
            "ノリ注入済み " + injectedCount + "曲 /",
            "必要 " + NORIRUN_MIN_TRACKS + "曲"
        );

        return;

    }

    /*
    ---- 鳴っている曲は一時停止します(竹弘の条件(1)) ----

    すでに止まっていた場合は、そのままにします(条件(2))。

    【停止ボタンと同じ止め方をする】

    js/upper-area.js の ■ ボタンは、止めた後に cancelConnect() を
    呼んで「次の曲へ繋ぐ準備」を取りやめています。これが無いと、
    止めたのに裏で助走が続き、予約の時刻が来て**勝手に次の曲へ
    切り替わってしまいます。** 同期モードの設定には1分以上かかる
    こともあるので、ここでも必ず取りやめます。

    ⚠️ 取りやめても繋がらなくなるわけではありません。曲がまた
       鳴り出せば、接続点が近づいた時に助走がやり直されます
       (js/connect.js が timeupdate で見張っているため)。

    停止ボタンの記号(■⇄▶)はわざと触りません。マイピッチ設定や
    タップ補正と同じく、「閉じたら続きから鳴らす」一時的な停止だから
    です(旗 intentionalPause を立てなければ、記号は ■ のまま)。

    【v240】曲を止める**前に**「開いている途中」の印を立てます
    (変数 syncPanelOpening の説明)。止めた知らせ('pause')は少し後に
    届くので、それより先に立てておく必要があります。
    */
    syncPanelOpening = true;

    syncState.wasPlaying = !audioPlayer.paused;

    if(syncState.wasPlaying){

        audioPlayer.pause();

        cancelConnect();

    }

    /*
    【v241】止めた後に「再開したら、みんなの拍に合わせ直す」約束(5-5)が
    残っていたら、ここで取り消します(音量つまみも1に戻す)。

    同期モードの画面を開いたら、走り直しは画面の側(時刻ボタン)で決めるためです。
    取り消さないと、✕で閉じて ▶ を押した時に、止めた時に0にした音量のまま
    鳴り始めるおそれがあります。合わせ直している途中(▶ の直後)に開いた時も、
    その予約をここで止めます。
    */
    cancelSyncResume("同期モードの画面を開いた");

    /*
    【v242】止めている間にスマホが深く眠って指の時計が止まっていたら、みんなの
    基準をその分戻します(fixSyncAnchorAfterSleep)。③の「◯分前に合わせました」・
    拍合わせ画面・リードの「もう一度カチッ」が、本当の拍のまま使えるように。
    */
    fixSyncAnchorAfterSleep("同期モードの画面を開いた");

    /*
    ---- 音の出口を休ませない信号を流し始めます(v232) ----

    この画面では、②のピッ・③のカチッ・④のスタートと、時刻を正確に
    合わせたい音が続きます。出口が休んでいると、そのたびに起こし直しの
    引っかかり(約0.2秒)が入るので、**開いた時から休ませません**
    (冒頭の【v232 音の出口と消音】)。

    曲を一度も鳴らさずに開いた時は、音の回路がまだ無いので、ここで作ります。
    ⚠️ 作れるのは「人が画面に触れた操作の中」だけ(ブラウザの決まり)です。
       この関数は⚙️のメニューを押した操作から呼ばれ、ここはまだ最初の
       await より前なので、その操作の中に入っています。
    */
    ensureDeckAudioGraph();
    resumeDeckAudio();

    startSyncKeepAwake();

    /*
    ---- 走っている途中で開き直したか(v228) ----

    ③の基準が残っていれば、みんなで走っている途中です(基準はページを
    開き直すか、①を選び直すか、③を合わせ直すまで消えません)。

    竹弘の要望(2026-10-04):リードランナーは走行中いつでも「もう一度
    カチッを鳴らす」を出せるように。そのたびに①のピッチを選び直し、
    ②を決め直すのは面倒なので、**①②は決めたまま(灰色)で開きます。**
    変えたい時は、いつもどおり「再設定」「測り直す」で外せます。

    ⚠️ ③の「決定」だけは、v225のとおり毎回押してもらいます(メンバーが
       同じかを人に確かめてもらうため)。
    */
    const resuming = (syncAnchorPerfMs !== null);

    /*
    ---- ①は、初めて開く時は初期設定のマイピッチから始めます ----

    **自分のいつものピッチ**から始めて、みんなの数字へ定規を寄せていく
    方が分かりやすいためです。走っている途中で開き直した時は、
    みんなで決めたピッチのままにします(上の resuming)。
    */
    const myPitch = await loadMyPitch();

    const startPitch = resuming ? syncState.pitch : myPitch;

    syncState.pitch = startPitch;
    syncState.pitchDecided = resuming;

    syncRuler.setValue(startPitch);

    /*
    数字も先に合わせておきます。定規からの知らせ(onChange)は描き始めた
    次のコマで届くので、それを待つと一瞬だけ前回の数字が見えるためです。
    */
    updateSyncPitchDisplay(startPitch);

    /*
    ---- ② は、前回測った値があれば最初から出しておきます(v222) ----

    竹弘と決めた「値は保存して、次回はそれを使う」の部分です。
    イヤホンが同じなら遅延も同じなので、毎回12回叩かなくても
    そのまま「決定」できます。イヤホンを替えた時は「測り直す」。
    */
    stopSyncMeasure();

    const savedLatency = await loadSyncLatency();

    syncState.latencyMs = savedLatency;
    syncState.latencyPrevMs = savedLatency;
    syncState.latencySpreadMs = null;
    syncState.latencyFromSaved = (savedLatency !== null);
    syncState.latencyPhase = (savedLatency !== null) ? "done" : "idle";

    // 走っている途中で開き直した時は、②も決めたまま(v228。上の resuming)
    syncState.latencyDecided = resuming && (savedLatency !== null);

    syncState.latencyNotice = "";

    // ④ も毎回まっさらから(v224)
    syncState.trackChanged = false;
    syncState.running = false;
    syncState.startNotice = "";

    /*
    ---- ③ みんなの時計(v225) ----

    **基準は、画面を閉じても覚えたままにします。** 2回目・3回目の
    スタートで、そのたびに音合わせをしなくて済むようにするためです。

    ⚠️ ただし「決定」だけは毎回押してもらいます。メンバーが同じかどうかは
       アプリには分からないので、**開くたびに人に確かめてもらう**ための
       一手です(竹弘の指摘:「メンバーが午後から抜けるとかあるかも」)。
    */
    syncState.clockRole = "";
    syncState.clockDecided = false;
    syncState.clockNotice = "";
    syncState.replayNotice = "";

    if(syncAnchorPerfMs !== null){

        // 前に合わせた基準がある(いつ合わせたかを出して、確かめてもらう)
        syncState.clockPhase = "done";
        syncState.clockSpreadMs = null;

    }
    else{

        syncState.clockPhase = "idle";
        syncState.clockSpreadMs = null;

    }

    syncClockTaps = [];

    refreshSyncPanel();

    syncPanelEl.style.display = "flex";

    // 画面を出したので「開いている途中」の印を下ろします(v240。ここからは表示で分かる)
    syncPanelOpening = false;

    // 前に開いた時のスクロール位置が残らないよう、先頭に戻します
    const body = syncPanelEl.querySelector(".license-body");

    if(body){ body.scrollTop = 0; }

    /*
    定規を描き始めます。**必ず画面を出した後に呼ぶこと。**
    隠れている間は幅が0と測られ、定規が描けません。
    */
    syncRuler.start();

    // ③の時計とボタンの書き換えを始めます(v224。閉じる時に止めます)
    startSyncClock();

    console.log(
        "みんなで走る同期モードを開きました :",
        (resuming
            ? "走行の途中で開き直し(①ピッチ " + startPitch + " と②遅延は決めたまま)"
            : "マイピッチ " + myPitch + " から始めます") + " /",
        (syncState.wasPlaying ? "鳴っていた曲を一時停止" : "曲は止まっていた") + " /",
        "前回の遅延 " + (savedLatency === null ? "なし" : savedLatency + "ms")
    );

}

/**
 * 同期モードの画面を閉じます(✕ボタン)。
 */
function closeSyncPanel(){

    if(!syncPanelEl){ return; }

    // テンポの音・ピッ・みんなに聴かせる音・定規を止めます
    stopSyncTempoSound();

    stopSyncMeasure();

    stopSyncClockBeeps();

    syncRuler.stop();

    // 確認のポップが出ていたら閉じます(次に開いた時に残らないように。v226)
    closeSyncDialog();

    /*
    ③のカウントダウン中なら取りやめ、時計も止めます(v224)。
    ✕は「やっぱりやめた」なので、スタートの予約も残しません。
    */
    cancelSyncCountdown("");

    stopSyncClock();

    // 拍合わせ画面も閉じます(v229。画面が隠れた後まで光り続けないように)
    closeSyncBeatScreen();

    // 出口を休ませない信号も止めます(v232。もう時刻を合わせる音は無いため)
    stopSyncKeepAwake();

    syncPanelEl.style.display = "none";

    /*
    ③の準備で別の曲を載せていたら、元の曲はもう鳴らし直せません
    (syncState.trackChanged のコメント)。その時は何も鳴らさずに閉じます。
    */
    if(syncState.trackChanged){
        syncState.wasPlaying = false;
    }

    /*
    ---- 開いた時に鳴っていた曲は、続きから鳴らし直します ----

    時刻を決めてスタートせずに閉じた、つまり「やっぱりやめた」時です。
    マイピッチ設定(js/setup.js)と同じく、元の状態に戻します。

    pause() は再生位置を消さないので、play() を呼ぶだけで続きから
    鳴ります。

    【なぜ catch を付けるのか】
    play() は「鳴らせたかどうか」を後から知らせる約束(Promise)を
    返します。✕を押した直後なのでまず断られませんが、万一の時に
    赤いエラーがコンソールへ流れるだけで済むようにしておきます
    (alert は使わない方針。押されるまで JavaScript が丸ごと止まるため)。
    */
    if(syncState.wasPlaying){

        syncState.wasPlaying = false;

        const resumed = audioPlayer.play();

        if(resumed && typeof resumed.catch === "function"){

            resumed.catch(function(error){

                console.error(
                    "同期モードから戻った時の再生再開に失敗 :",
                    error.name,
                    error.message
                );

            });

        }

    }

    console.log("みんなで走る同期モードを閉じました");

}


// ==========================================================
// 5. ① みんなで走るピッチ
// ==========================================================
/**
 * 大きな数字と、その下の絵文字・呼び名を書き換えます。
 *
 * 絵文字と呼び名は、初期設定の定規と同じ判定(js/config.js の
 * getPaceStep)を使います。境目の数字を2か所に書かないためです。
 */
function updateSyncPitchDisplay(bpm){

    if(syncPitchNumberEl){ syncPitchNumberEl.textContent = bpm; }

    if(syncPitchLabelEl){

        const pace = getPaceStep(bpm);

        syncPitchLabelEl.textContent = pace.emoji + " " + pace.label;

    }

}

/**
 * 「決定」ボタン。①をロックして、次の②を表示します。
 */
function decideSyncPitch(){

    syncState.pitch = syncRuler.getValue();
    syncState.pitchDecided = true;

    /*
    前に合わせた基準が残っていて、その時と**聴き合わせる音の間隔が違う**
    ピッチを決めた時は、基準を捨てます(v228)。

    基準は「その間隔のカチッ」で合わせたものなので、ピッチが変わると
    前提が崩れます。「再設定」を押した時は resetSyncPitch() で捨てて
    いますが、ここでも確かめておきます(v225〜v227は、開き直して①で
    別のピッチを決めると、前の基準が残ったままになっていた)。
    */
    if(syncAnchorPerfMs !== null && Math.abs(getSyncSharedPeriodMs() - syncAnchorPeriodMs) > 0.001){

        console.log("同期モード ① ピッチが変わったので、前の基準を捨てます");

        redoSyncClock();

    }

    // 決めたら音は止めます。次の②では別の音(ピッ)を聴くためです
    stopSyncTempoSound();

    /*
    定規が吸い付きの途中で決定された時のために、決まった値へ
    ぴたりと合わせます(数字と定規の目盛りが食い違わないように)。
    */
    syncRuler.setValue(syncState.pitch);

    refreshSyncPanel();

    console.log("同期モード ① ピッチを決定しました :",syncState.pitch);

}

/**
 * 「再設定」ボタン。①のロックを外して、もう一度選べるようにします。
 */
function resetSyncPitch(){

    syncState.pitchDecided = false;

    /*
    ②を測っている最中だったら取りやめます(v222)。

    ①を選び直す間は②を隠すので、見えないところでピッが鳴り続けて
    しまいます。値が出ていた時はその値に、まだ無ければ最初の姿に戻します。
    */
    if(syncState.latencyPhase === "measuring"){
        abortSyncMeasure("");
    }

    // ④のカウントダウン中なら取りやめます(ピッチが変わるので約束が崩れる。v224)
    cancelSyncCountdown("");

    /*
    みんなの基準も捨てます(v225)。

    聴き合わせる音の速さはマイピッチから決まる(÷2)ので、ピッチを変えると
    **基準の前提そのものが変わります。** 音合わせからやり直してもらいます。
    */
    redoSyncClock();

    refreshSyncPanel();

    console.log("同期モード ① ピッチを選び直します");

}

/**
 * 今の状態に合わせて、画面の見た目をまとめて書き換えます。
 *
 * 【なぜ1か所にまとめるのか】
 *
 * 「どのボタンを押せるか」「どの段を見せるか」を、ボタンを押すたびに
 * その場その場で書き換えると、**ある道筋だけ書き換え忘れる**事故が
 * 起きます(v188で「2つのパネルが同じボタンを取り合っていた」のが
 * その例)。状態(syncState)だけを変えて、見た目はこの関数が毎回
 * 状態から作り直す形にしておけば、食い違いようがありません。
 */
function refreshSyncPanel(){

    const decided = syncState.pitchDecided;

    /*
    ---- ① の見た目 ----

    決定済みなら、数字と定規を薄い灰色にして触れなくします
    (竹弘の指定「『決定』ボタン押すと薄い灰色でロック」)。
    見た目は CSS の .sync-step-locked、触れなくするのは定規の
    setLocked です。
    */
    if(syncStepPitchEl){
        syncStepPitchEl.classList.toggle("sync-step-locked",decided);
    }

    syncRuler.setLocked(decided);

    /*
    押せないボタンは**消さずに薄くします**(竹弘の好み。消すと位置が
    動いて指が迷うため)。disabled を付けると、押しても反応しなくなり、
    見た目は CSS の :disabled で薄くなります。
    */
    if(syncPitchDecideBtn){ syncPitchDecideBtn.disabled = decided; }
    if(syncPitchResetBtn){ syncPitchResetBtn.disabled = !decided; }

    /*
    薄いボタンには、**なぜ押せないのかを必ず添えます**(薄いだけだと
    壊れて見えるため。竹弘の好み)。

    ⚠️ 改行位置は <br> で決めています。日本語は空白が無いので、放って
       おくと画面の端に来た文字で切れてしまい、「押してくださ / い」の
       ようになります(竹弘の指示「文言は改行位置も検討して」)。
       ここは決まった文言だけなので innerHTML で書いて大丈夫です
       (曲名など外から来る文字を innerHTML に入れてはいけません)。
    */
    if(syncPitchGuideEl){

        syncPitchGuideEl.innerHTML = decided
            ? "変える時は「再設定」を押してください"
            : "みんなで同じ数字にしたら<br>「決定」を押してください";

    }

    /*
    ---- ② から先 ----

    順を追って表示する決まりなので、①が決まるまで②は見せません。
    「再設定」を押した時も隠します。①を決め直すまで、先へ
    進めない形を守るためです。
    */
    refreshSyncLatencyStep();

}


// ==========================================================
// 5-2. ② Bluetooth遅延(v222)
// ==========================================================
/*
【何を測っているのか】

アプリが「今ピッを鳴らす」と決めてから、それがイヤホンから耳に届き、
人が指で叩くまでの遅れです。

    アプリがピッを鳴らす ─(音の出口の遅れ。Bluetooth ならその分も)→ 耳に届く
                                                                  → 指で叩く

⚠️ (v319)遅れの大半は「音の出口」の遅れです。v315 で音の出口のゆとりを大きめにしたので、
   スピーカーでも約0.3秒あります(2026-12-06 のログ:GALAXY S26・XPERIA とも base 101ms + out 約220ms。
   竹弘が測った ② は S26 330ms・XPERIA 344ms で、ほぼこの合計 + 叩き癖)。Bluetooth だとさらに大きくなります
   (XPERIA の Bluetooth で out 約380ms。S26 は Bluetooth でも out が変わらないまま、② は 603ms)。
   答えの選び方は findSyncLatencyWindow のコメント。

段③では、この遅れのぶんだけ**早く**曲を鳴らします(遠い人ほど早く家を
出る)。すると全員の耳に、開始時刻ちょうどに届きます。

【なぜ耳で合わせる微調整を使わないのか(竹弘と合意、2026-09-22)】

ピッもカチッも同じイヤホンを通って同じだけ遅れて届くので、耳で2つを
揃えると遅れが打ち消されて**0になってしまいます**。遅れを測るには
「遅れない物」と比べるしかなく、それが**指**です。

⚠️⚠️ **だから、ピッに合わせて画面を光らせてはいけません。**
   画面の光はBluetoothを通らないので遅れません。光に合わせて叩くと、
   目で合わせてしまい、遅延がほぼ0と測られます。ターンテーブルが
   動くのは「叩いた時」と「回転(ピッとは無関係の速さ)」だけです。
   画面の説明にも「画面は見ずに、耳だけで」と書いてあります。

【叩いた指も「遅れ」を含む ―― それで良い】

人は音を予想して少しだけ早く叩く癖があり、画面が指を感じるまでにも
わずかな時間がかかります。それも一緒に測られますが、**走る時の足も
同じ癖で踏む**ので、むしろ好都合です(足と同じ条件で測れている)。
*/

/**
 * ② の見た目を、今の状態に合わせて書き換えます。
 *
 * refreshSyncPanel() と同じ考え方で、状態(syncState)だけを見て
 * 毎回まるごと作り直します。
 */
function refreshSyncLatencyStep(){

    if(!syncStepLatencyEl){ return; }

    const visible = syncState.pitchDecided;

    syncStepLatencyEl.style.display = visible ? "" : "none";

    const phase = syncState.latencyPhase;
    const decided = syncState.latencyDecided;

    // 決定済みなら、ターンテーブルを薄い灰色にして触れなくします(①と同じ)
    syncStepLatencyEl.classList.toggle("sync-step-locked",decided);

    /*
    ターンテーブルの姿を CSS に伝えます。

        data-phase="idle"      … 止まっている。トーンアームは上がっている
        data-phase="measuring" … 回っている。トーンアームが盤に降りている
        data-phase="done"      … 止まって、ラベルに値が出ている
    */
    if(syncLatencyPadEl){

        syncLatencyPadEl.dataset.phase = phase;

        /*
        叩いた時の「沈み」の印は、測っている間だけのものです。
        付けたままだと、次に測りはじめた最初の1打で沈みが出ないことが
        あるので、測っていない時は外しておきます。
        */
        if(phase !== "measuring"){
            syncLatencyPadEl.classList.remove("sync-deck-hit");
        }

    }

    // ---- ラベルと説明の文字 ----

    let big = "";
    let small = "";
    let caption = "";
    let sub = "";

    if(phase === "idle"){

        big = "▶";
        small = "タップ";

        caption = "👆 レコードをタップして測りはじめる";

        /*
        途中で止まった時などの知らせがあれば、説明の代わりに出します。

        「(このタップは数えません)」は v229 で足しました。測りはじめる
        合図のタップを1回目と数えて「12回叩いたのに終わらない」となるのを
        防ぐためです(竹弘の報告「測り直すと1回目が反映されない」の一因)。

        (v321)2行目を「イヤホン」から「イヤホン・スピーカー」にしました(段の見出しと同じ。
        スピーカーでも約0.3秒の遅れがあるため。c014.html の ② のコメント)。
        */
        sub = syncState.latencyNotice ||
              "押すと ピッ が鳴り始めます(このタップは数えません)。<br>" +
              "走る時と同じイヤホン・スピーカーで測ってください";

    }
    else if(phase === "measuring"){

        big = String(syncMeasureTaps.length);
        small = "/ " + SYNC_LATENCY_TAPS;

        // まだ1回も数えていない時は「ここから12回」と分かる言い方にします(v229)
        caption = (syncMeasureTaps.length === 0)
            ? "ピッが鳴ったら、ここから" + SYNC_LATENCY_TAPS + "回タップ"
            : "ピッに合わせてタップ";

        /*
        v223で1行目を「音を待たずに、リズムに乗って」に変えました。

        竹弘の実測で1回だけ 432ms(ほかは約265ms)が出ました。差の約167ms は
        人が「音を聴いてから反応する」時間とほぼ同じで、**ピッを待ってから
        叩くと、その分だけ遅く測られます**(SYNC_LATENCY_PREV_WARN_MS の
        コメント)。走る時の足はリズムを予想して踏むので、測る時も同じ
        叩き方をしてもらいます。

        「1〜4回目はならし」の案内は、左上のモニタ(WARM-UP / MEASURE)に
        移しました。
        */
        // 盤の外を叩いた時の一言があれば、そちらを出します(v229)
        sub = syncState.latencyNotice ||
              ("音を待たずに、リズムに乗って叩いてください<br>" +
               "画面は見ずに、耳だけで合わせましょう");

    }
    else{

        // phase === "done"
        big = String(syncState.latencyMs);
        small = "ms";

        /*
        v320 までは竹弘の指定どおりの文:『あなたのBluetooth遅延の値はXXです。』
        (v321)「このスマホの音の遅れは XX ms です」にしました(竹弘 OK 2026-12-12)。
        スピーカーで測っても約0.3秒出るので、「Bluetooth」と書くと「スピーカーなのに?」と迷うためです。
        前回の値を出している時は、それと分かる言い方にします。
        */
        caption = (syncState.latencyFromSaved ? "前回測った値は" : "このスマホの音の遅れは") +
                  "<br><b>" + syncState.latencyMs + "ms</b> です";

        if(syncState.latencyNotice){

            /*
            測り直しが途中で止まり、前の値に戻った時(v229)。

            ⚠️ v228までは、ここで知らせを出していませんでした。測り直しが
               12回に届かずに止まると、**前の値の姿に黙って戻り**、新しく
               測った結果が反映されなかったように見えました(竹弘の報告
               2026-10-04「測り直すと1回目が反映されない」)。
            */
            sub = syncState.latencyNotice;

        }
        else if(syncState.latencyFromSaved){

            // (v321)「イヤホン」→「イヤホン・スピーカー」(段の見出しにそろえた)
            sub = "イヤホン・スピーカーが同じなら、<br>このまま使えます";

        }
        else if(isSyncSpreadLarge()){

            sub = "⚠️ ばらつき ±" + syncState.latencySpreadMs + "ms(大きめです)<br>" +
                  "もう一度測ると、正確になります";

        }
        else if(isSyncFarFromPrev()){

            /*
            前回の値から大きく離れた時(v223)。イヤホンを替えたのなら
            正しい変化なので、止めずに一言添えるだけにします。
            (v321)「同じイヤホンなら」→「同じイヤホン・スピーカーなら」(段の見出しにそろえた)。
            長くなったので、意味の塊の「なら、」の後で改行します。
            */
            sub = "⚠️ 前回(" + syncState.latencyPrevMs + "ms)と大きく違います<br>" +
                  "同じイヤホン・スピーカーなら、<br>もう一度測ってみてください";

        }
        else{

            sub = "✓ ばらつき ±" + syncState.latencySpreadMs + "ms<br>" +
                  "きれいに叩けています";

        }

    }

    /*
    ⚠️ 文字はすべてこの関数の中で決めた決まり文句と数字だけなので、
       innerHTML で書いて大丈夫です(<br> と <b> を使うため)。
       曲名など外から来る文字は、ここに混ぜないこと。
    */
    if(syncPadBigEl){ syncPadBigEl.textContent = big; }
    if(syncPadSmallEl){ syncPadSmallEl.textContent = small; }
    if(syncPadCaptionEl){ syncPadCaptionEl.innerHTML = caption; }
    if(syncPadSubEl){ syncPadSubEl.innerHTML = sub; }

    refreshSyncMonitor();

    // ---- ストロボの点 ----
    /*
    叩いた数だけ、12時の位置から時計回りに灯します。
    値が出た後(done)は全部灯したままにして「測り終えた」ことを見せます
    (前回の値を読んだだけの時は、叩いていないので灯しません)。
    */
    const lit = (phase === "measuring") ? syncMeasureTaps.length
              : (phase === "done" && !syncState.latencyFromSaved) ? SYNC_LATENCY_TAPS
              : 0;

    syncDotEls.forEach(function(dot,index){
        dot.classList.toggle("sync-dot-on",index < lit);
    });

    // ---- ボタン ----
    /*
    決定 … 値が出ている時だけ押せます
    測り直す … 測っている最中(やり直し)と、値が出た後と、決定の後に押せます。
               まだ何も無い時は、押しても意味が無いので薄くします
    */
    if(syncLatencyDecideBtn){
        syncLatencyDecideBtn.disabled = decided || phase !== "done";
    }

    if(syncLatencyRedoBtn){
        syncLatencyRedoBtn.disabled = (!decided && phase === "idle");
    }

    // 薄いボタンの理由と、次にすること(①と同じ考え方)
    if(syncLatencyGuideEl){

        let guide = "";

        if(decided){
            guide = "変える時は「測り直す」を押してください";
        }
        else if(phase === "idle"){
            guide = "まずレコードをタップして<br>測ってください";
        }
        else if(phase === "measuring"){
            guide = SYNC_LATENCY_TAPS + "回叩くと、自動で止まります";
        }
        else{
            guide = "この値でよければ<br>「決定」を押してください";
        }

        syncLatencyGuideEl.innerHTML = guide;

    }

    /*
    画面の幅に合わせて台を縮めます(v223)。②が見えている時だけ測れる
    (隠れている間は幅が0と測られる)ので、ここで毎回合わせ直します。
    */
    if(visible){ fitSyncDeck(); }

    /*
    ③(みんなの時計を合わせる)へ引き継ぎます(v225)。
    ③の中でさらに④(曲開始時刻)を呼ぶので、②→③→④の順に、
    上から下へ1回ずつ整う形になります。
    */
    refreshSyncClockStep();

}

/**
 * 叩いた8回のばらつきが大きすぎるか(測り直しを勧める目安を超えたか)。
 *
 * @return {boolean}
 */
function isSyncSpreadLarge(){

    return syncState.latencySpreadMs !== null &&
           syncState.latencySpreadMs > SYNC_LATENCY_SPREAD_WARN_MS;

}

/**
 * 今測った値が、前回保存した値から大きく離れているか(v223)。
 *
 * 前回の値を出しているだけの時や、前回の値が無い時は false です。
 *
 * @return {boolean}
 */
function isSyncFarFromPrev(){

    if(syncState.latencyFromSaved){ return false; }

    if(syncState.latencyPrevMs === null || syncState.latencyMs === null){ return false; }

    return Math.abs(syncState.latencyMs - syncState.latencyPrevMs) > SYNC_LATENCY_PREV_WARN_MS;

}

/**
 * 左上のモニタの3行を、今の状態に合わせて書き換えます(v223)。
 *
 * 液晶らしく、英字と数字だけで短く出します。
 *
 * ⚠️⚠️ **「● REC」は点滅させません。** 点滅はピッと関係ない速さでも
 *    「目で追えるリズム」になりえて、目で合わせると遅延が0と測られて
 *    しまうためです(js/sync.js の「② Bluetooth遅延」の説明)。
 */
function refreshSyncMonitor(){

    const phase = syncState.latencyPhase;

    // 数字を2桁にそろえます(6 → "06")
    function twoDigits(n){
        return (n < 10 ? "0" : "") + n;
    }

    let status = "";
    let big = "";
    let sub = "";

    if(phase === "idle"){

        status = "READY";
        big = "00/" + SYNC_LATENCY_TAPS;
        sub = "TAP TO START";

    }
    else if(phase === "measuring"){

        const count = syncMeasureTaps.length;

        status = "● REC";
        big = twoDigits(count) + "/" + SYNC_LATENCY_TAPS;

        // 次に叩くのが「ならし」か「本番」か
        sub = (count < SYNC_LATENCY_WARMUP) ? "WARM-UP" : "MEASURE";

    }
    else{

        status = syncState.latencyDecided ? "SET ✓"
               : syncState.latencyFromSaved ? "MEMORY"
               : "DONE";

        big = syncState.latencyMs + "ms";

        if(syncState.latencyFromSaved){
            sub = "LAST VALUE";
        }
        else{
            const check = (isSyncSpreadLarge() || isSyncFarFromPrev()) ? " CHECK" : " OK";
            sub = "±" + syncState.latencySpreadMs + "ms" + check;
        }

    }

    if(syncMonStatusEl){ syncMonStatusEl.textContent = status; }
    if(syncMonBigEl){ syncMonBigEl.textContent = big; }
    if(syncMonSubEl){ syncMonSubEl.textContent = sub; }

}

/**
 * 画面が狭い時、ターンテーブルの台ごと縮めます(v223)。
 *
 * 台の中身は幅320pxの上に px で置いてあるので、それより狭い画面
 * (折り畳みスマホの外の画面など)ではみ出します。はみ出す時だけ、
 * 「使える幅 ÷ 320」の倍率を CSS の --deck-scale に入れて、見た目の
 * 比率を保ったまま縮めます。ふつうのスマホ(幅360px以上)では 1 の
 * ままで、何も変わりません。
 */
function fitSyncDeck(){

    if(!syncLatencyPadEl){ return; }

    const width = syncLatencyPadEl.clientWidth;

    // 隠れている間は幅0と測られるので、何もしません
    if(width <= 0){ return; }

    const scale = Math.min(1,width / SYNC_DECK_STAGE_WIDTH);

    syncLatencyPadEl.style.setProperty("--deck-scale",scale.toFixed(4));

}

/**
 * 指が触れたのが、プラッター(丸い盤)の上かどうかを調べます(v226)。
 *
 * ②③のターンテーブルは台全体が1つのボタンですが、叩いて数えるのは
 * 盤の上だけにしました(竹弘の要望。台のほかの所はスクロール用)。
 *
 * 【closest とは】
 *
 * event.target は「指が触れた一番奥の部品」です(盤の上なら、盤に書いた
 * NoriRun の文字やラベルの字であることもあります)。closest(".sync-platter")
 * は、そこから親・祖父…と外側へたどって、最初に見つかった .sync-platter を
 * 返します。見つからなければ null です。**盤の中のどの部品を触っても
 * 「盤の上」と分かる**ので、中の部品が増えてもこの判定は直さずに済みます。
 *
 * ⚠️ トーンアームは CSS で指を受け付けない(pointer-events:none)ように
 *    してあるので、盤の上に降りたアームの上を叩いても、ちゃんと盤に届きます。
 *
 * @param  {PointerEvent} event
 * @return {boolean}
 */
function isSyncPlatterHit(event){

    const target = event.target;

    if(!target || typeof target.closest !== "function"){ return false; }

    return target.closest(".sync-platter") !== null;

}

/**
 * ターンテーブルが押された時の処理です。
 *
 * 止まっている時 … 測りはじめます(この1回は数えません)
 * 回っている時   … 1回叩いたとして数えます
 * 値が出ている時 … 何もしません(うっかり触って値が消えないように。
 *                   測り直す時は「測り直す」ボタン)
 *
 * ⚠️ v226から、盤(プラッター)の上を押した時だけ反応します。
 *    台のほかの所は、画面をスクロールするための場所です。
 *
 * @param {PointerEvent} event
 */
function handleSyncPadPress(event){

    if(!isSyncPlatterHit(event)){

        /*
        測っている最中に盤の外を叩いたら、数えないことを一言知らせます(v229)。
        黙って数えないと、12回叩いたつもりで11回止まりになり、「測ったのに
        反映されない」と見えるためです(竹弘の報告 2026-10-04)。
        */
        if(syncState.latencyPhase === "measuring" && !syncState.latencyDecided){

            syncState.latencyNotice = "⚠️ 盤(丸いレコード)の上をタップしてください<br>" +
                                      "盤の外は数えません";

            refreshSyncLatencyStep();

        }

        return;

    }

    if(syncState.latencyDecided){ return; }

    if(syncState.latencyPhase === "idle"){

        startSyncMeasure();

        return;

    }

    if(syncState.latencyPhase !== "measuring"){ return; }

    /*
    叩いた時刻は event.timeStamp を使います。

    これは「指が画面に触れたとブラウザが知った時刻」で、performance.now()
    と同じ物差し(ページを開いてからのミリ秒)です。この関数が呼ばれる
    までに多少待たされても、この値は触れた瞬間のままなので正確です。
    */
    const tappedMs = event.timeStamp;

    const last = syncMeasureTaps[syncMeasureTaps.length - 1];

    // 指が跳ねた・2本の指が触れた、といった二重の数え方を捨てます
    if(last !== undefined && tappedMs - last < SYNC_LATENCY_DEBOUNCE_MS){ return; }

    noteSyncClockOffset();

    syncMeasureTaps.push(tappedMs);

    // 盤の上を叩けたので、「盤の外」の一言は消します(v229)
    syncState.latencyNotice = "";

    /*
    叩いた手ごたえ(レコードの沈み + サンプラーの光)を出します。

    ⚠️ 動くのは「叩いた時」だけです。ピッには連動させません(上の説明)。
    ⚠️ v225で、③でも同じ手ごたえを出すため flashSyncDeck() に切り出しました
       (中身は v224 と同じ)。
    */
    flashSyncDeck(syncLatencyPadEl,syncSamplerPadEls,syncMeasureTaps.length);

    if(syncMeasureTaps.length >= SYNC_LATENCY_TAPS){

        finishSyncMeasure();

        return;

    }

    refreshSyncLatencyStep();

}

/**
 * 測りはじめます(ピッを鳴らし始める)。
 */
function startSyncMeasure(){

    /*
    音の出口を用意して、眠っていたら起こします。

    ⚠️ **指で触った瞬間の中で呼ぶのが要です**(テンポの音と同じ理由)。
    */
    ensureDeckAudioGraph();
    resumeDeckAudio();

    if(!deckAudioCtx){

        syncState.latencyNotice = "⚠️ 音を出す準備ができませんでした。<br>もう一度タップしてください";

        refreshSyncLatencyStep();

        return;

    }

    /*
    出口を休ませない信号が止まっていたら、ここで流し始めます(v232)。
    ふつうは画面を開いた時から流れていて、この1行は何もしません。
    */
    startSyncKeepAwake();

    if(!syncBeepGainNode){

        syncBeepGainNode = deckAudioCtx.createGain();

        // 大きさはノリノリアシストの「ピッ」と同じにします
        syncBeepGainNode.gain.value = METRONOME_GAIN_BEEP;

        syncBeepGainNode.connect(deckAudioCtx.destination);

    }

    syncMeasureTaps = [];

    syncClockOffsetMaxSec = -Infinity;

    syncBeepFirstSec = deckAudioCtx.currentTime + SYNC_LATENCY_LEAD_SEC;
    syncBeepNextSec = syncBeepFirstSec;
    syncBeepCount = 0;

    syncState.latencyPhase = "measuring";
    syncState.latencyNotice = "";

    // 見回りは、テンポの音と同じ間隔・同じ先読みで行います
    syncBeepTimerId = setInterval(scheduleSyncBeeps,SYNC_TEMPO_TIMER_MS);

    scheduleSyncBeeps();

    refreshSyncLatencyStep();

    console.log("同期モード ② 遅延を測りはじめます : BPM" + SYNC_LATENCY_BPM + "のピッ");

}

/**
 * 見回りのたびに、少し先までのピッを予約します。
 */
function scheduleSyncBeeps(){

    if(!deckAudioCtx){ return; }

    // 「音の時計」と「指の時計」の対応を、見回りのたびに確かめておきます
    noteSyncClockOffset();

    /*
    叩き終わらないまま鳴り続けるのを止めます(24秒)。
    ⚠️ ここで止めると、叩いた分は捨てて最初の姿に戻ります。
    */
    if(syncBeepCount >= SYNC_LATENCY_MAX_BEEPS){

        /*
        前の値がある時(測り直しの時)は、前の値の姿に戻ることをはっきり
        伝えます(v229。refreshSyncLatencyStep の done の知らせ)。
        */
        abortSyncMeasure((syncState.latencyMs !== null)
            ? "⚠️ 途中で止まりました(" + SYNC_LATENCY_TAPS + "回に届きませんでした)。<br>" +
              "前の値のままです。もう一度「測り直す」を押してください"
            : "途中で止まりました。<br>もう一度タップしてください");

        console.log("同期モード ② ピッが" + SYNC_LATENCY_MAX_BEEPS + "回鳴っても叩き終わらなかったので止めました");

        return;

    }

    const horizon = deckAudioCtx.currentTime + SYNC_TEMPO_LOOKAHEAD_SEC;

    const beatSec = 60 / SYNC_LATENCY_BPM;

    /*
    ⚠️ テンポの音(scheduleSyncTempo)と違い、遅れた見回りで「過ぎた拍を
       捨てて数え直す」ことはしません。ピッの時刻は最初の1打から
       「0.6秒 × n」で**必ず決まった格子**の上になければ、叩いた時刻と
       比べられなくなるためです。過ぎてしまった拍は鳴らさずに飛ばします。
    */
    while(syncBeepNextSec < horizon && syncBeepCount < SYNC_LATENCY_MAX_BEEPS){

        if(syncBeepNextSec >= deckAudioCtx.currentTime){
            playSyncBeep(syncBeepNextSec);
        }

        syncBeepNextSec += beatSec;

        syncBeepCount++;

    }

}

/**
 * 「ピッ」を1つ予約します。
 *
 * ノリ注入(タップ補正)・ノリノリアシストと同じ電子音です。高さ・長さは
 * js/tap.js の TAP_CLICK_* を借ります(同じ音であり続けるため。
 * js/metronome.js の createMetronomeBeep と同じ作り)。
 *
 * ⚠️ **🔇消音中でも鳴らします。** テンポの音(定規)は触っただけで鳴り
 *    始めるので消音を守りますが、こちらは竹弘が自分で「測る」と決めて
 *    押した音で、聞こえなければ測れないためです。
 *
 * @param {number} atCtxSec - いつ鳴らすか(deckAudioCtx の時計で何秒か)
 */
function playSyncBeep(atCtxSec){

    const osc = deckAudioCtx.createOscillator();

    osc.type = TAP_CLICK_TYPE;
    osc.frequency.setValueAtTime(TAP_CLICK_HZ,atCtxSec);

    /*
    発振器は放っておくと「ピー」と鳴り続けるので、音量をすとんと落として
    「ピッ」に切り取ります。0にはできない決まりなので0.001まで落とします。
    この音専用の音量つまみを毎回作るのは、次のピッと取り合わないためです
    (js/metronome.js の createMetronomeBeep のコメントと同じ理由)。
    */
    const gain = deckAudioCtx.createGain();

    gain.gain.setValueAtTime(1.0,atCtxSec);
    gain.gain.exponentialRampToValueAtTime(0.001,atCtxSec + TAP_CLICK_SEC);

    osc.connect(gain);
    gain.connect(syncBeepGainNode);

    osc.start(atCtxSec);
    osc.stop(atCtxSec + TAP_CLICK_SEC + 0.02);

}

/**
 * ピッの見回りを止めます(予約済みの最大0.12秒ぶんは鳴り終わります)。
 */
function stopSyncMeasure(){

    if(!syncBeepTimerId){ return; }

    clearInterval(syncBeepTimerId);

    syncBeepTimerId = 0;

}

/**
 * 測定を途中で取りやめます。
 *
 * 値が出ていた時(前回の値・前に測った値)はその値の姿に、まだ何も
 * 無ければ最初の姿に戻します。
 *
 * @param {string} notice - 枠の下に出す知らせ(空なら出さない)
 */
function abortSyncMeasure(notice){

    stopSyncMeasure();

    syncMeasureTaps = [];

    syncState.latencyPhase = (syncState.latencyMs !== null) ? "done" : "idle";

    /*
    知らせは、最初の姿でも値の姿でも出します(v229)。

    ⚠️ v228までは「知らせは最初の姿の時だけ出せる。値が無い時にしか途中で
       止まることは無いので十分」としていましたが、**誤りでした。**
       「測り直す」の後は前の値があるので、途中で止まると値の姿に戻り、
       知らせが出ないまま前の値が表示されていました(竹弘の報告
       2026-10-04「測り直すと1回目が反映されない」)。
    */
    syncState.latencyNotice = notice;

    refreshSyncLatencyStep();

}

/**
 * 12回叩き終わった時に、遅延を計算して値の姿にします。
 */
function finishSyncMeasure(){

    stopSyncMeasure();

    const beatMs = 60000 / SYNC_LATENCY_BPM;

    /*
    最初のピッの時刻を、「音の時計」から「指の時計」へ直します
    (sampleSyncClockOffset() のコメント参照)。
    */
    const firstBeepMs = (syncBeepFirstSec - syncClockOffsetMaxSec) * 1000;

    // 5回目から12回目の8回を使います(ならしの4回を捨てる)
    const used = syncMeasureTaps.slice(SYNC_LATENCY_WARMUP);

    /*
    (v319・v320)答えを選ぶ範囲を、この端末の音の出口の見込みから決めます(findSyncLatencyWindow のコメント)。
    v318 までは決め打ちの -150〜450ms で、Bluetooth の遅れが大きい時に1拍(600ms)前へ回り込んでいました。
    */
    const answerRange = findSyncLatencyWindow(beatMs);

    const result = computeSyncLatency(used,firstBeepMs,beatMs,answerRange.minMs);

    syncState.latencyMs = result.latencyMs;
    syncState.latencySpreadMs = result.spreadMs;
    syncState.latencyFromSaved = false;
    syncState.latencyPhase = "done";
    syncState.latencyNotice = "";

    refreshSyncLatencyStep();

    /*
    実機で確かめられるよう、中身を🐛パネルへ出しておきます。
    「各タップのずれ」は、使った8回それぞれが何ms遅れていたかです。
    */
    console.log(
        "同期モード ② 遅延を測りました : " + result.latencyMs + "ms",
        "/ ばらつき ±" + result.spreadMs + "ms",
        "/ まとまり " + result.concentration.toFixed(2),
        "/ 各タップのずれ [" + result.eachMs.join(", ") + "]"
    );

    /*
    (v319)どの範囲から答えを選んだかも出します(ふつうのログ。消さなくてよい)。
    「見込み」と答えの差が、その人の叩き癖と画面が指を感じるまでの遅れです(竹弘は S26・XPERIA のスピーカーで +9〜+23ms)。
    差が数百ms あれば、見込みに入っていない Bluetooth の遅れです(v319 の実機:S26 + Bluetooth で 見込み 325 → 603ms)。
    */
    console.log("同期モード ② 答えを選んだ範囲 : " + answerRange.note);

}

/**
 * ② の答えを選ぶ範囲を決めます(v319 で作り、v320 で範囲の置き方を直した)。
 *
 * 【なぜ範囲が要るのか】(SYNC_LATENCY_WINDOW_MIN_MS のコメントと同じ)
 *
 *   ピッは0.6秒ごとに鳴るので、「62ms 遅れて叩いた」のと「662ms 遅れて(1つ前のピッに)叩いた」は、
 *   叩いた位置だけでは区別できません。どちらかを選ぶには、だいたいの遅れを別の所から知る必要があります。
 *
 * 【選び方 ―― v318 までの範囲を、音の出口の見込みの分だけ後ろへずらす(v320)】
 *
 *   Chrome は、音の出口がどれだけ遅れるかの見込みを2つ教えてくれます。
 *
 *       deckAudioCtx.baseLatency   … Chrome が音を用意しておく量(ゆとり。v315 からは約0.1秒)
 *       deckAudioCtx.outputLatency … そこからスピーカー・イヤホンに届くまで
 *
 *   ② で測る遅れは、スピーカーなら、ほぼ「この2つの合計 + 叩き癖」です(2026-12-06 のログと竹弘の実測 2026-12-12:
 *   S26 スピーカー 101 + 約220 = 約321 → 実測 330ms / XPERIA スピーカー 同じく約321 → 344ms)。
 *
 *   ⚠️ ただし Bluetooth の遅れは、**端末によって見込みに入ったり入らなかったりします**。
 *       XPERIA … Bluetooth にすると out が 約220 → 約380ms に増える(入る)
 *       S26    … Bluetooth でも out は 216〜224ms のまま(入らない)。測った値は 603ms(v319 の実機)
 *                (v320 の実機 2026-12-12:同じ S26 でも、Bluetooth の音の道が開き直された後〔音の出口が約0.2秒と
 *                 約0.5秒止まった直後〕に out が 216 → 456ms へ増えた = 同じ端末・同じ日でも、後から入ることがある。
 *                 下の範囲はどちらでも 603ms を選ぶ〔456 なら 見込み 557 → 407〜1007ms〕)
 *
 *   そこで、範囲は見込みを基準に「見込み − 150ms 〜 見込み + 450ms」にします。
 *   −150 と +450 は v318 までの決め打ちの範囲と同じ数です(SYNC_LATENCY_WINDOW_MIN_MS のコメント):
 *       −150ms … 早めに叩く癖の分
 *       +450ms … Chrome が見込みに入れていない Bluetooth の遅れの分(一般に0.1〜0.3秒。余裕を見て)
 *
 *       例 S26 + Bluetooth:見込み 325ms(Bluetooth が入っていない)→ 範囲 175〜775ms → 603ms・662ms を選ぶ
 *          S26 スピーカー :見込み 321ms → 範囲 171〜771ms → 330ms
 *          XPERIA + Bluetooth:見込み 481ms(入っている)→ 範囲 331〜931ms → 500ms 前後
 *
 *   (v319 は「見込みの前後 ±300ms」でした。S26 のように Bluetooth が見込みに入らない端末では、上の余裕が
 *    300ms しかなく、603ms は範囲 25〜625ms の上の端の 22ms 手前でたまたま通っただけでした)
 *
 * ⚠️ 見込みは「どちらの答えか」を選ぶためだけに使います。**値そのものは今までどおり指で測った値**です
 *    (見込みは機種によって数十ms ずれることがあり、叩き癖も入らないため。③と打ち消し合うのは指で測った値)。
 * ⚠️ outputLatency が無い・0 の端末では、見込みを 0 として、v318 までと同じ -150〜450ms を使います。
 * ⚠️ 見込みは測り終えた瞬間に1回だけ読みます(イヤホンをつなぎ替えると変わるため。測り直すとまた読む)。
 * ⚠️ それでも、見込みに入らない Bluetooth の遅れが 450ms を超える端末では、1拍前へ回り込みます
 *    (ピッが0.6秒ごとである限り、叩いた位置だけでは区別できない)。その時は値が前回より大きく変わったという
 *    知らせ(SYNC_LATENCY_PREV_WARN_MS)や、みんなで走った時のずれで気づくことになります。
 *
 * @param  {number} beatMs - ピッの間隔(ミリ秒)
 * @return {{minMs:number, expectMs:number|null, note:string}}
 *         minMs    … 範囲の下限(ここから1拍ぶんが範囲)
 *         expectMs … 音の出口の見込み(ミリ秒。読めなかった時は null)
 *         note     … 🐛 に出す説明の文字
 */
function findSyncLatencyWindow(beatMs){

    const expect = readSyncOutputExpectMs();

    if(expect === null){

        const minMs = SYNC_LATENCY_WINDOW_MIN_MS;

        return {
            minMs: minMs,
            expectMs: null,
            note: "音の出口の見込みが読めないので、決め打ちの " + minMs + "〜" + (minMs + beatMs) + "ms"
        };

    }

    // (v320)v318 までの範囲(-150〜450ms)を、見込みの分だけ後ろへずらします
    const minMs = expect.totalMs + SYNC_LATENCY_WINDOW_MIN_MS;

    return {
        minMs: minMs,
        expectMs: expect.totalMs,
        note: "音の出口の見込み " + expect.totalMs + "ms(base " + expect.baseMs + "・out " + expect.outMs + ")から " +
              SYNC_LATENCY_WINDOW_MIN_MS + "〜+" + (SYNC_LATENCY_WINDOW_MIN_MS + beatMs) + "ms → " +
              Math.round(minMs) + "〜" + Math.round(minMs + beatMs) + "ms"
    };

}

/**
 * 音の出口の見込み(baseLatency + outputLatency)をミリ秒で読みます(v319。findSyncLatencyWindow が使う)。
 *
 * baseLatency が無い端末では 0 として足します(outputLatency だけでも、どちらの答えかを選ぶには足りる)。
 *
 * @return {{baseMs:number, outMs:number, totalMs:number}|null} 読めない時(音の出口が無い・outputLatency が無い・0)は null
 */
function readSyncOutputExpectMs(){

    if(!deckAudioCtx){ return null; }

    const out = deckAudioCtx.outputLatency;

    if(typeof out !== "number" || !isFinite(out) || out <= 0){ return null; }

    const base = deckAudioCtx.baseLatency;

    const baseMs = (typeof base === "number" && isFinite(base) && base > 0) ? Math.round(base * 1000) : 0;
    const outMs = Math.round(out * 1000);

    return { baseMs: baseMs, outMs: outMs, totalMs: baseMs + outMs };

}

/**
 * 叩いた時刻の並びから、遅延(ミリ秒)を計算します。
 *
 * ⚠️ 画面にも音にも触らない「計算だけ」の関数にしてあります。
 *    sandbox の検証ページから、作った数字を入れて確かめられるように
 *    するためです(答えが分かっている数字で試せる)。
 *
 * 【やっていること】
 *
 * ① 叩いた時刻を、ピッの格子(0.6秒ごと)の上の位置に直す
 *
 *    「最初のピッから何ms後か」を1拍(600ms)で割った余りです。
 *    時計の針のように、600msで1周してまた0に戻ります。
 *
 * ② 8回の「平均の位置」を、時計の針の平均として求める
 *
 *    ふつうに足して割ると困ることがあります。たとえば 590ms と 10ms は
 *    時計の上ではすぐ隣(20ms違い)なのに、足して割ると 300ms という
 *    とんでもない位置になります。そこで、それぞれの位置を**時計の文字盤の
 *    上の点**だと考え、点の重心の向きを平均にします(円の平均)。
 *
 * ③ 平均を「ありえる範囲」(windowMinMs から1拍ぶん)の中に置き直す
 *
 *    (v319)範囲は findSyncLatencyWindow が音の出口の見込みから決めて渡します。
 *    渡さない時は、v318 までと同じ決め打ちの -150〜450ms(SYNC_LATENCY_WINDOW_MIN_MS のコメント)。
 *
 * ④ 平均からの1回ずつのずれで、最終的な値とばらつきを出す
 *
 * @param  {number[]} tapsMs        - 叩いた時刻(ミリ秒。performance.now() の物差し)
 * @param  {number}   firstBeepMs   - 最初のピッが鳴った時刻(同じ物差し)
 * @param  {number}   beatMs        - ピッの間隔(ミリ秒)
 * @param  {number}   [windowMinMs] - 答えを選ぶ範囲の下限(v319。省くと SYNC_LATENCY_WINDOW_MIN_MS)
 * @return {{latencyMs:number, spreadMs:number, concentration:number, eachMs:number[]}}
 *         latencyMs     … 遅延(整数)
 *         spreadMs      … ばらつき(標準偏差。整数)
 *         concentration … 位置のまとまり具合(1なら完全に揃っている、0ならバラバラ)
 *         eachMs        … 1回ずつの遅れ(整数。ログ用)
 */
function computeSyncLatency(tapsMs,firstBeepMs,beatMs,windowMinMs){

    /*
    typeof … 値の種類を文字で返す命令です。渡されなかった引数は undefined なので、"number" ではありません。
    isFinite … 数として使える値か(無限大や NaN ではないか)を確かめます。
    */
    const minMs = (typeof windowMinMs === "number" && isFinite(windowMinMs)) ? windowMinMs : SYNC_LATENCY_WINDOW_MIN_MS;

    const result = computeSyncTapPhase(tapsMs,firstBeepMs,beatMs,minMs);

    return {
        latencyMs: Math.round(result.phaseMs),
        spreadMs: Math.round(result.spreadMs),
        concentration: result.concentration,
        eachMs: result.eachMs.map(function(v){ return Math.round(v); })
    };

}

/**
 * 叩いた時刻の並びから、「格子のどこを叩いているか」を求めます(v225で
 * computeSyncLatency から切り出した、計算の本体)。
 *
 * ⚠️ **中身は v224 までと1文字も変えていません。** ②(Bluetooth遅延)と
 *    ③(みんなの時計合わせ)で、まったく同じ計算を使うために名前を付けて
 *    外に出しただけです。②の答えが変わらないことは、答えの分かる10通りの
 *    テスト(sandbox)で確かめてあります。
 *
 * 【やっていること】
 *
 * ① 叩いた時刻を、格子(periodMs ごと)の上の位置に直す(余り)
 * ② その位置の平均を、**時計の針の平均**として求める(円の平均)
 *    ふつうに足して割ると、590msと10msの平均が300msというとんでもない
 *    位置になります。それぞれを文字盤の上の点と考え、点の重心の向きを
 *    平均にします
 * ③ 平均を「ありえる範囲」(windowMinMs から1周ぶん)の中に置き直す
 * ④ 平均からの1回ずつのずれで、最終的な値とばらつきを出す
 *
 * @param  {number[]} tapsMs      - 叩いた時刻(ミリ秒)
 * @param  {number}   refMs       - 数え始めの時刻(この時刻を0とした位置で答えを返す)
 * @param  {number}   periodMs    - 格子の間隔(ミリ秒)
 * @param  {number}   windowMinMs - 答えが入る範囲の下限(ここから1周ぶん)
 * @return {{phaseMs:number, spreadMs:number, concentration:number, eachMs:number[]}}
 */
function computeSyncTapPhase(tapsMs,refMs,periodMs,windowMinMs){

    const beatMs = periodMs;

    // 余りを「必ず0以上」で求めます(JavaScript の % は負の数だと負を返すため)
    function wrapPositive(value,size){
        return ((value % size) + size) % size;
    }

    // 差を「-半周〜+半周」の範囲に直します
    function wrapHalf(value,size){
        return wrapPositive(value + size / 2,size) - size / 2;
    }

    // ① 格子の上の位置(0〜1周ぶん)
    const phases = tapsMs.map(function(t){
        return wrapPositive(t - refMs,beatMs);
    });

    // ② 円の平均。位置を角度に直して、cos と sin の合計の向きを見ます
    let sumCos = 0;
    let sumSin = 0;

    phases.forEach(function(p){

        const angle = 2 * Math.PI * p / beatMs;

        sumCos += Math.cos(angle);
        sumSin += Math.sin(angle);

    });

    /*
    Math.atan2(y,x) は「その向きの角度」を -π〜π で返します。
    それを1拍の長さに直すと、-300〜300ms の位置になります。
    */
    let center = Math.atan2(sumSin,sumCos) / (2 * Math.PI) * beatMs;

    /*
    まとまり具合。点がすべて同じ場所なら重心は円周上(1)、
    バラバラなら真ん中(0)に近づきます。
    */
    const concentration = phases.length > 0
        ? Math.sqrt(sumCos * sumCos + sumSin * sumSin) / phases.length
        : 0;

    // ③ ありえる範囲(②なら findSyncLatencyWindow が決めた範囲。v318 までは -150〜450ms)の中へ置き直します
    while(center < windowMinMs){ center += beatMs; }
    while(center >= windowMinMs + beatMs){ center -= beatMs; }

    // ④ 1回ずつ、平均からどれだけずれていたか(-300〜300ms)
    const deviations = phases.map(function(p){
        return wrapHalf(p - center,beatMs);
    });

    const meanDeviation = deviations.reduce(function(a,b){ return a + b; },0) /
                          Math.max(deviations.length,1);

    const variance = deviations.reduce(function(sum,d){
        return sum + (d - meanDeviation) * (d - meanDeviation);
    },0) / Math.max(deviations.length,1);

    return {
        phaseMs: center + meanDeviation,
        spreadMs: Math.sqrt(variance),
        concentration: concentration,
        eachMs: deviations.map(function(d){ return center + d; })
    };

}

/**
 * 「音の時計」と「指の時計」の対応を1回測って返します。
 *
 * 【2つの時計】
 *
 *     音の時計 … deckAudioCtx.currentTime(秒)。ピッはこの時計で予約します
 *     指の時計 … performance.now() / event.timeStamp(ミリ秒)。
 *                叩いた時刻はこの時計で分かります
 *
 * 2つは別々に進むので、比べるには「音の時計の◯秒は、指の時計の何秒か」
 * という対応が要ります。その差(音の時計 − 指の時計)を返します。
 *
 * 【なぜ「一番大きい値」を使うのか(noteSyncClockOffset)】
 *
 * 音の時計は、なめらかに進むのではなく、音をまとめて作るたびに
 * **数ミリ〜数十ミリ秒ずつ飛んで**進みます(その間は止まって見える)。
 * そのため測るたびに差が少しずつ違い、「飛んだ直後」がいちばん大きく
 * なります。いちばん大きい値を選べば、毎回「飛んだ直後」という同じ
 * 条件の値がそろいます。
 *
 * ⚠️⚠️ **段③で曲を鳴らす時も、必ず同じ測り方をすること。**
 *    遅延は「この物差しで測った遅れ」なので、物差しを変えると、
 *    その差のぶんだけずれます(同じ物差しで測って、同じ物差しで使う)。
 *
 * @return {number|null} 差(秒)。音の出口がまだ無ければ null
 */
function sampleSyncClockOffset(){

    if(!deckAudioCtx){ return null; }

    // 音の時計を先に読みます(逆にすると、間に待たされた分だけ差が小さく出ます)
    const ctxSec = deckAudioCtx.currentTime;
    const perfSec = performance.now() / 1000;

    return ctxSec - perfSec;

}

/**
 * 対応を測って、これまでで一番大きい値を覚えておきます。
 */
function noteSyncClockOffset(){

    const offset = sampleSyncClockOffset();

    if(offset !== null && offset > syncClockOffsetMaxSec){

        syncClockOffsetMaxSec = offset;

    }

}

/**
 * 「決定」ボタン。②をロックして、値を保存し、③を表示します。
 */
function decideSyncLatency(){

    if(syncState.latencyMs === null){ return; }

    syncState.latencyDecided = true;

    // 「途中で止まりました」などの知らせは、決定したら役目を終えます(v229)
    syncState.latencyNotice = "";

    refreshSyncLatencyStep();

    /*
    次回もこの値から始められるよう保存します(竹弘と合意)。

    前回の値をそのまま決定した時も書き直します。同じ値なので害は無く、
    「決定した値が保存されている」という形をいつも同じにしておけます。
    */
    saveSyncLatency(syncState.latencyMs);

    // 保存した値が、次に比べる「前回の値」になります(v223)
    syncState.latencyPrevMs = syncState.latencyMs;

    console.log("同期モード ② 遅延を決定しました :",syncState.latencyMs + "ms");

}

/**
 * 「測り直す」ボタン。ロックを外して、最初の姿に戻します。
 *
 * すぐにピッを鳴らさず、「レコードをタップして測りはじめる」から
 * やり直します。イヤホンをつなぎ直すなど、準備の時間が要ることが
 * あるためです。
 */
function redoSyncLatency(){

    // ③のカウントダウン中なら取りやめます(遅延が変わるので約束が崩れる。v224)
    cancelSyncCountdown("");

    stopSyncMeasure();

    syncMeasureTaps = [];

    syncState.latencyDecided = false;
    syncState.latencyPhase = "idle";
    syncState.latencyNotice = "";

    /*
    ③は②が決まるまで隠れるので、③の音(リードランナーのカチッ)が
    鳴っていたら止めます(v226)。

    v226から、リードランナーの音は③の「決定」まで鳴り続けます。止めないと、
    ③が隠れて止めるボタンが見えないまま、音だけが鳴り続けてしまいます
    (①の「再設定」で②のピッを止めているのと同じ考え方)。
    叩いている途中だった時は、叩いた分を捨てます(前に合わせた基準が
    あればその姿に、無ければ役割を選ぶ前の姿に戻します)。
    */
    stopSyncClockBeeps();

    if(syncState.clockPhase === "measuring"){

        syncClockTaps = [];

        syncState.clockPhase = (syncAnchorPerfMs !== null) ? "done" : "idle";

    }

    refreshSyncLatencyStep();

    console.log("同期モード ② 遅延を測り直します");

}

/**
 * 前回保存した遅延を読みます。
 *
 * @return {Promise<number|null>} 遅延(ミリ秒の整数)。無ければ null
 */
async function loadSyncLatency(){

    try{

        const saved = await idbGet(STORE_SETTINGS,SYNC_LATENCY_SETTING_KEY);

        if(typeof saved === "number" && isFinite(saved)){ return Math.round(saved); }

    }
    catch(error){

        console.error("同期モードの遅延の読み込みに失敗 :",error);

    }

    return null;

}

/**
 * 遅延を保存します。失敗しても画面は止めません(ログに残すだけ)。
 *
 * @param {number} latencyMs
 */
function saveSyncLatency(latencyMs){

    idbPut(STORE_SETTINGS,latencyMs,SYNC_LATENCY_SETTING_KEY).catch(function(error){

        console.error("同期モードの遅延の保存に失敗 :",error);

    });

}


// ==========================================================
// 5-2b. ③ みんなの拍を合わせる「音合わせ」(v225。v228で名前を変更)
// ==========================================================
/*
【なぜ要るのか ―― スマホの時計は信用できなかった】

v224までは「2台の時計は合っている」ことを前提にしていました。竹弘が
3台で測った時は最大0.022秒だったからです。ところが後日測り直すと:

    スマホ1 +0.103秒 / スマホ2 +0.147秒 → **2台の差 44ms**(1拍の1/8)

実機でもノリノリアシストの音がずれました。スマホの時計は電波の状況で
勝手に合わせ直されるので、**測った時刻の値でしかありません。**

【どうするか ―― 竹弘の案】

> 100BPMのメトロノーム音を走るみんなと聴き合わせて、ノリRun独自の
> 時計ないしタイマーを持つ

みんなで同じ音を聴いて、各自が**自分のスマホ**を叩く。その記録には

    スマホの時計のズレ + その人の癖 + 画面が指を感じる遅れ

が全部込みで入ります。②で測った遅延にも同じ「癖 + 画面の遅れ」が
入っているので、引き算すると**きれいに打ち消し合います。**

    送り出す時刻 ＝ 自分の基準 ＋ 拍の数 × 1拍 − 自分の遅延(②)

絶対時刻がどこにも出てきません。電波も要りません。

【⚠️⚠️ 聴き合わせる音は「マイピッチ ÷ 2」。固定85BPMにしてはいけない】

鳴っているのは全部同じ音なので、スマホには**「今叩いたのが何個目か」が
原理的に分かりません。** そのため基準は音1個ぶんずれて記録されることが
あります。その1個が**ちょうど2拍**なら、ずれても足は揃ったまま
(何拍目と呼ぶかが違うだけ＝右足/左足の違いと同じ)。半端だと端数が残り、
走っている間ずっとずれます。

    マイピッチ170 : 85BPM = 2.00拍 → 0ms      ← 竹弘の環境はたまたま安全
    マイピッチ180 : 85BPM = 2.12拍 → 39ms
    マイピッチ200 : 85BPM = 2.35拍 → 106ms

📘 図解: docs/sync-shared-beat.html
*/

/**
 * 聴き合わせる音の速さ(BPM)を返します。
 *
 * マイピッチが速い時は半分にします(叩きやすさのため)。半分なら音1個は
 * ちょうど2拍なので、基準が1個ずれても足は揃ったままです。
 * 遅いマイピッチで半分にすると間隔が空きすぎるので、そのまま使います
 * (その場合は音1個がちょうど1拍)。
 */
function getSyncSharedBpm(){

    return (syncState.pitch >= SYNC_CLOCK_HALF_LIMIT)
        ? syncState.pitch / 2
        : syncState.pitch;

}

/** 聴き合わせる音の間隔(ミリ秒)。 */
function getSyncSharedPeriodMs(){

    return 60000 / getSyncSharedBpm();

}

/**
 * 役割のボタン(🏃 音を出す / 👥 合わせる)が押された時(v226)。
 *
 * すぐには始めず、確認のポップを出します。竹弘の要望(2026-09-27):
 *
 *     「『音を出す』『合わせる』ボタンを押したら、ポップを出して、
 *       『イヤホンを外しましたか?準備はいいですか?』とワンクッション欲しい」
 *
 * ③はイヤホンを外し、リードランナーのスマホのスピーカーから出る音を
 * みんなで聴いて合わせます。イヤホンを付けたままだと、リードランナーは
 * 自分だけイヤホンで聴いてしまい、ほかの人は何も聞こえません。
 *
 * 【リードランナーは Bluetooth も切る(v228)】
 *
 * 竹弘の指摘(2026-10-04):「イヤホンを外すだけだとイヤホンから鳴って
 * しまう」。Bluetooth がつながっている間は、スマホはすべての音を
 * イヤホンへ送ります。耳から外しても、カチッは手の中のイヤホンから
 * 小さく鳴るだけで、みんなには聞こえません。
 *
 * ⚠️ **アプリから Bluetooth を切ったり、音の出口をスピーカーに切り替えたり
 *    することはできません。** Webアプリ(PWA)に許されていない操作です
 *    (Chrome の Android 版には、音の出口を選ぶ setSinkId がありません。
 *    Web Bluetooth も、イヤホンの音楽の接続には使えません)。
 *    だから人にお願いします:イヤホンをケースにしまう(多くのイヤホンは
 *    これで切れる)か、スマホの Bluetooth をオフにする。
 *
 * 合わせる人のスマホは音を出さないので、Bluetooth はつないだままで
 * 構いません。リードのカチッが耳に届くよう、耳から外すだけです。
 *
 * 「はい」で startSyncClockRole() に進みます。
 * ⚠️ 「はい」を押した瞬間も「人の操作の中」なので、音の出口を起こす
 *    (resumeDeckAudio)処理はそのまま効きます。
 *
 * @param {string} role - "lead"(音を出す) / "follow"(合わせる)
 */
function askSyncClockRole(role){

    if(syncState.clockDecided){ return; }

    if(role === "lead"){

        openSyncDialog({
            icon: "🔊",
            title: "Bluetoothイヤホンを<br>切りましたか?",
            message: SYNC_BLUETOOTH_OFF_TEXT,
            okText: "はい",
            cancelText: "まだ",
            onOk: function(){ startSyncClockRole(role); }
        });

        return;

    }

    openSyncDialog({
        icon: "👂",
        title: "イヤホンを耳から<br>外しましたか?",
        message: "リードランナーのカチッを耳で聴いて、<br>レコードを12回タップします",
        okText: "はい",
        cancelText: "まだ",
        onOk: function(){ startSyncClockRole(role); }
    });

}

/**
 * 役割を決めて、音合わせを始めます(ポップの「はい」から呼ばれます)。
 *
 * どちらの役割でも「12回叩く」のは同じです。違うのは**自分のスマホから
 * 音を出すかどうか**だけ。
 *
 * ⚠️ リードランナーも必ず叩きます。自分のスマホが鳴らしていても、
 *    「スピーカーから出た音が耳に届いて、指が動くまで」の時間は他の人と
 *    同じように入るためです。アプリが知っている「鳴らした時刻」を使うと、
 *    その分が抜けて、リードランナーだけずれます。
 *
 * @param {string} role - "lead"(音を出す) / "follow"(合わせる)
 */
function startSyncClockRole(role){

    if(syncState.clockDecided){ return; }

    // 音の出口を用意して、眠っていたら起こします(人の操作の中で)
    ensureDeckAudioGraph();
    resumeDeckAudio();

    stopSyncClockBeeps();

    syncState.clockRole = role;
    syncState.clockPhase = "measuring";
    syncState.clockNotice = "";

    syncClockTaps = [];

    if(role === "lead"){

        // カチッを鳴らし始めます(v228で startSyncLeadClicks に切り出し)
        if(!startSyncLeadClicks()){

            syncState.clockPhase = "idle";
            syncState.clockNotice = "⚠️ 音を出す準備ができませんでした。<br>もう一度押してください";

            refreshSyncClockStep();

            return;

        }

    }
    else{

        /*
        合わせる人になったら、リードとして鳴らしたリズムの位置は捨てます
        (v228)。このスマホはもうリードではないので、④の「もう一度カチッを
        鳴らす」も出しません。
        */
        syncLeadGridPerfMs = null;
        syncLeadGridPeriodMs = 0;

    }

    refreshSyncClockStep();

    console.log(
        "同期モード ③ 音合わせを始めます :",
        (role === "lead" ? "リードランナー(音を出す)" : "合わせる人"),
        "/ 聴き合わせる音 " + getSyncSharedBpm().toFixed(1) + "BPM",
        "(マイピッチ " + syncState.pitch + " の" +
        (syncState.pitch >= SYNC_CLOCK_HALF_LIMIT ? "半分 = 2拍ごと" : "まま = 1拍ごと") + ")"
    );

}

/**
 * リードランナーのカチッを鳴らし始めます(v228で startSyncClockRole から切り出し)。
 *
 * 呼ぶ場所は2つです。
 *
 *     ③の「音を出す」               … 音合わせを始める時
 *     ④の「🔊 もう一度カチッを鳴らす」 … ランプが合わない人のために鳴らし直す時
 *
 * どちらも**同じリズムの位置**に乗せて鳴らします(findSyncLeadFirstClickPerfMs)。
 *
 * @return {boolean} 鳴らし始められたか(音の出口が用意できなければ false)
 */
function startSyncLeadClicks(){

    // 音の出口を用意して、眠っていたら起こします(人の操作の中で呼ばれる)
    ensureDeckAudioGraph();
    resumeDeckAudio();

    if(!deckAudioCtx){ return false; }

    // 出口を休ませない信号が止まっていたら、ここで流し始めます(v232。ふつうは何もしない)
    startSyncKeepAwake();

    stopSyncClockBeeps();

    /*
    ③の音は「カチッ」です(v226。v225までは②と同じ「ピッ」)。

    竹弘の要望(2026-09-27):
        「メトロノーム音も電子音の『ピッ』だと外だと音が騒音に
          かき消される場合がある為、『カチッ』にしたいです」

    ②のBluetooth遅延は、イヤホンで聴くので「ピッ」のままです
    (竹弘の判断)。

    音源は①の定規・ノリノリアシストと同じ click.wav です。読み込みは
    js/metronome.js に任せます(同じファイルを2回読まないため)。
    すでに読み込み済みなら、この1行は何もしません。
    */
    loadMetronomeClick();

    if(!syncClockGainNode){

        syncClockGainNode = deckAudioCtx.createGain();

        // 大きさはノリノリアシストのカチッと同じにします
        syncClockGainNode.gain.value = METRONOME_GAIN_CLICK;

        syncClockGainNode.connect(deckAudioCtx.destination);

    }

    /*
    ⚠️ 読み込めなかった時の保険に「ピッ」も使えるようにしておきます
       (playSyncClockClick のコメント)。
    */
    if(!syncBeepGainNode){

        syncBeepGainNode = deckAudioCtx.createGain();
        syncBeepGainNode.gain.value = METRONOME_GAIN_BEEP;
        syncBeepGainNode.connect(deckAudioCtx.destination);

    }

    // 音の時計と指の時計の対応は、鳴らすたびに測り直します(scheduleSyncClockBeeps)
    syncLeadOffsetMaxSec = -Infinity;

    syncClockBeepNextPerfMs = findSyncLeadFirstClickPerfMs();
    syncClockBeepEndSec = deckAudioCtx.currentTime + SYNC_CLOCK_LEAD_SEC + SYNC_CLOCK_MAX_SEC;

    syncClockBeepTimerId = setInterval(scheduleSyncClockBeeps,SYNC_TEMPO_TIMER_MS);

    scheduleSyncClockBeeps();

    return true;

}

/**
 * リードランナーの最初のカチッを、いつ鳴らすかを決めます(v228)。
 *
 * 「音を出す」を押してから SYNC_CLOCK_LEAD_SEC(1秒)たった後で:
 *
 *     初めて鳴らす時 … ちょうど1秒後。その瞬間を「リズムの位置」として覚える
 *     2回目から      … 覚えたリズムの位置の続きで、1秒後以降の最初の瞬間
 *                      (1秒〜1秒+音1個のあいだ)
 *
 * ピッチを変えて音の間隔が変わった時は、覚えた位置は使えないので、
 * 初めての時と同じく新しく作ります。
 *
 * ⚠️ 指の時計(performance.now)で数えます。スマホの時計(Date.now)は
 *    合わせ直されると飛ぶことがあるためです(v227の作りをやめた理由。
 *    syncLeadGridPerfMs のコメント)。
 *
 * @return {number} 最初のカチッを鳴らす瞬間(performance.now の物差し)
 */
function findSyncLeadFirstClickPerfMs(){

    const periodMs = getSyncSharedPeriodMs();

    const earliestPerfMs = performance.now() + SYNC_CLOCK_LEAD_SEC * 1000;

    if(syncLeadGridPerfMs !== null && Math.abs(syncLeadGridPeriodMs - periodMs) < 0.001){

        /*
        覚えた位置から、音の間隔ごとに数えて、1秒後以降で最初のもの。
        Math.ceil は切り上げ(「何個ぶん進めば1秒後を追い越すか」)です。
        */
        const steps = Math.ceil((earliestPerfMs - syncLeadGridPerfMs) / periodMs);

        return syncLeadGridPerfMs + steps * periodMs;

    }

    syncLeadGridPerfMs = earliestPerfMs;
    syncLeadGridPeriodMs = periodMs;

    return earliestPerfMs;

}

/**
 * リードランナーのスマホが、少し先までの「みんなに聴かせる音」を予約します。
 *
 * ⚠️ 🔇消音中でも鳴らします。竹弘が自分で「音を出す」と決めて押した音で、
 *    みんなに聴こえなければ意味がないためです(②のピッと同じ考え方)。
 *
 * ⚠️ v226から、リードランナーが12回叩き終わっても止めません。止めるのは
 *    「決定」「合わせ直す」「✕」、または3分たった時(SYNC_CLOCK_MAX_SEC)です。
 *    v228の「もう一度カチッを鳴らす」は、もう一度押す・時刻ボタン・✕・3分で止めます。
 */
function scheduleSyncClockBeeps(){

    if(!deckAudioCtx){ return; }

    /*
    音の時計と指の時計の対応を、見回りのたびに測って、いちばん大きい値を
    使います(v228。syncLeadOffsetMaxSec のコメント)。
    */
    const offsetSec = sampleSyncClockOffset();

    if(offsetSec !== null && offsetSec > syncLeadOffsetMaxSec){ syncLeadOffsetMaxSec = offsetSec; }

    // 次のカチッの瞬間を、音の時計に直します(指の時計の秒 + 対応)
    const toCtxSec = function(perfMs){ return perfMs / 1000 + syncLeadOffsetMaxSec; };

    /*
    止め忘れの保険(3分)。

    叩いている途中なら、叩いた分を捨てて最初の姿に戻し、もう一度
    押してもらいます(②で途中で止まった時と同じ)。叩き終わっていれば、
    基準はもう出ているので、音だけ止めてそのことを知らせます。
    */
    if(toCtxSec(syncClockBeepNextPerfMs) >= syncClockBeepEndSec){

        stopSyncClockBeeps();

        if(syncState.clockPhase === "measuring"){

            syncClockTaps = [];

            syncState.clockPhase = "idle";
            syncState.clockNotice = "途中で止まりました。<br>もう一度「音を出す」を押してください";

        }
        else if(syncState.clockDecided){

            // ④の「もう一度カチッを鳴らす」で鳴らしていた時(v228)
            syncState.replayNotice = "🔇 " + (SYNC_CLOCK_MAX_SEC / 60) + "分たったので、カチッを止めました";

        }
        else{

            syncState.clockNotice = "🔇 " + (SYNC_CLOCK_MAX_SEC / 60) + "分たったので、音を止めました";

        }

        refreshSyncClockStep();

        console.log("同期モード ③ 音を" + SYNC_CLOCK_MAX_SEC + "秒鳴らし続けたので止めました");

        return;

    }

    const nowCtxSec = deckAudioCtx.currentTime;

    const horizon = nowCtxSec + SYNC_TEMPO_LOOKAHEAD_SEC;

    const periodMs = getSyncSharedPeriodMs();

    while(toCtxSec(syncClockBeepNextPerfMs) < horizon && toCtxSec(syncClockBeepNextPerfMs) < syncClockBeepEndSec){

        const atCtxSec = toCtxSec(syncClockBeepNextPerfMs);

        if(atCtxSec >= nowCtxSec){
            playSyncClockClick(atCtxSec);
        }

        syncClockBeepNextPerfMs += periodMs;

    }

}

/**
 * ③の「カチッ」を1つ予約します(v226)。
 *
 * ①の定規の playSyncTempoClick() と同じ鳴らし方ですが、2つだけ違います。
 *
 *   ・🔇消音中でも鳴らします(scheduleSyncClockBeeps のコメント)。
 *     定規の方は触っただけで鳴り出す音なので、消音を守っています
 *   ・click.wav がまだ読めていない時は、代わりに「ピッ」を鳴らします。
 *     定規の方は1拍くらい抜けても困りませんが、こちらは**音が無いと
 *     みんなが叩けません。** 万一読み込みに失敗しても、音合わせだけは
 *     できるようにしておきます(ふつうは起動時に読み終わっています)
 *
 * start() の2つ目の数字で、click.wav の頭の無音(約190ms)を読み飛ばします
 * (METRONOME_CLICK_OFFSET_SEC。js/metronome.js)。読み飛ばさないと、
 * 予約した時刻より190ms遅れて聞こえます。
 *
 * ⚠️ 読み飛ばした後の「カチッ」の立ち上がりは、予約した時刻から4ms足らず
 *    です。みんなが同じ1台の音を聴いて叩くので、この4msは全員に同じだけ
 *    入り、基準の揃い方には影響しません。
 *
 * @param {number} atCtxSec - いつ鳴らすか(deckAudioCtx の時計で何秒か)
 */
function playSyncClockClick(atCtxSec){

    if(!metronomeClickBuffer || !syncClockGainNode){

        playSyncBeep(atCtxSec);

        return;

    }

    const source = deckAudioCtx.createBufferSource();

    source.buffer = metronomeClickBuffer;

    source.connect(syncClockGainNode);

    source.start(atCtxSec,METRONOME_CLICK_OFFSET_SEC);

}

/** みんなに聴かせる音を止めます。 */
function stopSyncClockBeeps(){

    if(!syncClockBeepTimerId){ return; }

    clearInterval(syncClockBeepTimerId);

    syncClockBeepTimerId = 0;

}

/**
 * ③のターンテーブルが叩かれた時の処理です。
 *
 * ②と違い、**この画面では自分のスマホの音は基準にしません。**
 * 基準になるのは、みんなで聴いている空気の音です。アプリは叩いた時刻だけを
 * 記録し、その並びから「格子がどこを通っているか」を割り出します。
 *
 * @param {PointerEvent} event
 */
function handleSyncClockPad(event){

    // 盤(プラッター)の上を押した時だけ反応します(v226。②と同じ)
    if(!isSyncPlatterHit(event)){

        // 叩いている最中なら、盤の外は数えないことを一言知らせます(v229。②と同じ)
        if(syncState.clockPhase === "measuring" && !syncState.clockDecided){

            syncState.clockNotice = "⚠️ 盤(丸いレコード)の上をタップしてください<br>" +
                                    "盤の外は数えません";

            refreshSyncClockStep();

        }

        return;

    }

    if(syncState.clockDecided){ return; }

    if(syncState.clockPhase !== "measuring"){

        /*
        役割を選ぶ前に叩かれた時は、何をすればよいかだけ伝えます。

        ⚠️ 値が出た後(done)は何もしません(v226)。v226からは done の姿でも
           知らせの欄を「音を止めました」に使うので、ここで上書きすると
           その知らせが消えてしまいます。
        */
        if(syncState.clockPhase === "idle"){

            syncState.clockNotice = "先に、上のどちらかのボタンを押してください";

            refreshSyncClockStep();

        }

        return;

    }

    const tappedMs = event.timeStamp;

    const last = syncClockTaps[syncClockTaps.length - 1];

    if(last !== undefined && tappedMs - last < SYNC_LATENCY_DEBOUNCE_MS){ return; }

    syncClockTaps.push(tappedMs);

    // 盤の上を叩けたので、「盤の外」の一言は消します(v229)
    syncState.clockNotice = "";

    flashSyncDeck(syncClockPadEl,syncClockSamplerEls,syncClockTaps.length);

    if(syncClockTaps.length >= SYNC_CLOCK_TAPS){

        finishSyncClockMeasure();

        return;

    }

    refreshSyncClockStep();

}

/**
 * 12回叩き終わった時に、みんなの基準を割り出します。
 *
 * 【何を答えにしているか】
 *
 * 叩いた時刻を、聴き合わせた音の間隔で折り返して平均します(円の平均)。
 * その結果は「5回目の叩きから見て、格子がどれだけずれた所を通っているか」
 * なので、5回目の時刻に足せば**格子が通る瞬間の1つ**が分かります。
 * その瞬間を基準として覚えておきます。
 *
 * ⚠️ 覚えるのは performance.now() の物差し(ページを開いてからのミリ秒)
 *    です。**スマホの時計(Date.now)は使いません。** あちらは電波で
 *    勝手に直されることがあり、直された瞬間に基準が飛ぶためです。
 *
 * ⚠️⚠️ **ここでは音を止めません**(v226)。v225まではここで止めていて、
 *    リードランナーが先に叩き終わると、まだ叩いている人の音が消えて
 *    しまいました(竹弘の実機報告)。音は「決定」で止めます
 *    (decideSyncClock)。
 */
function finishSyncClockMeasure(){

    const periodMs = getSyncSharedPeriodMs();

    // 5回目から12回目の8回を使います(1〜4回目はならし。②と同じ)
    const used = syncClockTaps.slice(SYNC_CLOCK_WARMUP);

    /*
    答えが入る範囲を「-半周〜+半周」にしています。基準にする5回目の叩き
    そのものが格子の近くにあるので、答えは0の近くに出ます。
    */
    const result = computeSyncTapPhase(used,used[0],periodMs,-periodMs / 2);

    syncAnchorPerfMs = used[0] + result.phaseMs;

    // 叩いた元の位置を残し、早める/遅らせるの量は0から(v229)
    syncAnchorTapPerfMs = syncAnchorPerfMs;
    syncAnchorNudgeMs = 0;
    syncAnchorPeriodMs = periodMs;
    syncAnchorTakenAtMs = Date.now();

    /*
    基準を決めた時の「スマホの時計 − 指の時計」を控えておきます(v227)。
    あとで同じ差を測り直し、開いていたら「スマホが眠った」などで基準が
    狂ったと分かります(SYNC_SHARED_DRIFT_WARN_MS のコメント)。
    */
    syncAnchorWallOffsetMs = Date.now() - performance.now();

    syncDriftLogged = false;

    syncState.clockSpreadMs = Math.round(result.spreadMs);
    syncState.clockPhase = "done";
    syncState.clockNotice = "";

    refreshSyncClockStep();

    console.log(
        "同期モード ③ みんなの拍を合わせました :",
        "ばらつき ±" + syncState.clockSpreadMs + "ms",
        "/ まとまり " + result.concentration.toFixed(2),
        "/ 音の間隔 " + periodMs.toFixed(1) + "ms",
        "/ 1拍 " + (60000 / syncState.pitch).toFixed(1) + "ms",
        "/ 音1個 = " + (periodMs / (60000 / syncState.pitch)).toFixed(2) + "拍"
    );

}

/**
 * 「決定」ボタン。③をロックして、④(曲開始時刻)を表示します。
 *
 * リードランナーの音は、ここで止めます(v226。叩き終わった時には
 * 止めない。finishSyncClockMeasure のコメント)。
 *
 * 決めた後に、イヤホンを付け直すよう確認のポップを出します(v226)。
 * 竹弘の要望(2026-09-27):
 *
 *     「『決定』ボタンを押したら、ポップを出して、
 *       『イヤホンを装着してください。』とワンクッション欲しい」
 *
 * ③の間はイヤホンを外しているので、付け忘れたまま④の時刻ボタンを
 * 押すと、スタートした曲がスピーカーから鳴ってしまいます。
 */
function decideSyncClock(){

    if(syncAnchorPerfMs === null){ return; }

    stopSyncClockBeeps();

    syncState.clockDecided = true;

    // 「音を止めました」などの知らせは、決定したら役目を終えます
    syncState.clockNotice = "";

    refreshSyncClockStep();

    openSyncEarphoneDialog("付けたら、④で開始時刻を選びます");

    console.log("同期モード ③ 基準を決定しました");

}

/**
 * 「イヤホンを装着してください。」のポップを出します(v226。v228で切り出し)。
 *
 * ③の「決定」の後と、④の「カチッを止める」の後に出します。
 *
 * リードランナーには「Bluetoothをつなぎ直して」を添えます(v228)。
 * リードはカチッをスピーカーから鳴らすために Bluetooth を切っているので
 * (askSyncClockRole のコメント)、付けるだけでは音がイヤホンに戻りません。
 *
 * @param {string} afterText - 2行目に添える「次にすること」
 */
function openSyncEarphoneDialog(afterText){

    const isLead = isSyncLeadPhone();

    openSyncDialog({
        icon: "🎧",
        title: "イヤホンを装着してください。",
        message: isLead
            ? "Bluetoothをつなぎ直してから<br>付けてください。<br>" + afterText
            : afterText,
        okText: "装着しました",
        cancelText: "",
        onOk: null
    });

}

/**
 * このスマホがリードランナーか(v228)。
 *
 * リードとしてカチッを鳴らしたリズムの位置を覚えていて、しかも今の
 * ピッチの音の間隔と同じなら、リードです(syncLeadGridPerfMs のコメント)。
 * 画面を開き直すと役割のボタンの選択(clockRole)は消えますが、こちらは
 * 残るので、走っている途中で開き直してもリードだと分かります。
 */
function isSyncLeadPhone(){

    return syncLeadGridPerfMs !== null &&
           Math.abs(syncLeadGridPeriodMs - getSyncSharedPeriodMs()) < 0.001;

}

/**
 * 「合わせ直す」ボタン。基準を捨てて、役割を選ぶ所からやり直します。
 *
 * メンバーが入れ替わった時・長く走って気になった時に押してもらいます
 * (アプリにはメンバーが同じかどうか分からないので、人が判断します)。
 */
function redoSyncClock(){

    cancelSyncCountdown("");

    stopSyncClockBeeps();

    syncClockTaps = [];

    syncAnchorPerfMs = null;
    syncAnchorPeriodMs = 0;
    syncAnchorTakenAtMs = 0;

    // 叩いた元の位置と、早める/遅らせるの量も捨てます(v229)
    syncAnchorTapPerfMs = null;
    syncAnchorNudgeMs = 0;

    // 基準が無いと拍合わせ画面は使えないので、開いていたら閉じます(v229)
    closeSyncBeatScreen();

    // 「眠ったか」の点検の控えも捨てます(v227)
    syncAnchorWallOffsetMs = 0;
    syncDriftLogged = false;

    /*
    ⚠️ リードとして鳴らしたリズムの位置(syncLeadGridPerfMs)は**捨てません**
       (v228)。リードが合わせ直す時も、同じ位置でカチッを鳴らせば、
       ほかの人の基準がそのまま使えるためです。
    */

    syncState.clockRole = "";
    syncState.clockPhase = "idle";
    syncState.clockDecided = false;
    syncState.clockSpreadMs = null;
    syncState.clockNotice = "";

    refreshSyncClockStep();

    console.log("同期モード ③ 基準を合わせ直します");

}

/**
 * 基準を合わせてから、どれくらい経ったかの文を作ります。
 *
 * ⚠️ v227から**時刻(20:10など)は出しません。** v226までは「00:21:30 に
 *    合わせ済み」と出していましたが、これは各自が叩き終えた時刻なので、
 *    2台で14秒も違って見えました(竹弘の実機ログ:00:21:30 と 00:21:44)。
 *    時刻が食い違って見えると「合っていない」と誤解されるので、経った
 *    時間だけにしました。
 *
 * @return {string} 例:「30分前に合わせました」
 */
function buildSyncAnchorAgeText(){

    if(syncAnchorPerfMs === null){ return "まだ合わせていません"; }

    const minutes = Math.floor((Date.now() - syncAnchorTakenAtMs) / 60000);

    const ago = (minutes < 1) ? "たった今"
              : (minutes < 60) ? (minutes + "分前に")
              : (Math.floor(minutes / 60) + "時間" + (minutes % 60) + "分前に");

    return ago + "合わせました";

}

/**
 * スマホの時計と指の時計の差が、基準を決めた時からどれだけ動いたか(ms)。v227。
 *
 * ふつうは2つの時計は一緒に進むので、ほぼ0のままです。開いていたら、
 * 「スマホが眠って指の時計が止まった」か「スマホの時計が合わせ直された」
 * かのどちらかです(SYNC_SHARED_DRIFT_WARN_MS のコメント)。
 *
 * @return {number} 動いた量(ms)。基準が無ければ 0
 */
function getSyncAnchorDriftMs(){

    if(syncAnchorPerfMs === null){ return 0; }

    return (Date.now() - performance.now()) - syncAnchorWallOffsetMs;

}

/**
 * スマホが深く眠って指の時計(performance.now)が止まっていたら、その分だけ
 * みんなの基準を直します(v242。SYNC_SHARED_DRIFT_WARN_MS の【v242】)。
 *
 * 【なぜ直せるのか】
 *
 *     スマホの時計 − 指の時計 … ふつうは一定。指の時計が止まっていた間だけ増える
 *     増えた分(getSyncAnchorDriftMs)= 指の時計が止まっていた時間
 *
 * 基準(みんなの拍が来た瞬間)は指の時計の物差しで持っているので、指の時計が
 * D ms 止まると、本当の拍より D ms 先を指すようになります。だから基準を D ms
 * 手前へ戻せば、本当の拍に戻ります。2台がそれぞれ自分の D で直すので、2台の
 * スマホの時計がずれていても関係ありません(それぞれのスマホの中の差しか使わない)。
 *
 * 一緒に動かすもの:
 *     syncAnchorTapPerfMs … ③で叩いて求めた元の基準(早める/遅らせるの起点)
 *     syncLeadGridPerfMs  … リードのカチッのリズムの位置
 *     syncAnchorWallOffsetMs … 差の基準。直した後は差が0に戻る
 *
 *     呼ぶ所 … 同期モードの画面を開いた時 / 時刻ボタンでスタートする時 /
 *              拍合わせ画面で光らせ始める時 / 一時停止から再開して合わせ直す時(5-5)
 *
 * @param  {string} why - 🐛パネルに出す場面
 * @return {number} 直した量(ms)。直さなかった時は 0
 */
function fixSyncAnchorAfterSleep(why){

    if(syncAnchorPerfMs === null){ return 0; }

    const driftMs = getSyncAnchorDriftMs();

    // プラスに境目を超えた時だけ(眠って指の時計が止まった時)。マイナスは直さない
    if(driftMs <= SYNC_SHARED_DRIFT_WARN_MS){ return 0; }

    syncAnchorPerfMs -= driftMs;

    if(syncAnchorTapPerfMs !== null){ syncAnchorTapPerfMs -= driftMs; }

    if(syncLeadGridPerfMs !== null){ syncLeadGridPerfMs -= driftMs; }

    syncAnchorWallOffsetMs += driftMs;

    // 次にまた眠った時も、知らせを1回出せるように
    syncDriftLogged = false;

    // 【開発用調査ログ】(v242)眠った分を直したことを、実機のログで確かめるため
    console.log(
        "同期モード : スマホが眠って指の時計が " + (driftMs / 1000).toFixed(1) + "秒 止まっていたので、" +
        "みんなの基準をその分戻しました(" + why + ")"
    );

    return driftMs;

}

/**
 * スマホが眠るなどして、拍がずれたおそれがあるか(v227)。
 *
 * 初めて境目を超えた時に、🐛パネルへ1回だけ記録します
 * (毎秒の見回りから呼ばれるので、毎回出すと流れてしまうため)。
 */
function isSyncAnchorDrifted(){

    const driftMs = getSyncAnchorDriftMs();

    const drifted = Math.abs(driftMs) > SYNC_SHARED_DRIFT_WARN_MS;

    if(drifted && !syncDriftLogged){

        syncDriftLogged = true;

        console.warn(
            "同期モード ③ 拍がずれたおそれがあります :",
            "スマホの時計と指の時計の差が " + formatSyncSignedMs(driftMs) + " 動きました",
            "(スマホが眠った / 時計が合わせ直された)"
        );

    }

    return drifted;

}

/**
 * 基準が古くなっていないか(そろそろ合わせ直した方がよいか)。
 *
 * スマホの内部の時計も、長い時間がたつと少しずつ流れます。どれくらいで
 * 気になるかは実測で決めるつもりですが、まずは2時間を目安にしています。
 */
function isSyncAnchorStale(){

    if(syncAnchorPerfMs === null){ return false; }

    return (Date.now() - syncAnchorTakenAtMs) > SYNC_CLOCK_STALE_MS;

}

/**
 * ③ の見た目を、今の状態に合わせて書き換えます。
 */
function refreshSyncClockStep(){

    if(!syncStepClockEl){ return; }

    // ②が決まるまで③は見せません
    const visible = syncState.pitchDecided && syncState.latencyDecided;

    syncStepClockEl.style.display = visible ? "" : "none";

    const phase = syncState.clockPhase;
    const decided = syncState.clockDecided;

    /*
    いま、このスマホがみんなに聴かせる音を鳴らしているか(v226)。
    リードランナーは、叩き終わった後(done)も「決定」まで鳴らし続けます。
    */
    const playing = (syncClockBeepTimerId !== 0);

    syncStepClockEl.classList.toggle("sync-step-locked",decided);

    if(syncClockPadEl){

        syncClockPadEl.dataset.phase = phase;

        /*
        音が鳴っている間は、値が出た後でもレコードを回し、アームを
        降ろしたままにします(CSS の .sync-deck[data-playing="1"])。
        */
        syncClockPadEl.dataset.playing = playing ? "1" : "0";

        if(phase !== "measuring"){
            syncClockPadEl.classList.remove("sync-deck-hit");
        }

    }

    // ---- 役割のボタン ----
    /*
    選んだ方を塗りつぶし、選んでいない方を白にします。決定した後は
    どちらも押せません(灰色のロックの中にあるため)。
    */
    if(syncRoleLeadBtn){
        syncRoleLeadBtn.classList.toggle("sync-btn-primary",syncState.clockRole !== "follow");
    }

    if(syncRoleFollowBtn){
        syncRoleFollowBtn.classList.toggle("sync-btn-primary",syncState.clockRole === "follow");
    }

    // ---- ラベルと説明 ----

    let big = "";
    let small = "";
    let caption = "";
    let sub = "";

    if(phase === "idle"){

        big = "▶";
        small = "タップ";

        caption = "👆 役割を選んでから、音に合わせてタップ";

        sub = syncState.clockNotice ||
              ("リードランナーは1人だけ。<br>" +
               "聴き合わせる音は " + getSyncSharedBpm().toFixed(0) + "BPM です");

    }
    else if(phase === "measuring"){

        big = String(syncClockTaps.length);
        small = "/ " + SYNC_CLOCK_TAPS;

        caption = (syncState.clockRole === "lead")
            ? "🔊 鳴らしています。みんなでタップ"
            : "👂 聴こえる音に合わせてタップ";

        // 盤の外を叩いた時の一言があれば、そちらを出します(v229)
        sub = syncState.clockNotice ||
              ("音を待たずに、リズムに乗って叩いてください<br>" +
               "画面は見ずに、耳だけで合わせましょう");

    }
    else{

        big = "✓";
        small = "OK";

        caption = "みんなの拍を合わせました";

        /*
        リードランナーの音がまだ鳴っている時は、そのことを2行目に
        添えます(v226)。ほかの人がまだ叩いているので、ここで止めずに
        「決定」まで鳴らし続けるためです。
        決定した後に鳴っているのは、④の「もう一度カチッを鳴らす」です(v228)。
        音を止めた知らせ(3分の保険)があれば、そちらを出します。
        */
        if(playing && decided){
            caption += "<br>🔊 もう一度鳴らしています(④で止められます)";
        }
        else if(playing){
            caption += "<br>🔊 「決定」まで鳴らし続けます";
        }
        else if(syncState.clockNotice){
            caption += "<br>" + syncState.clockNotice;
        }

        if(syncState.clockSpreadMs === null && isSyncAnchorDrifted()){

            /*
            前の基準が残っているが、その後スマホが眠るなどして狂ったおそれが
            ある時(v227。SYNC_SHARED_DRIFT_WARN_MS のコメント)。
            このまま使うと、拍が合わないまま走り出してしまいます。
            */
            sub = "⚠️ スマホが眠った等で、<br>" +
                  "拍がずれたおそれがあります。<br>" +
                  "「合わせ直す」を押してください";

        }
        else if(syncState.clockSpreadMs === null){

            // 前に合わせた基準が残っている状態(画面を開き直した時)
            sub = buildSyncAnchorAgeText() + "<br>" +
                  "メンバーが同じなら、このまま使えます";

        }
        else if(syncState.clockSpreadMs > SYNC_CLOCK_SPREAD_WARN_MS){

            sub = "⚠️ ばらつき ±" + syncState.clockSpreadMs + "ms(大きめです)<br>" +
                  "もう一度合わせると、正確になります";

        }
        else{

            sub = "✓ ばらつき ±" + syncState.clockSpreadMs + "ms<br>" +
                  "きれいに叩けています";

        }

    }

    if(syncClockBigEl){ syncClockBigEl.textContent = big; }
    if(syncClockSmallEl){ syncClockSmallEl.textContent = small; }
    if(syncClockCaptionEl){ syncClockCaptionEl.innerHTML = caption; }
    if(syncClockSubEl){ syncClockSubEl.innerHTML = sub; }

    // ---- モニタ ----

    if(syncClockMonBpmEl){
        syncClockMonBpmEl.textContent = "BPM" + getSyncSharedBpm().toFixed(0);
    }

    if(syncClockMonStatusEl){

        /*
        「▶ PLAY」は、叩き終わった後も音を鳴らし続けている間です(v226。
        リードランナーだけ)。
        */
        syncClockMonStatusEl.textContent = decided ? "SET ✓"
            : (phase === "measuring") ? "● SYNC"
            : (phase === "done" && playing) ? "▶ PLAY"
            : (phase === "done") ? "DONE"
            : "READY";

    }

    if(syncClockMonBigEl){

        syncClockMonBigEl.textContent = (phase === "measuring")
            ? ((syncClockTaps.length < 10 ? "0" : "") + syncClockTaps.length + "/" + SYNC_CLOCK_TAPS)
            : (phase === "done") ? "ANCHOR" : "00/" + SYNC_CLOCK_TAPS;

    }

    if(syncClockMonSubEl){

        syncClockMonSubEl.textContent = (phase === "measuring")
            ? ((syncClockTaps.length < SYNC_CLOCK_WARMUP) ? "WARM-UP" : "MEASURE")
            : (phase === "done")
                ? (syncState.clockSpreadMs === null ? "MEMORY" : "±" + syncState.clockSpreadMs + "ms")
                : "SELECT ROLE";

    }

    // ---- ランプ ----

    const lit = (phase === "measuring") ? syncClockTaps.length
              : (phase === "done" && syncState.clockSpreadMs !== null) ? SYNC_CLOCK_TAPS
              : 0;

    syncClockDotEls.forEach(function(dot,index){
        dot.classList.toggle("sync-dot-on",index < lit);
    });

    // ---- ボタン ----

    if(syncClockDecideBtn){
        syncClockDecideBtn.disabled = decided || phase !== "done";
    }

    if(syncClockRedoBtn){
        syncClockRedoBtn.disabled = (!decided && phase === "idle" && syncAnchorPerfMs === null);
    }

    if(syncClockGuideEl){

        let guide = "";

        if(decided){
            guide = isSyncAnchorStale()
                ? "⚠️ 合わせてから時間がたちました。<br>気になる時は「合わせ直す」"
                : "メンバーが変わったら「合わせ直す」";
        }
        else if(phase === "idle"){
            guide = "リードランナーは「音を出す」、<br>それ以外の人は「合わせる」";
        }
        else if(phase === "measuring"){

            /*
            v226から、リードランナーの音は12回叩いても止まりません。
            「自動で止まります」と書くと音まで止まると思われるので、
            リードランナーには音のことを分けて伝えます。
            */
            guide = (syncState.clockRole === "lead")
                ? SYNC_CLOCK_TAPS + "回叩くと、数えるのが止まります<br>(音は「決定」まで鳴り続けます)"
                : SYNC_CLOCK_TAPS + "回叩くと、自動で止まります";

        }
        else if(playing){
            guide = "全員が叩き終わってから<br>「決定」を押すと、音が止まります";
        }
        else{
            guide = "この基準でよければ<br>「決定」を押してください";
        }

        syncClockGuideEl.innerHTML = guide;

    }

    // ④ は③が決まってから
    refreshSyncStartStep();

}

/**
 * 叩いた手ごたえ(レコードの沈み + サンプラーの光)を出します。
 *
 * ②と③の両方で使うので、1か所にまとめました(v225)。
 *
 * @param {HTMLElement}   padEl      - ターンテーブル
 * @param {NodeList}      samplerEls - そのターンテーブルのサンプラー4つ
 * @param {number}        tapCount   - 何回目の叩きか(1から)
 */
function flashSyncDeck(padEl,samplerEls,tapCount){

    if(padEl){

        padEl.classList.remove("sync-deck-hit");

        void padEl.offsetWidth;

        padEl.classList.add("sync-deck-hit");

    }

    if(samplerEls && samplerEls.length > 0){

        const pad = samplerEls[(tapCount - 1) % samplerEls.length];

        pad.classList.remove("sync-sampler-hit");

        void pad.offsetWidth;

        pad.classList.add("sync-sampler-hit");

    }

}


// ==========================================================
// 5-3. ④ 曲開始時刻(v224。v225で③→④に繰り下げ)
// ==========================================================
/*
【何をするのか】

みんなで同じ時刻のボタンを押すと、その時刻ちょうどに、それぞれの
スマホで曲がスタートします。曲はそれぞれ好きな曲で構いません。
**揃えるのは「拍」です。**

    みんなの拍の格子 = 開始時刻T + 1拍の長さ × n

同じマイピッチなので1拍の長さは全員同じ。あとは「時刻Tに拍が来る」
ように各自が曲を始めれば、以後ずっと全員の拍が重なります
(繋ぎ方は3つとも拍の格子を崩さないので、2曲目以降も揃ったまま)。

【時計は何を使うのか】

Date.now()(スマホの時計)です。竹弘が3台で測って、ズレは最大0.022秒
でした(対策不要と合意)。ただし「ミリ秒単位でいつ動くか」を決めるのは
performance.now()(ページを開いてからの経過時間)の方が確かなので、
**時刻は Date.now() で決め、待つのは performance.now() で待ちます。**

    狙いの瞬間(performance.now の物差し)
        = いまの performance.now() + (狙いの時刻 − いまの Date.now())

【Bluetoothの遅れ ―― 遠い人ほど早く家を出る】

②で測った遅延(L)のぶん、**早く**鳴らします。

    送り出す時刻 S = 開始時刻T − L
    → イヤホンの遅れLを経て、耳に届くのはちょうどT

【曲をどう始めるか(2通り)】

    続きから … 止めていた曲(注入済み)を、止めた位置の**直後の拍**から。
               その拍を、送り出す時刻Sに鳴らします
    頭から   … 曲が無い時・止めていた曲が未注入の時は、一覧のトップの曲を。
               🎬頭出し接続と同じく、0〜1拍未満の無音のあとに曲の頭が
               来るよう、無音の長さで拍に合わせます(竹弘の案)

【どうやって「ちょうど」に始めるか】

v229までは🎬頭出し接続と同じ手順でした:

    ① 開始の3秒前から、曲を「消音・音量0」で先に鳴らしておく
       (いきなり鳴らすと、鳴り出すまでの時間が読めないため)
    ② その時刻の14ms前に、狙いの位置へ動かす(頭出し。実測で平均14msかかる)
    ③ 頭出しが終わったら、消音を戻して30msで音量を上げる
       (v202-v203で「ブチ」を消した手順そのもの)

⚠️ ところが②の頭出しの後、曲が実際に進み出すまでにさらに時間がかかり
   (Galaxy約0.16秒 / XPERIA約0.25秒)、スタートが遅れていました。
   → **v230で①を6秒にし、2つのやり方に分けました**(syncWarmup の
     【2つのやり方】)。続きから鳴らす時は、①の間に速さの微調整で
     位置を揃えておき、②の頭出しをしません。頭から鳴らす時は、
     試しの頭出しで待ちを測って、②をそのぶん早く命令します。

⚠️⚠️ **拍が揃うかどうかは「その時刻に曲がどの位置にあるか」だけで
   決まります。** 音量を上げるのが数ms遅れても、拍の位置はずれません
   (聞こえ始めが一瞬遅れるだけ)。だから大事なのは曲の位置です。

⚠️ v231までは、先に鳴らす間(①)は消音にしていました。ノリノリアシストは
   消音中は鳴らない決まり(v193)なので、**開始前にバラバラのカチッが鳴る**
   のもこれで防いでいました。
   → v232から、消音は使わず音量0だけにしました(消音を戻す瞬間に曲の位置が
     約60ms跳ぶため。冒頭の【v232 音の出口と消音】)。アシストは
     js/metronome.js の「同期スタートの準備中」で止めます(isSyncWarmingUp)。

⚠️ v232から、この画面を開いている間は「聞こえない小さな信号」を流して、
   音の出口を休ませません(5-3c節)。①の6秒の間も、出口は起きたままです。
*/

/**
 * 時刻を「19:52:07」の形にします(スマホの時計の、その土地の時刻)。
 *
 * @param  {number} ms - 時計のミリ秒(Date.now() と同じ数え方)
 * @return {string}
 */
function formatSyncClock(ms){

    const d = new Date(ms);

    // 1桁の数を「07」のように2桁にそろえます
    const pad = function(n){ return (n < 10 ? "0" : "") + n; };

    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());

}

/**
 * 「今から最低 minSec 秒後」以降で、いちばん近い10秒刻みの時刻を返します。
 *
 * Math.ceil は「切り上げ」です。10秒(10000ms)で割って切り上げてから
 * 掛け戻すと、「その時刻以上で、いちばん近い10秒刻み」になります。
 *
 *     いま 19:52:05、minSec=10 → 19:52:15 以上で最初の10秒刻み = 19:52:20
 *     (あと15秒。10秒を切った 19:52:10 には 19:52:30 に切り替わる)
 *
 * だから竹弘の指定「残り10秒になったら20秒後の時刻に切り替える」が、
 * この1行で自然に成り立ちます。
 *
 * ⚠️ スマホの時計は、スマホごとに数秒ずれることがあります(竹弘の実機で
 *    1.8秒)。同じ時刻のボタンを押しても、曲の始まりはそのぶんずれます。
 *    **拍は③の基準で揃うので、足は揃います**(冒頭の【v227の失敗と、
 *    v228の考え方】)。
 *
 * @param  {number} nowMs  - 今の時刻(Date.now())
 * @param  {number} minSec - 最低何秒後か
 * @return {number} 開始時刻(Date.now() の物差しのミリ秒)
 */
function getSyncStartTargetMs(nowMs,minSec){

    const gridMs = SYNC_START_GRID_SEC * 1000;

    return Math.ceil((nowMs + minSec * 1000) / gridMs) * gridMs;

}

/**
 * 時計・ボタン・カウントダウンの書き換えを始めます(画面を開いた時)。
 */
function startSyncClock(){

    if(syncClockTimerId){ return; }

    tickSyncClock();

}

/**
 * 書き換えを止めます(画面を閉じた時。裏で回り続けないように)。
 */
function stopSyncClock(){

    if(!syncClockTimerId){ return; }

    clearTimeout(syncClockTimerId);

    syncClockTimerId = 0;

}

/**
 * 時計・ボタン・カウントダウンを書き換え、次の秒の境目に自分を予約し直します。
 *
 * ⚠️ v226までは setInterval で0.2秒ごとに書き換えていました。それだと
 *    スマホの時計の秒が変わってから画面に出るまで、最大0.2秒遅れました
 *    (SYNC_CLOCK_TICK_MARGIN_MS のコメント)。
 *
 * 【次の境目までの待ち時間の求め方】
 *
 *     今が 12:00:05.300 なら、1秒の中の位置は 300ms
 *     → 次の境目(12:00:06.000)まで 1000 − 300 = 700ms
 *     → それに SYNC_CLOCK_TICK_MARGIN_MS(15ms)を足して予約
 *
 * 待ち時間は毎回「今の時刻」から計算し直すので、タイマーが少し遅れて
 * 起きても、遅れが積み重なることはありません。
 */
function tickSyncClock(){

    const nowMs = Date.now();

    /*
    先に次の予約を入れてから、書き換えます。

    書き換えの中から、将来 stopSyncClock()(見回りを止める)を呼ぶ処理が
    増えた時の用心です。予約を後から入れる順番だと、止めたはずの見回りが
    その直後に復活してしまいます。今の書き換え(時刻ボタン・カウントダウン・
    基準の行)は、どれも見回りを止めません。
    */

    // 1秒の中の位置(0〜999ms)。% は負の数で負を返すので、0以上に直します
    const inSecondMs = ((nowMs % 1000) + 1000) % 1000;

    syncClockTimerId = setTimeout(tickSyncClock,1000 - inSecondMs + SYNC_CLOCK_TICK_MARGIN_MS);

    if(syncClockTimeEl){ syncClockTimeEl.textContent = formatSyncClock(nowMs); }

    refreshSyncStartButtons(nowMs);

    refreshSyncCountdown(nowMs);

    /*
    「◯分前に合わせました」と、拍がずれていないかの点検も、
    ここで書き直します(v227。開いたままでも古い表示が残らないように)。
    */
    refreshSyncAnchorLine();

}

/**
 * 時刻ボタンの時刻と「あと◯秒」を書き換えます(v226からボタンは1つ)。
 *
 * ⚠️ 押された時にどの時刻を使うかは、**画面に出ていた時刻**
 *    (data-target-ms)です。押した瞬間に計算し直すと、切り替わりの
 *    境目で「見ていた時刻と違う時刻」で始まってしまうためです。
 *
 * @param {number} nowMs - 今の時刻(Date.now())
 */
function refreshSyncStartButtons(nowMs){

    syncTimeBtnEls.forEach(function(button){

        const minSec = Number(button.dataset.minSec);

        const targetMs = getSyncStartTargetMs(nowMs,minSec);

        button.dataset.targetMs = String(targetMs);

        const mainEl = button.querySelector(".sync-time-main");
        const restEl = button.querySelector(".sync-time-rest");

        if(mainEl){ mainEl.textContent = formatSyncClock(targetMs); }

        if(restEl){ restEl.textContent = "あと" + Math.ceil((targetMs - nowMs) / 1000) + "秒"; }

    });

}

/**
 * カウントダウンの「あと◯秒」を書き換えます。
 *
 * 開始時刻を過ぎても始まらない時(画面が消えてタイマーが止められた等)は、
 * 諦めて知らせます(いつまでも「あと0秒」のまま待たせないように)。
 *
 * @param {number} nowMs - 今の時刻(Date.now())
 */
function refreshSyncCountdown(nowMs){

    if(!syncCountdown){ return; }

    const restSec = Math.max(0,Math.ceil((syncCountdown.targetWallMs - nowMs) / 1000));

    if(syncCountdownRestEl){ syncCountdownRestEl.textContent = String(restSec); }

    if(nowMs > syncCountdown.targetWallMs + SYNC_LATE_GIVEUP_MS){

        console.warn("同期モード ③ 開始時刻を過ぎても始まらなかったので取りやめました");

        cancelSyncCountdown("⚠️ 時刻までに間に合いませんでした。<br>もう一度、時刻を選んでください");

    }

}

/**
 * ③ の見た目(選ぶ姿 / カウントダウンの姿)を、今の状態に合わせます。
 */
function refreshSyncStartStep(){

    /*
    ③(みんなの拍)が決まるまで④は見せません(v225)。
    基準が無いと、いつスタートすればよいかが決められないためです。
    */
    if(syncStepStartEl){

        const startVisible = syncState.pitchDecided &&
                             syncState.latencyDecided &&
                             syncState.clockDecided;

        syncStepStartEl.style.display = startVisible ? "" : "none";

    }

    // 「基準はいつ合わせたか」を、④の上にいつも出しておきます(v225)
    refreshSyncAnchorLine();

    const counting = (syncCountdown !== null);

    if(syncStartChooseEl){ syncStartChooseEl.style.display = counting ? "none" : ""; }
    if(syncStartCountdownEl){ syncStartCountdownEl.style.display = counting ? "" : "none"; }

    if(counting){

        if(syncCountdownTargetEl){
            syncCountdownTargetEl.textContent = formatSyncClock(syncCountdown.targetWallMs);
        }

        /*
        どの曲を、どこから鳴らすか。曲名が入るので textContent で入れます
        (曲名に < や > が入っていても、画面が壊れないように)。
        */
        if(syncCountdownPlanEl){
            syncCountdownPlanEl.textContent = syncCountdown.planText || "曲を準備しています…";
        }

        refreshSyncCountdown(Date.now());

    }

    // ---- 「👀 みんなの拍を見比べる」と、リードの「もう一度カチッを鳴らす」(v228・v229) ----

    /*
    カウントダウン中は拍合わせ画面を開けません。開くと時刻のボタンや
    「やめる」が隠れてしまうためです。
    */
    if(syncBeatOpenBtn){ syncBeatOpenBtn.style.display = counting ? "none" : ""; }

    refreshSyncReplayBox(counting);

    // 拍合わせ画面が開いていれば、その中の見た目も今の状態に合わせます
    refreshSyncBeatScreen();

    if(syncStartGuideEl){

        syncStartGuideEl.innerHTML = counting
            ? "やめると、時刻を選び直せます"
            /*
            v228で「みんなの曲が一斉にスタートします」から変えました。
            スマホの時計は数秒ずれることがあり、曲の始まりは一斉とは
            限らないためです(揃うのは拍)。
            */
            : (syncState.startNotice || "押した時刻に曲がスタートし、<br>みんなの拍が揃います");

    }

}

/**
 * ④の上の「みんなの拍 : ◯分前に合わせました」の行を書き換えます。
 *
 * v227で refreshSyncStartStep() から切り出しました。秒ごとの見回り
 * (tickSyncClock)からも呼んで、「◯分前」と「拍がずれていないか」を
 * 画面を開いたままでも新しくしておくためです。
 *
 * 出し分け(上ほど優先):
 *
 *     ずれたおそれ … スマホが眠った等(isSyncAnchorDrifted)。拍が合わなく
 *                    なるので、いちばん強く合わせ直しを勧めます
 *     古い         … 合わせてから2時間以上(isSyncAnchorStale)
 *     ふつう       … いつ合わせたかだけ
 */
function refreshSyncAnchorLine(){

    if(!syncAnchorStateEl){ return; }

    if(syncAnchorPerfMs === null){

        syncAnchorStateEl.innerHTML = "";

        return;

    }

    if(isSyncAnchorDrifted()){

        syncAnchorStateEl.innerHTML =
            "⚠️ スマホが眠った等で、<br>" +
            "拍がずれたおそれがあります。<br>" +
            "③の「合わせ直す」を押してください";

    }
    else if(isSyncAnchorStale()){

        syncAnchorStateEl.innerHTML =
            "⚠️ みんなの拍 : " + buildSyncAnchorAgeText() +
            "<br>そろそろ ③ で合わせ直すと確実です";

    }
    else{

        syncAnchorStateEl.innerHTML = "みんなの拍 : " + buildSyncAnchorAgeText();

    }

}

// ==========================================================
// 5-3b. 拍合わせ画面(v229)
// ==========================================================
/*
📘 何をする画面かは、冒頭の【v229 拍合わせ画面】。

画面は #sync-panel の中に置いた全画面です(確認のポップと同じ考え方。
中に置かないと暁色が届かない)。z-index はポップより1つ下にしてあるので、
この画面から「もう一度カチッを鳴らす」を押した時のポップは手前に出ます。
*/

/**
 * 拍合わせ画面が開いているか(v229)。
 */
function isSyncBeatScreenOpen(){

    return !!syncPanelEl && syncPanelEl.style.display === "flex" &&
           !!syncBeatScreenEl && syncBeatScreenEl.style.display !== "none";

}

/**
 * 拍合わせ画面の縁を光らせてよい状態か(v228の「拍ランプ」から引き継ぎ)。
 *
 * 拍合わせ画面が開いていて、基準がある時だけです。画面を閉じた後まで
 * 光り続けないよう、光らせるたびにここで確かめます。
 */
function isSyncLampWanted(){

    return isSyncBeatScreenOpen() && syncAnchorPerfMs !== null;

}

/**
 * 拍合わせ画面を開きます(④の「👀 みんなの拍を見比べる」。v229)。
 */
function openSyncBeatScreen(){

    if(!syncBeatScreenEl){ return; }

    // ③が決まっていないと基準が無いので、開きません(ボタンも④の中にしかない)
    if(syncAnchorPerfMs === null || !syncState.clockDecided){ return; }

    syncBeatScreenEl.style.display = "flex";

    // 前に開いた時のスクロール位置が残らないよう、先頭に戻します
    const inner = syncBeatScreenEl.querySelector(".sync-beat-inner");

    if(inner){ inner.scrollTop = 0; }

    refreshSyncBeatScreen();

    startSyncBeatLamp();

    startSyncBeatFlow();

    console.log(
        "同期モード ④ 拍合わせ画面を開きました :",
        (isSyncLeadPhone() ? "リードランナー(基準)" : "合わせる人"),
        "/ 光る間隔 " + getSyncSharedPeriodMs().toFixed(1) + "ms",
        "/ ③の位置から " + formatSyncSignedMs(syncAnchorNudgeMs)
    );

}

/**
 * 拍合わせ画面を閉じます(「終わる」・✕で画面ごと閉じた時・スタートした時など)。
 */
function closeSyncBeatScreen(){

    if(!syncBeatScreenEl){ return; }

    const wasOpen = (syncBeatScreenEl.style.display !== "none");

    syncBeatScreenEl.style.display = "none";

    stopSyncBeatLamp();

    stopSyncBeatFlow();

    if(wasOpen){
        console.log("同期モード ④ 拍合わせ画面を閉じました : ③の位置から " + formatSyncSignedMs(syncAnchorNudgeMs));
    }

}

/**
 * 拍合わせ画面の見た目を、今の状態に合わせて書き換えます(v229)。
 *
 * 閉じている時は何もしません(refreshSyncStartStep から毎回呼ばれるため)。
 */
function refreshSyncBeatScreen(){

    if(!isSyncBeatScreenOpen()){ return; }

    const lead = isSyncLeadPhone();

    // パッドは合わせる人だけ。リードは基準なので動かさない(竹弘と合意)
    if(syncNudgeBoxEl){ syncNudgeBoxEl.style.display = lead ? "none" : ""; }
    if(syncBeatLeadBoxEl){ syncBeatLeadBoxEl.style.display = lead ? "" : "none"; }

    if(syncBeatMonBpmEl){ syncBeatMonBpmEl.textContent = "BPM" + getSyncSharedBpm().toFixed(0); }

    /*
    ---- メーター ----

    真ん中の線が「③で叩いた位置」、印が「今の位置」です。左右の端が
    動かせる限界(getSyncNudgeLimitMs)。

        印の位置(%) = 50 + (ずらした量 ÷ 限界) × 50
    */
    const limitMs = getSyncNudgeLimitMs();

    const ratio = (limitMs > 0) ? (syncAnchorNudgeMs / limitMs) : 0;

    if(syncNudgeMarkEl){ syncNudgeMarkEl.style.left = (50 + ratio * 50) + "%"; }

    if(syncNudgeValueEl){
        syncNudgeValueEl.textContent = (syncAnchorNudgeMs === 0) ? "±0ms" : formatSyncSignedMs(syncAnchorNudgeMs);
    }

    if(syncNudgeCaptionEl){

        syncNudgeCaptionEl.textContent = lead
            ? "あなたの拍が、みんなの基準です"
            : (syncAnchorNudgeMs === 0) ? "③で叩いた位置のままです"
            : (syncAnchorNudgeMs < 0)   ? "③より " + (-syncAnchorNudgeMs) + "ms 早めています"
            :                             "③より " + syncAnchorNudgeMs + "ms 遅らせています";

    }

    /*
    ---- パッド ----

    限界まで動かした向きのパッドは薄くします(押しても動かないため)。
    「③の位置に戻す」は、動かしていない時は押す意味が無いので薄くします。
    */
    syncNudgePadEls.forEach(function(pad){

        const delta = Number(pad.dataset.nudge);

        pad.disabled = (delta < 0) ? (syncAnchorNudgeMs <= -limitMs) : (syncAnchorNudgeMs >= limitMs);

    });

    if(syncNudgeResetBtn){ syncNudgeResetBtn.disabled = (syncAnchorNudgeMs === 0); }

    // ---- リードの「もう一度カチッを鳴らす」(④の同じボタンと同じ見た目) ----

    if(syncBeatReplayBtn){

        const replaying = (syncClockBeepTimerId !== 0);

        syncBeatReplayBtn.textContent = replaying ? "🔇 カチッを止める" : "🔊 もう一度カチッを鳴らす";

        syncBeatReplayBtn.classList.toggle("sync-btn-primary",replaying);

    }

}

/**
 * 早める/遅らせるで動かせる限界(ms。プラスマイナスそれぞれ。v229)。
 *
 * 縁が光る間隔(聴き合わせる音の間隔)の半分です。それより動かすと、
 * 隣の光の方が近くなり、「どちらの光と比べているのか」が分からなく
 * なります。10ms単位に切り下げます(パッドの刻みとそろえるため)。
 *
 *     ピッチ140 … 間隔857ms → 半分428ms → 420ms
 *     ピッチ250 … 間隔480ms → 半分240ms → 240ms
 */
function getSyncNudgeLimitMs(){

    return Math.floor(getSyncSharedPeriodMs() / 2 / SYNC_NUDGE_SMALL_MS) * SYNC_NUDGE_SMALL_MS;

}

/**
 * パッドが押された時、拍を早めたり遅らせたりします(v229)。
 *
 * 基準(syncAnchorPerfMs)そのものを動かします。曲の送り出しもこの基準から
 * 決まるので、目で揃えた拍が、そのまま曲の拍になります。
 *
 *     早める(マイナス) … 縁が早く光る。曲も早く送り出す
 *     遅らせる(プラス) … 縁が遅く光る。曲も遅く送り出す
 *
 * @param {number} deltaMs - 動かす量(ms。早めるならマイナス)
 */
function nudgeSyncBeat(deltaMs){

    if(syncAnchorPerfMs === null || syncAnchorTapPerfMs === null){ return; }

    // リードは基準なので動かしません(パッドも出していませんが念のため)
    if(isSyncLeadPhone()){ return; }

    /*
    カウントダウン中は動かしません。スタートの予約はもう古い基準で
    入っているので、ここで動かすと画面の光と曲の拍が食い違います。
    */
    if(syncCountdown){ return; }

    const limitMs = getSyncNudgeLimitMs();

    const nextMs = Math.max(-limitMs,Math.min(limitMs,syncAnchorNudgeMs + deltaMs));

    if(nextMs === syncAnchorNudgeMs){ return; }

    applySyncNudge(nextMs);

    console.log(
        "同期モード ④ 拍を" + (deltaMs < 0 ? "早めました" : "遅らせました") + " :",
        formatSyncSignedMs(deltaMs),
        "(③の位置から " + formatSyncSignedMs(syncAnchorNudgeMs) + ")"
    );

}

/**
 * 「③の位置に戻す」(v229)。
 */
function resetSyncNudge(){

    if(syncAnchorTapPerfMs === null || syncAnchorNudgeMs === 0){ return; }

    if(syncCountdown){ return; }

    applySyncNudge(0);

    console.log("同期モード ④ 拍を③の位置に戻しました");

}

/**
 * ずらした量を基準に当てて、光り方と見た目を新しくします(v229)。
 *
 * @param {number} nudgeMs - ③の位置からずらす量の合計(ms)
 */
function applySyncNudge(nudgeMs){

    syncAnchorNudgeMs = nudgeMs;

    syncAnchorPerfMs = syncAnchorTapPerfMs + syncAnchorNudgeMs;

    // 次に光る時刻は古い基準で予約してあるので、新しい基準で予約し直します
    stopSyncBeatLamp();
    startSyncBeatLamp();

    refreshSyncBeatScreen();

}

/**
 * 縁を光らせ始めます(v228の「拍ランプ」から引き継ぎ、v229で縁に移した)。
 *
 * 【何を見せる光か】
 *
 * ③で合わせた基準から、聴き合わせた音の間隔ごとに、同じ強さで1回
 * 光ります。全員のスマホを並べて、**リードランナーと一緒に光っていれば、
 * 拍は合っています。**
 *
 * ⚠️ 光る間隔は「聴き合わせた音の間隔」(140なら0.86秒)です(v229)。
 *    v228は毎拍(0.43秒)でしたが、竹弘の判断「点滅が速すぎると複数の
 *    端末を同時に見るのが難しいので、今まで通り確認しやすいBPMに」で
 *    ③と同じ間隔にしました。③の基準は全員がこの間隔の上にいるので、
 *    合っていれば全員が同じ瞬間に光ります。
 *
 * ⚠️ 強弱は付けません(竹弘の判断:「拍は合っているのに強弱のタイミングが
 *    合っていないと、強弱も合わせないとと不安になる。右足・左足から
 *    踏み出すかは重要でないのと同じ」)。
 *
 * ⚠️ ②の「ピッに合わせて画面を光らせてはいけない」とは別の話です。
 *    あちらは測っている最中に目で合わせてしまうのを防ぐためで、この画面は
 *    測り終わった後なので光らせて構いません。
 */
function startSyncBeatLamp(){

    if(syncLampTimerId){ return; }

    // 【v242】眠って指の時計が止まっていたら、基準をその分戻してから光らせます
    fixSyncAnchorAfterSleep("拍合わせ画面");

    scheduleSyncBeatLamp();

}

/**
 * 次に光る瞬間に、1回だけ予約します。
 *
 * 【次に光る瞬間の求め方】
 *
 *     基準から今までに何周期ぶん進んだか = (今 − 基準) ÷ 光る間隔
 *     それを四捨五入して1を足したものが、次に光らせる番号
 *
 * 四捨五入にしているのは、光らせた直後に呼ばれた時のためです。タイマーは
 * 待ち時間を整数msに切り捨てるので、光る瞬間よりわずかに早く起きることが
 * あります。切り捨て(Math.floor)で数えると「まだ同じ周期の手前」と数えて、
 * 同じ瞬間に2回光ってしまいます。
 */
function scheduleSyncBeatLamp(){

    const periodMs = getSyncSharedPeriodMs();

    const nowMs = performance.now();

    const index = Math.round((nowMs - syncAnchorPerfMs) / periodMs) + 1;

    const nextMs = syncAnchorPerfMs + index * periodMs;

    syncLampTimerId = setTimeout(flashSyncBeatLamp,Math.max(0,nextMs - nowMs));

}

/**
 * 縁を1回光らせて、次を予約します。
 *
 * 光り方は CSS のアニメーション(.sync-beat-on)に任せます。同じ印を
 * 付け直してもアニメーションは最初からやり直さないので、いったん外して、
 * offsetWidth を読んで(ブラウザに「今の見た目」を確定させて)から
 * 付け直します。こうするとアニメーションが毎回最初から動きます。
 */
function flashSyncBeatLamp(){

    syncLampTimerId = 0;

    if(!isSyncLampWanted()){ return; }

    if(syncBeatFrameEl){

        syncBeatFrameEl.classList.remove("sync-beat-on");

        void syncBeatFrameEl.offsetWidth;

        syncBeatFrameEl.classList.add("sync-beat-on");

    }

    scheduleSyncBeatLamp();

}

/**
 * 縁の光を止めます(画面を閉じた時・スタートした時など)。
 */
function stopSyncBeatLamp(){

    if(syncLampTimerId){

        clearTimeout(syncLampTimerId);

        syncLampTimerId = 0;

    }

    if(syncBeatFrameEl){ syncBeatFrameEl.classList.remove("sync-beat-on"); }

}

/**
 * モニタの「流れる拍の印」を描き始めます(v229)。
 *
 * DJソフトの波形と同じ見せ方です。拍の印が右から中央の線へ流れてきて、
 * 線に重なった瞬間に縁が光ります。光の一瞬だけを見比べるより、
 * 「どのスマホの印が先に線に着くか」の方が目で分かりやすいためです。
 *
 * 【requestAnimationFrame とは】
 *
 * 「次に画面を描き直す直前に、この関数を呼んで」と頼む書き方です。
 * 画面の描き直し(ふつう1秒に60回)と同じ速さで呼ばれるので、印が
 * なめらかに流れます。画面が隠れている間はブラウザが呼ぶのを休むので、
 * 電池も無駄に使いません。
 */
function startSyncBeatFlow(){

    if(syncFlowRafId){ return; }

    const step = function(){

        syncFlowRafId = 0;

        if(!isSyncLampWanted()){ return; }

        drawSyncBeatFlow();

        syncFlowRafId = requestAnimationFrame(step);

    };

    syncFlowRafId = requestAnimationFrame(step);

}

/** 流れる拍の印を止めます(v229)。 */
function stopSyncBeatFlow(){

    if(!syncFlowRafId){ return; }

    cancelAnimationFrame(syncFlowRafId);

    syncFlowRafId = 0;

}

/**
 * モニタに、流れる拍の印を1コマぶん描きます(v229)。
 *
 * 【印の位置の求め方】
 *
 *     中央の線 … 「今」
 *     右側     … これから来る拍。時間がたつと左へ流れて、線に重なる
 *     印の横の位置 = 中央 + (その拍の時刻 − 今) × 1msあたりの幅
 *
 * 明るい印が「今の位置」、薄い印が「③で叩いた位置」です(早めたり
 * 遅らせたりした時だけ出ます)。早めると明るい印が薄い印より左(先に
 * 線に着く側)へ、遅らせると右へずれるので、動かした向きが目で分かります。
 *
 * ⚠️ canvas は「CSSで見えている大きさ」と「中の絵の細かさ」が別物です。
 *    高解像度のスマホ(1pxを2〜3個の点で描く)でぼやけないよう、
 *    中の絵の細かさを devicePixelRatio 倍にしています。
 */
function drawSyncBeatFlow(){

    const canvas = syncBeatFlowEl;

    if(!canvas || typeof canvas.getContext !== "function"){ return; }

    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;

    if(cssW <= 0 || cssH <= 0){ return; }

    const dpr = window.devicePixelRatio || 1;

    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);

    // 大きさが変わった時だけ設定し直します(毎回設定すると絵が消えて重くなる)
    if(canvas.width !== w){ canvas.width = w; }
    if(canvas.height !== h){ canvas.height = h; }

    const ctx = canvas.getContext("2d");

    if(!ctx){ return; }

    ctx.clearRect(0,0,w,h);

    /*
    色は CSS の暁色の決まり(--theme-color / --dusk-gold)から読みます
    (色の値をここに書き写さない。2か所に書くと片方だけ直し忘れるため)。
    */
    const style = window.getComputedStyle(syncPanelEl);
    const themeColor = style.getPropertyValue("--theme-color").trim() || "#ff8c42";
    const goldColor = style.getPropertyValue("--dusk-gold").trim() || "#ffc46b";

    const periodMs = getSyncSharedPeriodMs();
    const nowMs = performance.now();

    const centerX = w / 2;
    const viewMs = periodMs * SYNC_FLOW_VIEW_PERIODS;
    const pxPerMs = centerX / viewMs;

    // 真ん中の横線(印が流れる道)
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(0,h / 2 - dpr / 2,w,dpr);

    /*
    基準から間隔ごとに並ぶ印を、見えている範囲のぶんだけ描きます。
    Math.ceil / Math.floor で「見えている範囲に入る最初と最後の番号」を出します。
    */
    const drawMarks = function(anchorMs,color,barW,barRatio){

        const firstN = Math.ceil((nowMs - viewMs - anchorMs) / periodMs);
        const lastN = Math.floor((nowMs + viewMs - anchorMs) / periodMs);

        ctx.fillStyle = color;

        for(let n = firstN; n <= lastN; n++){

            const x = centerX + (anchorMs + n * periodMs - nowMs) * pxPerMs;
            const bw = barW * dpr;
            const bh = h * barRatio;

            ctx.fillRect(x - bw / 2,(h - bh) / 2,bw,bh);

        }

    };

    // ③で叩いた位置(動かした時だけ。薄い印)
    if(syncAnchorTapPerfMs !== null && syncAnchorNudgeMs !== 0){
        drawMarks(syncAnchorTapPerfMs,"rgba(255,255,255,0.30)",3,0.5);
    }

    // 今の位置(明るい印)
    drawMarks(syncAnchorPerfMs,goldColor,6,0.8);

    // 中央の線(「今」。印がここに重なった瞬間に縁が光る)
    ctx.fillStyle = themeColor;
    ctx.fillRect(centerX - 1.5 * dpr,0,3 * dpr,h);

}

/**
 * リードだけに見せる「🔊 もう一度カチッを鳴らす」の枠を書き換えます(v228)。
 *
 * 見せるのは、このスマホがリードで(isSyncLeadPhone)、④が出ていて、
 * カウントダウン中でない時です。カウントダウンが始まったらカチッは
 * 止めるので(scheduleSyncStart)、ボタンも隠します。
 *
 * @param {boolean} counting - カウントダウン中か
 */
function refreshSyncReplayBox(counting){

    if(!syncReplayBoxEl){ return; }

    const startShown = !!syncStepStartEl && syncStepStartEl.style.display !== "none";

    const visible = startShown && !counting && isSyncLeadPhone() && syncAnchorPerfMs !== null;

    syncReplayBoxEl.style.display = visible ? "" : "none";

    if(!visible){ return; }

    // 決定した後に鳴っている = 「もう一度カチッを鳴らす」で鳴らしている最中
    const replaying = (syncClockBeepTimerId !== 0);

    if(syncReplayBtn){

        syncReplayBtn.textContent = replaying ? "🔇 カチッを止める" : "🔊 もう一度カチッを鳴らす";

        // 鳴らしている間は塗りつぶし(今は音が出ている、と一目で分かるように)
        syncReplayBtn.classList.toggle("sync-btn-primary",replaying);

    }

    if(syncReplayNoteEl){

        syncReplayNoteEl.innerHTML = replaying
            ? "合わせ直す人が叩き終わったら<br>止めてください"
            : (syncState.replayNotice ||
               "光り方が合わない人がいたら押してください。<br>" +
               "その人は ③ の「合わせ直す」で叩き直します");

    }

}

/**
 * 「🔊 もう一度カチッを鳴らす / 🔇 カチッを止める」が押された時(v228)。
 *
 * 竹弘の要望(2026-10-04):ランプがリードと合わない人だけ叩き直せるように、
 * リードランナーはいつでもカチッを出せるように。
 *
 * 鳴らす前に、Bluetooth を切ってもらうポップを出します(③の「音を出す」と
 * 同じ。askSyncClockRole のコメント)。止めた後は、イヤホンを付け直す
 * ポップを出します(③の「決定」の後と同じ)。
 */
function toggleSyncReplay(){

    if(!isSyncLeadPhone() || syncAnchorPerfMs === null){ return; }

    if(syncClockBeepTimerId !== 0){

        stopSyncClockBeeps();

        syncState.replayNotice = "";

        refreshSyncClockStep();

        openSyncEarphoneDialog("光り方が合っているか、<br>もう一度確かめてください");

        console.log("同期モード ④ もう一度鳴らしたカチッを止めました");

        return;

    }

    openSyncDialog({
        icon: "🔊",
        title: "Bluetoothイヤホンを<br>切りましたか?",
        message: SYNC_BLUETOOTH_OFF_TEXT,
        okText: "鳴らす",
        cancelText: "まだ",
        onOk: function(){

            syncState.replayNotice = startSyncLeadClicks()
                ? ""
                : "⚠️ 音を出す準備ができませんでした。<br>もう一度押してください";

            refreshSyncClockStep();

            console.log("同期モード ④ カチッをもう一度鳴らします(最初と同じリズムの位置で)");

        }
    });

}

/**
 * 時刻ボタンが押された時の処理です。
 *
 * @param {HTMLButtonElement} button - 押されたボタン
 */
function handleSyncTimeButton(button){

    // すでにカウントダウン中なら何もしません(二重に予約しない)
    if(syncCountdown){ return; }

    // ①②③が決まっていなければ、ここには来ないはずですが念のため
    if(!syncState.pitchDecided || !syncState.latencyDecided || syncState.latencyMs === null){ return; }

    if(!syncState.clockDecided || syncAnchorPerfMs === null){ return; }

    // ボタンに書いてある開始時刻(このスマホの時計。refreshSyncStartButtons)
    const targetWallMs = Number(button.dataset.targetMs);

    if(!isFinite(targetWallMs)){ return; }

    scheduleSyncStart(targetWallMs);

}

/**
 * (v312)新しい伸び縮み(js/stretch.js)の部品の遅れを、ミリ秒で返します。使っていない時は 0。
 *
 * 曲の音は部品を通って 0.15秒遅れて耳に届くので、同期モードは「Bluetooth の遅れ(② で測った値)+ この遅れ」
 * だけ早く鳴らし始めます(遠い人ほど早く家を出る、の考え方に、部品の分を足すだけ)。
 * 使う所:scheduleSyncStart(スタート)・scheduleSyncResumeFire(再開)・raiseSyncResume(再開の音出し)。
 * ⚠️ ② の拍合わせのピッは部品を通らないので、② で測った Bluetooth の遅れには、部品の分は入っていません。
 *    だから足し算で合います(足さないと、みんなより0.15秒遅れて聞こえる)。
 * typeof で確かめるのは、js/stretch.js を読まない検証ページでも止まらないためです。
 *
 * @return {number} ミリ秒
 */
function getSyncStretchLatencyMs(){

    return (typeof getDeckStretchLatencySec === "function") ? getDeckStretchLatencySec() * 1000 : 0;

}

/**
 * 開始時刻に曲がスタートするよう、準備と予約をします。
 *
 * ⚠️ **ボタンを押した瞬間(人の操作の中)に呼ぶのが要です。**
 *    画面を消さないお願い(Wake Lock)や、曲を載せる時のファイルの
 *    権限確認は、人の操作の中でないと断られることがあるためです。
 *
 * @param {number} targetWallMs - 開始時刻(このスマホの時計。Date.now() の物差し)
 */
async function scheduleSyncStart(targetWallMs){

    /*
    この約束の目印です。準備の途中で「やめる」が押されると syncCountdown が
    別物(または null)になるので、await から戻るたびに「まだ自分の約束か」を
    確かめます。確かめないと、やめたはずのスタートが後から動き出します。
    */
    const token = {};

    /*
    リードが「もう一度カチッを鳴らす」で鳴らしていたら、止めます(v228)。
    みんなで時刻ボタンを押したということは、合わせ直しは済んだということ
    です。止めないと、スタートした後も曲の上にカチッが鳴り続けます。
    */
    stopSyncClockBeeps();

    syncCountdown = {
        token:token,
        targetWallMs:targetWallMs,
        plan:null,
        planText:"",
        wPerfMs:0,
        warmStarted:false,
        mode:null,
        chase:null,
        seekLeadMs:SYNC_SEEK_LEAD_MS,
        fireTimerId:0,

        /*
        【v235】やめた時に戻す「曲を止めていた位置」です(restoreSyncPausedPosition)。
        先に鳴らし始める直前(syncWarmup)に覚えます。それまでは null のままです。
        */
        restoreDeck:null,
        restoreTrack:null,
        restoreSec:null
    };

    syncState.startNotice = "";

    refreshSyncStartStep();

    // 画面を消さないようにお願いします(待っている間に消えると、タイマーが止められるため)
    requestSyncWakeLock();

    // 音の出口を用意して、眠っていたら起こします(人の操作の中で)
    ensureDeckAudioGraph();
    resumeDeckAudio();

    /*
    出口を休ませない信号が止まっていたら、ここで流し始めます(v232)。
    ふつうは画面を開いた時から流れていて、何もしません。万一ここで初めて
    流れた時も、出口を起こし直す引っかかりは開始より10秒以上前に済みます。
    */
    startSyncKeepAwake();

    /*
    【v249】寝ずの番(レイヤー5)を、いま(人の操作の中で)すぐ起こします。
    曲が鳴り始めるまでの間に画面を消されても、play() が断られないようにするためです
    (定数 SYNC_START_KEEP_AWAKE_TAG のコメント)。

    前のスタートの「鳴ったか確かめる」予約が残っていたら取り消します
    (札は同じ名前なので、このカウントダウンが引き継ぐ)。
    */
    if(syncStartCheckTimerId){

        clearTimeout(syncStartCheckTimerId);

        syncStartCheckTimerId = 0;

    }

    holdSyncStartKeepAwake();

    // ---- ① 🕺ノリノリRun再生に入り、みんなのピッチにします ----

    if(!isNoriRunMode){

        await enterNoriRunMode();

        if(!syncCountdown || syncCountdown.token !== token){ return; }

        if(!isNoriRunMode){

            cancelSyncCountdown("⚠️ 🕺ノリノリRun再生に入れませんでした");

            return;

        }

    }

    applySyncPitch();

    // ---- ② どの曲を、どの位置から鳴らすか ----

    const plan = await prepareSyncPlan();

    if(!syncCountdown || syncCountdown.token !== token){

        /*
        準備の間に「やめる」が押されていました。曲を音量0で載せていたら
        1に戻しておきます(でないと、次に▶を押した時に無音のまま鳴ります)。
        */
        if(plan){ setDeckVolume(audioPlayer,1); }

        return;

    }

    if(!plan){

        cancelSyncCountdown("⚠️ 曲を用意できませんでした。<br>もう一度、時刻を選んでください");

        return;

    }

    /*
    【v249】曲を載せる時(一覧のトップの曲から)は、playTrack() を消音で借りて
    一瞬鳴らします(prepareSyncPlan)。寝ずの番は「竹弘の曲が鳴っている」と見て
    起こすのをやめていることがあるので、曲を止め直した今、もう一度頼みます
    (もう起きていれば何もしない)。
    */
    holdSyncStartKeepAwake();

    // ---- ③ いつ動くかを決めます ----

    /*
    ⚠️⚠️ **スマホの時計は「どの拍で走り出すか」を選ぶのにしか使いません**
       (v225でここを作り替えました)。

    実際に合わせる先は、③で合わせた**みんなの基準**です。

        みんなの拍 ＝ 基準 ＋ 1拍 × n

    押された時刻以降で最初の拍を1つ選び、その瞬間に合わせます。**2台の
    時計がずれていても、選ぶ拍がいくつか違うだけ**で、拍そのものは同じ
    瞬間に来るので足は揃います(何拍目かは、右足か左足かの違いと同じで無害)。

    ⚠️ ただし時計が1.8秒ずれていれば(竹弘の実機 2026-10-04)、曲の始まりも
       約1.8秒ずれます。拍は揃います(冒頭の【v227の失敗と、v228の考え方】)。
       v227で「みんなの時計」を使って始まりまで揃えようとしましたが、
       時計のずれが0.4秒を超えると成り立たないので、v228でこの形に戻しました。
    */
    // 【v242】眠って指の時計が止まっていたら、基準をその分戻してから拍を選びます
    fixSyncAnchorAfterSleep("時刻ボタンでスタート");

    const beatMs = 60000 / syncState.pitch;

    // 押された時刻を、performance.now() の物差しに直します
    const targetPerfMs = performance.now() + (targetWallMs - Date.now());

    // その時刻以降で最初の「みんなの拍」
    const stepCount = Math.ceil((targetPerfMs - syncAnchorPerfMs) / beatMs);

    const gridPerfMs = syncAnchorPerfMs + stepCount * beatMs;

    // 送り出す時刻 = みんなの拍 − 自分の遅延(遠い人ほど早く家を出る)
    // (v312)自分の遅延 = Bluetooth の遅れ + 新しい伸び縮みの遅れ(getSyncStretchLatencyMs の説明)
    const stretchLatencyMs = getSyncStretchLatencyMs();

    const sendPerfMs = gridPerfMs - syncState.latencyMs - stretchLatencyMs;

    // 頭から鳴らす時は、無音のぶんだけ後ろで曲の頭が来ます
    const wPerfMs = sendPerfMs + plan.silenceMs;

    syncCountdown.plan = plan;
    syncCountdown.planText = plan.text;
    syncCountdown.wPerfMs = wPerfMs;

    // 先に鳴らし始める予約(6秒前)。もう6秒を切っていたら、すぐに
    const warmDelayMs = Math.max(0,wPerfMs - SYNC_WARMUP_SEC * 1000 - performance.now());

    syncStartTimerIds.push(setTimeout(syncWarmup,warmDelayMs));

    /*
    その瞬間の予約。命令を出す瞬間 = 狙いの瞬間の14ms前。

    ⚠️ v230から、これは仮の予約です。「頭出しで揃える」やり方では、
       試し頭出しで測った待ちの長さで取り直します(syncProbeSeekLag)。
       そのために受付番号を fireTimerId にも覚えておきます。
       「追いかけて揃える」やり方では、このまま音量を上げる合図になります。

    setTimeout が遅れた分は、syncFire() が狙う位置を先へずらして
    打ち消します(syncFire の【遅れの打ち消し】)。
    */
    const fireDelayMs = Math.max(0,wPerfMs - SYNC_SEEK_LEAD_MS - performance.now());

    syncCountdown.fireTimerId = setTimeout(syncFire,fireDelayMs);

    syncStartTimerIds.push(syncCountdown.fireTimerId);

    refreshSyncStartStep();

    console.log(
        "同期モード ③ スタートを予約しました : 開始 " + formatSyncClock(targetWallMs),
        "/ 遅延 " + syncState.latencyMs + "ms" +
        (stretchLatencyMs > 0 ? " + 伸び縮み " + Math.round(stretchLatencyMs) + "ms" : "") + " ぶん早く送り出す",
        "/ " + plan.text,
        (plan.silenceMs > 0 ? "/ 頭の前の無音 " + plan.silenceMs.toFixed(0) + "ms" : ""),
        "/ ピッチ " + syncState.pitch,
        "/ みんなの拍に合わせる(基準から " + stepCount + "拍目 / 押された時刻との差 " +
        formatSyncSignedMs(gridPerfMs - targetPerfMs) + ")",
        "/ あと " + ((wPerfMs - performance.now()) / 1000).toFixed(1) + "秒"
    );

    /*
    拍がずれていないかの点検(v227)。実機で「スマホが眠ると指の時計が
    止まるのか」を確かめるため、スタートのたびに必ず出します。
    */
    console.log(
        "同期モード ③ 時計の点検 : スマホの時計と指の時計の差の動き " +
        formatSyncSignedMs(getSyncAnchorDriftMs()) +
        "(±" + SYNC_SHARED_DRIFT_WARN_MS + "ms を超えたら拍がずれたおそれ)"
    );

}

/**
 * ①で決めたピッチを、今回だけ🕺ノリノリRunのマイピッチにします。
 *
 * ⚠️ DB には書きません(竹弘と合意「このピッチは今回だけ」)。
 *    js/norirun.js の2つの変数を、その場で書き換えるだけです。
 *
 *    noriRunMyPitch   … いま鳴らすテンポ
 *    noriRunBasePitch … 「マイピッチ」ボタンで戻る先
 *
 *    両方をみんなのピッチにしておくので、走行中にうっかり「マイピッチ」
 *    ボタンを押しても、みんなのピッチのままです。ノリノリRunを出て
 *    入り直すと、js/norirun.js がDBからいつものピッチを読み直すので、
 *    **いつものマイピッチは何も変わりません。**
 */
function applySyncPitch(){

    /*
    (v276)拍倍率を決め直します。マイピッチがみんなのピッチに変わるので、今の曲の倍率も
    新しいマイピッチで決め直さないと、曲によっては安全装置(2.0倍)に当たって拍の格子から
    ずれていきます(js/beat-multiplier.js の startBeatMultiplierSession)。
    この後の applyNoriRunPitch と ② の計画(getTrackRate)で、みんなのピッチで決まります。
    */
    startBeatMultiplierSession();

    noriRunMyPitch = syncState.pitch;
    noriRunBasePitch = syncState.pitch;

    updateNoriRunPitchDisplay();

    applyNoriRunPitch();

}

/**
 * どの曲を、どの位置から鳴らすかを決めます。必要なら曲を載せます。
 *
 * 竹弘の条件:
 *     (1)(2) 止めていた曲 … 止めた位置の直後の拍から
 *     (3)    曲が無い時   … 一覧のトップの曲から(拍を合わせて)
 *
 * @return {Promise<Object|null>} 決めた内容。用意できなければ null
 *         trackId   … 鳴らす曲
 *         targetSec … 狙いの位置(曲の何秒目)
 *         silenceMs … 送り出す時刻から、狙いの位置が鳴るまでの無音(ms)
 *         text      … 画面に出す説明
 */
async function prepareSyncPlan(){

    const current = libraryMap[currentTrackId];

    /*
    ---- 止めていた曲を「続きから」鳴らせるか ----

    ・今のデッキに本当にその曲が載っている(getDeckTrack で確かめる)
    ・ノリ注入済み(拍の位置が分かる)で、除外されていない
    */
    if(current &&
       audioPlayer.src &&
       getDeckTrack(audioPlayer) === current &&
       hasSavedTapResult(current) &&
       !isExcluded(current)){

        const resumePlan = buildSyncResumePlan(current,audioPlayer.currentTime);

        if(resumePlan){ return resumePlan; }

        /*
        繋ぐ位置に近すぎて続きからは鳴らせない時は、同じ曲を頭から鳴らします
        (SYNC_RESUME_MARGIN_SEC のコメント)。曲はもう載っているので、
        載せ直しは要りません。
        */
        console.log("同期モード ③ 繋ぐ位置に近いので、この曲を頭から鳴らします :",current.file_name);

        return buildSyncHeadPlan(current);

    }

    // ---- 一覧のトップの曲を「頭から」 ----

    const topId = findSyncTopTrackId();

    if(!topId){ return null; }

    const loaded = await loadSyncTrackSilently(topId);

    if(!loaded){ return null; }

    syncState.trackChanged = true;

    return buildSyncHeadPlan(libraryMap[topId]);

}

/**
 * 「続きから」鳴らす時の内容を作ります。
 *
 * 止めた位置の**直後の拍**を狙いの位置にし、それを送り出す時刻に
 * 鳴らします(無音は無し)。
 *
 * 【直後の拍の求め方】
 *
 * その曲の拍は「0拍目 + 1拍の長さ × k」の位置にあります(曲の中の秒)。
 * 止めた位置から見て、それ以上で最初の拍を切り上げで求めます。
 *
 * @param  {Object} track   - 止めていた曲
 * @param  {number} pausedSec - 止めた位置(曲の何秒目)
 * @return {Object|null} 繋ぐ位置に近すぎる時は null
 */
function buildSyncResumePlan(track,pausedSec){

    /*
    曲の中での走る1拍の長さ(再生速度で伸び縮みする前)。
    (v276)拍倍率が入ったので、曲の1拍ではなく走る1拍(×2 なら曲の半拍)にしました
    (js/beat-multiplier.js の getRunnerBeatSongSec。倍率 1 なら今までと同じ 60 ÷ 元ピッチ)。
    */
    const beatSongSec = getRunnerBeatSongSec(track);

    const beat0Sec = getBeat0AtSec(track);

    if(!isFinite(beatSongSec) || beatSongSec <= 0){ return null; }

    /*
    - 0.000001 は計算の誤差よけです。止めた位置がちょうど拍の上だった時、
    誤差で「次の拍」まで1拍飛ばされないようにします。
    */
    const k = Math.ceil((pausedSec - beat0Sec) / beatSongSec - 0.000001);

    const targetSec = beat0Sec + k * beatSongSec;

    /*
    繋ぐ位置まで、実時間で20秒以上残っているか。
    (v277)繋ぐ位置は getConnectAtSec(js/connect.js)で受け取ります。×½・×¼ の曲は、
    endTS より曲の拍いくつか手前で繋ぐため(足の拍にそろえる。拍倍率の段3)。×1・×2・×4 は endTS のまま。
    */
    const rate = getTrackRate(track);

    if(targetSec < 0 || targetSec + SYNC_RESUME_MARGIN_SEC * rate > getConnectAtSec(track)){ return null; }

    return {
        trackId:currentTrackId,
        targetSec:targetSec,
        silenceMs:0,
        text:"▶ 『" + buildTitleText(track) + "』を続きから(止めた位置の直後の拍から)"
    };

}

/**
 * 「頭から」鳴らす時の内容を作ります。
 *
 * 曲の頭(0秒)を狙いの位置にし、送り出す時刻から「無音」のぶんだけ
 * 後ろで鳴らします。無音の長さは、曲の拍がみんなの拍の格子に乗るよう
 * 0〜1拍未満で決めます(🎬頭出し接続と同じ考え方。竹弘の案)。
 *
 * 【無音の長さの求め方】
 *
 *     曲の中で、0秒以上の最初の拍 … gFirst(曲の秒)
 *     それが鳴るのは、曲の頭から gFirst ÷ 再生速度 秒後(実秒)
 *
 *     送り出す時刻 + 無音 + gFirst ÷ 再生速度 が、拍の格子に乗ればよい
 *     → 無音 = 「−gFirst ÷ 再生速度」を1拍で割った余り(0〜1拍未満)
 *
 * ⚠️ ちょうど1拍の無音ではありません。曲の頭が拍の上にあるとは
 *    限らないので、無音の長さで合わせます(竹弘と確認済み)。
 *
 * @param  {Object} track - 頭から鳴らす曲(もうデッキに載っている)
 * @return {Object}
 */
function buildSyncHeadPlan(track){

    /*
    走る1拍の長さ(曲の秒)。(v276)拍倍率が入ったので、曲の1拍ではなく走る1拍にしました。
    曲の1拍のままだと、×2 の曲で無音が最大2拍ぶんになり、竹弘と決めた「0〜1拍未満」を
    はみ出すためです(下の beatRealSec が、いつもマイピッチの1拍 = 60 ÷ マイピッチ になる)。
    */
    const beatSongSec = getRunnerBeatSongSec(track);

    const beat0Sec = getBeat0AtSec(track);

    const rate = getTrackRate(track);

    // 0秒以上で最初の拍(曲の秒)
    const gFirstSec = beat0Sec - Math.floor(beat0Sec / beatSongSec) * beatSongSec;

    // 1拍の長さ(実秒)
    const beatRealSec = beatSongSec / rate;

    // 余りを「必ず0以上」で求めます(JavaScript の % は負の数だと負を返すため)
    const silenceSec = (((-gFirstSec / rate) % beatRealSec) + beatRealSec) % beatRealSec;

    return {
        trackId:currentTrackId,
        targetSec:0,
        silenceMs:silenceSec * 1000,
        text:"▶ 『" + buildTitleText(track) + "』を頭から"
    };

}

/**
 * 🕺ノリノリRunの一覧で、いちばん上の「鳴らせる曲」を探します。
 *
 * ノリノリRunの一覧は、並び順(currentOrderList)のうちノリ注入済みの
 * 曲だけを並べたものです(js/norirun.js の refreshNoriRunList)。
 * 除外されている(再生できない)曲は飛ばします。
 *
 * @return {string|null} 曲の track_id。無ければ null
 */
function findSyncTopTrackId(){

    for(const trackId of currentOrderList){

        const track = libraryMap[trackId];

        if(track && hasSavedTapResult(track) && !isExcluded(track)){ return trackId; }

    }

    return null;

}

/**
 * 曲を、音を出さずにデッキへ載せます(頭から鳴らす時の準備)。
 *
 * 【なぜ playTrack を借りるのか】
 *
 * 曲を載せる手順(権限の確認・ファイルの取得・デッキの交代・画面の
 * 曲名・ロック画面の曲名・再生回数…)は js/player.js の playTrack() に
 * まとまっています。**同じ手順を書き写すと、片方だけ直す事故が起きる**
 * ので、そのまま借ります。
 *
 * ただし playTrack() はすぐに鳴らし始めるので、その前に**消音**にして
 * おき、鳴った直後に止めて音量を0にします。消音なので何も聞こえません。
 * 消音は元の状態に戻します(竹弘が🔈で消音していたら、消音のまま)。
 *
 * ⚠️ v232で「鳴っている曲の消音を戻すと、曲の位置が約60ms先へ跳ぶ」と
 *    分かりましたが(冒頭の【v232 音の出口と消音】)、ここは**止めてから**
 *    消音を戻すので、そのまま残しています。しかもこの後、先に鳴らす時
 *    (syncWarmup)に位置を置き直す(頭出しする)ので、跳びが残っていても
 *    そこで消えるはずです。⚠️ 未確認。頭から鳴らすスタートの「スタート位置の
 *    実測」で見張ること。
 *
 * @param  {string} trackId
 * @return {Promise<boolean>} 載せられたら true
 */
async function loadSyncTrackSilently(trackId){

    const mutedBefore = audioPlayer.muted;

    setBothDecksMuted(true);

    let loaded = false;

    try{

        loaded = await playTrack(trackId);

    }
    catch(error){

        console.error("同期モード ③ 曲を載せられませんでした :",error);

    }

    if(loaded){

        // 開始まで止めておき、音量も0にしておきます(スタートの時に上げます)
        audioPlayer.pause();

        setDeckVolume(audioPlayer,0);

    }

    setBothDecksMuted(mutedBefore);

    return loaded;

}

/**
 * 同期スタートのために、曲を先に鳴らしている最中かを返します(v232)。
 *
 * 開始の6秒前(syncWarmup)から、音量を上げる瞬間までが「最中」です。
 * 音量を上げると finishSyncStart() が、やめると cancelSyncCountdown() が
 * syncCountdown を null に戻すので、どちらでも自然に「最中でない」に戻ります。
 *
 * 【v233】1拍目からカチッを鳴らすため、印を外す時刻を2つ変えました
 * (冒頭の【v233 1拍目のカチッ】)。
 *
 *     続きから … 開始の0.4拍前に外す(countdown.metronomeReleased)
 *     頭から   … 開始の15ms後まで外さない(syncMetronomeHoldUntilMs)。
 *                音量を上げた後(syncCountdown が null になった後)も続く
 *
 * 【誰が使うのか】
 *
 * js/metronome.js の findMetronomeBlockReason() です。この間はノリノリアシストを
 * 鳴らしません(まだ聞こえない曲に合わせて、カチッだけが先に鳴り出さないように)。
 * v231までは、この間は曲を🔇消音にしていたので、アシストも「🔇 消音中」で
 * 止まっていました。v232で消音をやめたので、代わりにこの関数で知らせます
 * (冒頭の【v232 音の出口と消音】)。
 *
 * ⚠️ js/metronome.js は、このファイルより**先に**読み込まれます。それでも
 *    困らないのは、アシストがこの関数を呼ぶのが「曲が鳴っている時」だけで、
 *    その頃には全部のファイルを読み終わっているためです(読み込んだその場で
 *    使うと困る。CLAUDE.md の⑩の「読み込み順の罠」)。
 *
 * @return {boolean} 先に鳴らしている最中なら true
 */
function isSyncWarmingUp(){

    /*
    ⓪【v241】一時停止から再開して、みんなの拍に合わせ直している最中
    (止めている間も含む。5-5 の syncResume)。音量0の曲に合わせて、
    カチッだけが先に鳴り出さないようにします。合わせ直した後は、
    下の②(holdSyncMetronomeUntilStart)と同じ形で印を外します。
    */
    if(syncResume !== null){ return true; }

    // ① 先に鳴らしている最中(続きからは、開始の0.4拍前に印を外す。v233)
    if(syncCountdown !== null && syncCountdown.warmStarted === true && syncCountdown.metronomeReleased !== true){

        return true;

    }

    // ② 頭から鳴らした直後で、曲がまだ予定の位置から進み出していない間(v233)
    return performance.now() < syncMetronomeHoldUntilMs;

}

/**
 * ノリノリアシストの見張りを、すぐ1回動かします(v233)。
 *
 * 見張り(js/metronome.js の scheduleMetronomeBeats)は0.5秒おきに起きますが、
 * スタートの1拍目に間に合わせるため、印を外した瞬間に「今すぐ」1回動かします。
 * 曲をタップした時の startMetronomeTimer() の「待たずに1回目を予約します」と
 * 同じことを、同期スタートでもするということです。
 *
 * 見張りは何度動かしても困らない作りです(前回どこまで予約したかを覚えていて、
 * 同じ拍を二度予約しない)。鳴らせない時(曲が止まっている等)は、予約を
 * 取り消すだけで終わります。
 *
 * ⚠️ js/metronome.js は消しても動くように作ってあるので(ファイルを消すだけで
 *    アシストを丸ごと外せる)、関数があるかを typeof で確かめてから呼びます。
 *
 * @param {string} why - 🐛パネルに出す理由
 */
function kickSyncMetronome(why){

    if(typeof scheduleMetronomeBeats !== "function"){ return; }

    scheduleMetronomeBeats();

    // 【開発用調査ログ】(v233)1拍目に間に合ったかを、実機のログで確かめるため
    console.log("同期モード ③ ノリノリアシストの見張りを、すぐ1回動かしました(" + why + ")");

}

/**
 * 「続きから」のスタートで、開始の0.4拍前にアシストの印を外します(v233)。
 *
 * syncWarmup() が予約します。外した瞬間に見張りを1回動かすので、
 * 開始の瞬間の拍(1拍目)が約0.4拍前に予約されます。
 *
 * @param {Object} countdown - 予約した時の syncCountdown(この約束)
 */
function releaseSyncMetronome(countdown){

    // やめた・スタートし終えた・別の約束になった時は、何もしません
    if(syncCountdown !== countdown){ return; }

    /*
    追いかけている間に曲が止められて「頭出しで揃える」に回った時は、
    頭からと同じく、開始の後に任せます(syncFire → holdSyncMetronomeUntilStart)。
    */
    if(countdown.mode !== "chase"){ return; }

    countdown.metronomeReleased = true;

    kickSyncMetronome("続きから・開始の" + SYNC_METRONOME_RELEASE_BEATS + "拍前");

}

/**
 * 「頭から」のスタートで、開始の15ms後までアシストを黙らせ、その瞬間に
 * すぐ予約させます(v233)。
 *
 * 頭出しで揃える時は、音量を上げる瞬間(開始の約0.15秒前)にはまだ曲が
 * 止まっていて、開始の瞬間に予定の位置から進み出します。止まっている間に
 * 見張りが起きると、止まった位置から拍を計算して早めに予約してしまうので、
 * 進み出すまで待ちます(冒頭の【v233 1拍目のカチッ】の⚠️)。
 *
 * ⚠️ finishSyncStart() より**前に**呼ぶこと。あちらが syncCountdown を null に
 *    した瞬間に印が外れないよう、先に期限を入れておくためです。
 *
 * 【v241】一時停止から再開した時の合わせ直し(5-5)でも使います。その時は
 * label に「再開」と渡し、🐛パネルの言い方だけを変えます(動きは同じ)。
 *
 * @param {number} wPerfMs - 開始の瞬間(performance.now の物差し)
 * @param {string} [label] - 🐛パネルに出す場面の名前(省くと「頭から」)
 */
function holdSyncMetronomeUntilStart(wPerfMs,label){

    const untilMs = wPerfMs + SYNC_METRONOME_KICK_AFTER_MS;

    syncMetronomeHoldUntilMs = untilMs;

    setTimeout(function(){

        // 期限が入れ替わっていたら(次のスタートが来た等)、そちらに任せます
        if(syncMetronomeHoldUntilMs !== untilMs){ return; }

        syncMetronomeHoldUntilMs = 0;

        kickSyncMetronome((label || "頭から") + "・開始の" + SYNC_METRONOME_KICK_AFTER_MS + "ms後");

    },Math.max(0,untilMs - performance.now()));

}

/**
 * 開始の6秒前:曲を「音量0」で先に鳴らし始めます。
 * (v231までは「消音・音量0」。v232から消音は使いません)
 *
 * ------------------------------------------------------------
 * 【v230】2つのやり方
 *
 * v229までは「3秒前から先に鳴らし、その瞬間に狙いの位置へ頭出し」
 * でした。ところが頭出しの後、曲が実際に進み出すまでに時間がかかり、
 * そのぶんスタートが遅れていました。
 *
 *     竹弘の2台テストの「スタート位置の実測」
 *         Galaxy … 約 -160ms / XPERIA … 約 -250ms(どちらも遅れ)
 *
 * 遅れの量がスマホごとに違うので、2台の間にも差(約90ms)が出ます。
 * そこで v230 から、次の2つを使い分けます。
 *
 *   ① 追いかけて揃える("chase")… 狙いの位置の6秒手前に曲がある時
 *      (続きから鳴らす時など)。
 *      6秒前に「居るべき位置」から鳴らし始め、音量0のうちに速さの
 *      微調整でずれを取り返します。接続の助走とまったく同じ仕組みです
 *      (js/connect.js の startDeckChase)。
 *      **その瞬間は頭出しせず、音量を上げるだけ。** 頭出しをしないので、
 *      鳴り出しの遅れそのものが起きません。
 *
 *   ② 頭出しで揃える("seek")… 手前に6秒ない時(曲の頭から鳴らす時など)。
 *      曲の頭より前には戻れないので、追いかけは使えません。代わりに、
 *      開始の1.8秒前に**試しの頭出し**をして「頭出しから進み出すまでの
 *      待ち」をその場で測り、本番の頭出しをそのぶん早く命令します
 *      (syncProbeSeekLag)。同じ曲・同じスマホ・同じ操作なので、待ちは
 *      ほぼ同じになります(実測で1回の中のばらつきは±5ms)。
 *
 * ⚠️ 先に鳴らしている間は、ノリノリアシストも鳴りません(js/metronome.js が
 *    「同期スタートの準備中」として止める。isSyncWarmingUp)。速さを変えても
 *    アシストのカチッがよれることはありません。
 *    (v231までは曲を消音にして、アシストは「🔇 消音中」で止まっていました)
 */
function syncWarmup(){

    if(!syncCountdown || !syncCountdown.plan || syncCountdown.warmStarted){ return; }

    const countdown = syncCountdown;
    const plan = countdown.plan;
    const deck = audioPlayer;

    /*
    「先に鳴らしている最中」の印です。**曲を鳴らす(play)より前に**立てます。
    鳴り始めた瞬間にアシストが見に来ても、もう止まるようにするためです
    (isSyncWarmingUp)。
    */
    countdown.warmStarted = true;

    /*
    ⚠️ v232から、消音(🔇)は使わず、音量0だけにします。

    v231までは「消音・音量0」で先に鳴らし、スタートの瞬間に消音を戻して
    いました。ところが**鳴っている曲の消音を戻すと、曲の位置が約60ms先へ
    跳ぶ**ことが竹弘の実機で分かりました(冒頭の【v232 音の出口と消音】の
    確認B・確認C)。音量0なら、スタートの瞬間は音量を上げるだけで、曲の
    位置には何も起きません(接続の助走と同じ形)。

    竹弘が自分で🔇にしている時は、そのまま触りません(消音のまま走り出す)。
    音量は <audio> ではなく音量つまみ(GainNode)が持っています(js/deck.js)。
    */
    setDeckVolume(deck,0);

    const rate = getSyncDeckBaseRate(deck);

    /*
    開始まで、あと何秒か。ふつうは6秒ですが、準備に手間取って予約が
    遅れた時は短くなります。**その時の残りで位置を決める**のが要です
    (いつも6秒と決め打ちすると、遅れたぶん位置がずれます)。
    */
    const remainSec = (countdown.wPerfMs - performance.now()) / 1000;

    // 居るべき位置 = 狙いの位置 − 残り × 再生速度
    const startAtSec = plan.targetSec - remainSec * rate;

    /*
    追いかけて揃えるには、居るべき位置が曲の中にあり(0秒以上)、
    取り返す時間が残っている必要があります。
    */
    countdown.mode = (startAtSec >= 0 && remainSec >= SYNC_CHASE_MIN_SEC) ? "chase" : "seek";

    /*
    【v235】曲を止めていた位置を覚えておきます。やめた時に、ここへ戻すためです
    (restoreSyncPausedPosition。冒頭の【v235 やめた時の曲の位置】)。
    どのデッキの、どの曲の位置かも一緒に覚えます(曲が替わっていたら戻さないため)。

    ⚠️ すぐ下で位置を動かす**前に**覚えること。後だと、先に鳴らし始める位置
       (狙いの6秒ぶん手前)を覚えてしまいます。v234 までは、やめると曲が
       ちょうどその途中の位置に残っていました。
    */
    countdown.restoreDeck = deck;
    countdown.restoreTrack = getDeckTrack(deck);
    countdown.restoreSec = deck.currentTime;

    deck.currentTime = Math.max(0,startAtSec);

    const playing = deck.play();

    if(playing && typeof playing.catch === "function"){

        playing.catch(function(error){

            console.error("同期モード ③ 先に鳴らし始められませんでした :",error.name,error.message);

        });

    }

    if(countdown.mode === "chase"){

        countdown.chase = startDeckChase({

            deck  : deck,
            label : "同期モード ③ 先に鳴らす間の追いかけ補正",
            endSec: SYNC_CHASE_END_SEC,

            getRemainSec: function(){

                return (countdown.wPerfMs - performance.now()) / 1000;

            },

            /*
            居るべき位置 = 狙いの位置 + (今 − 狙いの瞬間) × 再生速度
            狙いの瞬間より前はマイナスになり、狙いの位置より手前を指します。
            measureSyncAlignment() の「予定の位置」と同じ式です(同じ物差し)。
            */
            getExpectedSec: function(baseRate){

                return plan.targetSec + (performance.now() - countdown.wPerfMs) / 1000 * baseRate;

            },

            isAlive: function(){

                // やめた・スタートし終えた・別の曲に替わった時は、もう追いかけません
                return syncCountdown === countdown && deck === audioPlayer;

            }

        });

        /*
        【v233】開始の0.4拍前に、ノリノリアシストの印を外してすぐ予約させます
        (releaseSyncMetronome。冒頭の【v233 1拍目のカチッ】)。

        1拍の長さはみんなのピッチから出します(scheduleSyncStart と同じ式)。
        受付番号は syncStartTimerIds に入れるので、やめた時・スタートし終えた時に
        ほかの予約と一緒に取り消されます。
        */
        const beatMs = 60000 / syncState.pitch;

        syncStartTimerIds.push(setTimeout(
            function(){ releaseSyncMetronome(countdown); },
            Math.max(0,countdown.wPerfMs - SYNC_METRONOME_RELEASE_BEATS * beatMs - performance.now())
        ));

    }
    else if(countdown.wPerfMs - performance.now() > SYNC_PROBE_LEAD_MS){

        // 頭出しで揃える:開始の1.8秒前に、試しの頭出しを予約します
        syncStartTimerIds.push(setTimeout(
            syncProbeSeekLag,
            countdown.wPerfMs - SYNC_PROBE_LEAD_MS - performance.now()
        ));

    }
    else{

        console.log(
            "同期モード ③ 試し頭出しの時間がありません : 予備の値 " + SYNC_SEEK_LEAD_MS + "ms で頭出しします"
        );

    }

    console.log(
        "同期モード ③ 開始の" + remainSec.toFixed(1) + "秒前 : 音量0で先に鳴らし始めました",
        "/ " + (countdown.mode === "chase"
            ? "追いかけて揃えます(その瞬間は頭出しなし)"
            : "頭出しで揃えます(試し頭出しで待ちを測る)")
    );

}

/**
 * デッキの「本来の」再生速度を返します(v230)。
 *
 * ⚠️ deck.playbackRate は、先に鳴らしている間は追いかけ補正で少し
 *    変わっていることがあります。だから曲のテンポとピッチから計算し
 *    直します(applyPitchToDeck と同じ式。js/connect.js の getTrackRate)。
 *
 * @param  {HTMLAudioElement} deck
 * @return {number} 再生速度
 */
function getSyncDeckBaseRate(deck){

    const track = getDeckTrack(deck);

    if(track){ return getTrackRate(track); }

    return deck.playbackRate || 1;

}

/**
 * 試しの頭出し:頭出しから曲が進み出すまでの待ちを、その場で測ります(v230)。
 *
 * 「頭出しで揃える」やり方(syncWarmup の【2つのやり方】②)でだけ使います。
 * 音量0で鳴らしている最中なので、試しに頭出ししても聞こえません。
 *
 * ------------------------------------------------------------
 * 【測り方】
 *
 * 試しの頭出しを命令した時刻を t0 とします。曲が「待ち」のあと進み
 * 出したなら、
 *
 *     位置 = 狙いの位置 + (今 − t0 − 待ち) × 再生速度
 *
 * なので、式を入れ替えて
 *
 *     待ち = (今 − t0) − (位置 − 狙いの位置) ÷ 再生速度
 *
 * これを3回測って平均します。結果で本番の頭出しの予約を取り直します。
 *
 *     本番の頭出しの命令 = 狙いの瞬間 − 待ち
 *     → 待ちのあと、ちょうど狙いの瞬間に狙いの位置から進み出す
 *
 * ⚠️ 測れなかった時は、予約を取り直さずに予備の値(14ms)のままにします。
 *    v229までと同じ動きになるだけで、スタートできなくなることはありません。
 */
function syncProbeSeekLag(){

    const countdown = syncCountdown;

    if(!countdown || !countdown.plan || countdown.mode !== "seek"){ return; }

    const deck = audioPlayer;
    const plan = countdown.plan;

    if(deck.paused){

        console.log("同期モード ③ 試し頭出し : 曲が止まっていたので見送り(予備の値 " + SYNC_SEEK_LEAD_MS + "ms)");

        return;

    }

    const rate = getSyncDeckBaseRate(deck);

    const probeAtMs = performance.now();

    deck.currentTime = plan.targetSec;

    const lags = [];

    let attempts = 0;

    const sample = function(){

        // やめた・スタートし終えた時は、何もしません
        if(syncCountdown !== countdown){ return; }

        attempts++;

        /*
        進み出しているかを確かめてから測ります(狙いの位置から30ms以上
        進んでいること)。まだ待ちの最中に測ると、待ちを短く見積もります。
        */
        if(!deck.paused && !deck.seeking && deck.currentTime > plan.targetSec + 0.03 * rate){

            lags.push((performance.now() - probeAtMs) - (deck.currentTime - plan.targetSec) / rate * 1000);

        }

        if(attempts < SYNC_PROBE_SAMPLE_COUNT){

            syncStartTimerIds.push(setTimeout(sample,SYNC_PROBE_SAMPLE_INTERVAL_MS));

            return;

        }

        applyResult();

    };

    const applyResult = function(){

        if(lags.length === 0){

            console.log("同期モード ③ 試し頭出し : 測れませんでした(予備の値 " + SYNC_SEEK_LEAD_MS + "ms)");

            return;

        }

        const meanMs = lags.reduce(function(a,b){ return a + b; },0) / lags.length;

        /*
        ありえない値は使いません。マイナスに少しだけ出るのは読み取りの
        誤差なので0として扱い、それより大きくマイナス・上限超えは捨てます。
        */
        if(meanMs < -20 || meanMs > SYNC_PROBE_MAX_LAG_MS){

            console.log(
                "同期モード ③ 試し頭出し : 測った待ち " + Math.round(meanMs) + "ms は範囲外なので使いません",
                "(予備の値 " + SYNC_SEEK_LEAD_MS + "ms)"
            );

            return;

        }

        const lagMs = Math.max(0,meanMs);

        countdown.seekLeadMs = lagMs;

        /*
        【v241】このスマホの「頭出しの待ち」として覚えておきます。一時停止から
        再開する時に、みんなの拍へ合わせ直すのに使います(5-5 の syncSeekLagMs)。
        */
        syncSeekLagMs = lagMs;

        // 本番の頭出しの予約を取り直します(狙いの瞬間 − 待ち)
        clearTimeout(countdown.fireTimerId);

        countdown.fireTimerId = setTimeout(
            syncFire,
            Math.max(0,countdown.wPerfMs - lagMs - performance.now())
        );

        syncStartTimerIds.push(countdown.fireTimerId);

        console.log(
            "同期モード ③ 試し頭出し : 頭出しから進み出すまで " + Math.round(lagMs) + "ms",
            "(" + lags.length + "回の平均 / " +
            Math.round(Math.min.apply(null,lags)) + "〜" + Math.round(Math.max.apply(null,lags)) + "ms)",
            "→ 本番の頭出しを、そのぶん早く命令します"
        );

    };

    syncStartTimerIds.push(setTimeout(sample,SYNC_PROBE_SAMPLE_START_MS));

}

/**
 * その瞬間:狙いの位置へ頭出しし、終わったら音量を上げます。
 *
 * 🎬頭出し接続の raiseHeadConnectVolume()(js/connect.js)と同じ3つの入口で
 * 待ちます(もう終わっていた / seeked が届いた / 0.1秒で時間切れ)。
 * 時間切れが無いと、万一 seeked が来なかった時に**永久に無音**になります。
 *
 * ------------------------------------------------------------
 * 【遅れの打ち消し】
 *
 * setTimeout は、スマホが忙しいと数ms〜十数ms遅れて起きます。
 * その遅れのぶん**頭出しの命令が遅れ**、そのままでは拍もそのぶん遅れます。
 *
 * そこで、遅れたぶんだけ**狙う位置を先へずらします。**
 *
 *     予定どおりなら … 狙いの位置 X へ頭出し
 *     10ms遅れたら   … X + 10ms × 再生速度 の位置へ頭出し
 *                      (本来その瞬間に鳴っているはずの位置)
 *
 * 拍が揃うかどうかは「その時刻に曲がどの位置にあるか」だけで決まるので、
 * これで遅れは丸ごと打ち消されます。聞こえ始めがそのぶん遅れるだけです。
 *
 * ⚠️ v224の途中までは、最後の40msを「時計を見張って待つ」書き方でした。
 *    その間は画面が固まるうえ、検証に使う見えないChromeでは時計が
 *    止まるため**永久に終わらない**ことが分かりました。位置をずらす方が
 *    画面を固めず、遅れがどれだけ大きくても効くので、こちらにしました。
 *
 *    ただし頭から鳴らす時は、ずらしたぶん曲の頭がわずかに欠けます
 *    (10ms遅れなら頭の10ms)。耳では分からない長さです。
 *
 * ------------------------------------------------------------
 * 【v230】「追いかけて揃える」やり方では頭出ししません
 *
 * 先に鳴らしている間に、曲はもう「居るべき位置」に揃っています
 * (syncWarmup の【2つのやり方】①)。ここで頭出しすると、せっかく
 * 揃えた位置にまた鳴り出しの遅れが入るので、**音量を上げるだけ**に
 * します(syncRaiseChased)。
 *
 * 「頭出しで揃える」やり方では、上の説明どおり頭出しします。命令を
 * 早める量は、試し頭出しで測った待ち(countdown.seekLeadMs)です。
 */
function syncFire(){

    if(!syncCountdown || !syncCountdown.plan){ return; }

    const countdown = syncCountdown;
    const plan = countdown.plan;
    const deck = audioPlayer;

    // 万一、先に鳴らし始めるのが間に合っていなかったら、ここで
    if(!countdown.warmStarted){ syncWarmup(); }

    if(countdown.mode === "chase"){

        if(!deck.paused){

            syncRaiseChased(countdown);

            return;

        }

        /*
        追いかけている間に、何かの理由で曲が止められていました。
        止まった曲の位置はもう居るべき位置ではないので、補正を止めて、
        下の「頭出しで揃える」やり方で鳴らします(予備の値14msで)。
        */
        if(countdown.chase){ countdown.chase.stop("曲が止まっていた"); }

        countdown.mode = "seek";

    }

    const issuedAtMs = performance.now();

    // 本来の命令の瞬間(狙いの瞬間 − 頭出しの待ち)から、どれだけ遅れたか
    const lateMs = issuedAtMs - (countdown.wPerfMs - countdown.seekLeadMs);

    const rate = getSyncDeckBaseRate(deck);

    /*
    遅れたぶん、狙う位置を先へずらします(上の【遅れの打ち消し】)。
    万一早く起きた(マイナス)時も同じ式で手前へずらせますが、曲の頭より
    前(0秒未満)には行けないので、0で止めます。
    */
    const seekToSec = Math.max(0,plan.targetSec + lateMs / 1000 * rate);

    deck.currentTime = seekToSec;

    let raised = false;

    const raise = function(why){

        if(raised){ return; }

        raised = true;

        deck.removeEventListener("seeked",onSeeked);

        const doneAtMs = performance.now();

        /*
        30msで音量を上げます(🎬と同じ上げ方)。
        ⚠️ v232から消音には触りません(先に鳴らす間も消音を使っていないため。
           syncWarmup のコメント)。
        */
        startFade(deck,0,1,CONNECT_HEAD_FADE_SEC);

        // 何かの理由で止められていた時の保険
        if(deck.paused){

            deck.play().catch(function(error){

                console.error("同期モード ③ 再生に失敗 :",error.name,error.message);

            });

        }

        console.log(
            "同期モード ③ スタートしました : 頭出しの待ち " + (doneAtMs - issuedAtMs).toFixed(0) + "ms(" + why + ")",
            "/ 頭出しを " + Math.round(countdown.seekLeadMs) + "ms 早く命令" +
            (countdown.seekLeadMs === SYNC_SEEK_LEAD_MS ? "(予備の値)" : "(試し頭出しで測った値)"),
            "/ 命令の遅れ " + formatSyncSignedMs(lateMs) + "(位置をずらして打ち消し済み)"
        );

        /*
        【v233】曲が予定の位置から進み出す(開始の15ms後)まで、ノリノリアシストを
        黙らせておき、その瞬間にすぐ予約させます(holdSyncMetronomeUntilStart)。
        ⚠️ finishSyncStart() より前に呼ぶこと(その関数のコメント)。
        */
        holdSyncMetronomeUntilStart(countdown.wPerfMs);

        finishSyncStart();

        measureSyncAlignment(deck,plan.targetSec,countdown.wPerfMs);

    };

    const onSeeked = function(){ raise("頭出し完了"); };

    if(!deck.seeking){

        raise("待ち不要");

        return;

    }

    deck.addEventListener("seeked",onSeeked);

    setTimeout(function(){ raise("時間切れ"); },CONNECT_HEAD_SEEK_WAIT_MAX_SEC * 1000);

}

/**
 * 「追いかけて揃える」やり方のスタート:音量を上げるだけです(v230)。
 *
 * 先に鳴らしている間に、曲はもう居るべき位置に揃っています。ここで
 * やるのは次の2つだけで、**曲の位置には一切触りません。**
 *
 *   1. 追いかけ補正を止めて、本来の速さに戻す
 *      (ふつうは0.5秒前に終わっていて、何もしない)
 *   2. 30msで音量を上げる(頭出しの時と同じ上げ方)
 *
 * ⚠️ v231までは2.で「消音を戻して」いました。その瞬間に曲の位置が約60ms先へ
 *    跳んでいたので(確認B 後半 +60ms / 🔇のままなら確認C -1ms)、v232から
 *    消音は使いません(冒頭の【v232 音の出口と消音】)。
 *
 * @param {Object} countdown - syncCountdown(この約束)
 */
function syncRaiseChased(countdown){

    const deck = audioPlayer;
    const plan = countdown.plan;

    // 1. 補正を止めて、本来の速さに戻します(音量を上げる前に必ず)
    if(countdown.chase){ countdown.chase.stop("開始の瞬間まで補正していた"); }

    const issuedAtMs = performance.now();

    // 2. 30msで音量を上げます(v232から消音には触らない)
    startFade(deck,0,1,CONNECT_HEAD_FADE_SEC);

    /*
    【v233】ふつうは開始の0.4拍前に、アシストの印をもう外してあります
    (releaseSyncMetronome)。スマホが忙しくてその予約が間に合わなかった時の
    保険に、ここで外してすぐ予約させます。1拍目(14ms後)に間に合わなくても、
    2拍目からは0.5秒待たずに予約されます。
    */
    if(countdown.metronomeReleased !== true){

        countdown.metronomeReleased = true;

        kickSyncMetronome("続きから・開始の瞬間(0.4拍前の予約が間に合わなかった)");

    }

    console.log(
        "同期モード ③ スタートしました : 頭出しなし(追いかけて揃えた曲の音量を上げるだけ)",
        "/ 音量を上げた時刻 狙いの瞬間から " + formatSyncSignedMs(issuedAtMs - countdown.wPerfMs),
        "(位置はもう揃っているので、ずれても聞こえ始めが前後するだけ)"
    );

    finishSyncStart();

    measureSyncAlignment(deck,plan.targetSec,countdown.wPerfMs);

}

/**
 * スタートした後の片付けです。同期モードの画面を閉じて、🕺ノリノリRunの
 * 画面を見せます(竹弘の指定「曲が再生開始されたら『ノリノリRun』
 * 再生画面を表示」)。
 *
 * ⚠️ closeSyncPanel() は使いません。あちらは「やっぱりやめた」時の
 *    閉じ方で、開いた時に鳴っていた曲を鳴らし直してしまうためです。
 */
function finishSyncStart(){

    /*
    【v248 段④】1拍目の瞬間(この約束の狙いの瞬間 wPerfMs)を控えます。
    走行タイマーをそこから数え始めるためです(下の showSyncLock)。
    ⚠️ すぐ下で syncCountdown を null にするので、その**前**に控えること。
    */
    const firstBeatPerfMs = (syncCountdown && isFinite(syncCountdown.wPerfMs) && syncCountdown.wPerfMs > 0)
        ? syncCountdown.wPerfMs
        : performance.now();

    /*
    追いかけ補正が残っていたら止めます(v230。ふつうは止まっています)。
    速さを変えたまま走り出すと、テンポがずれるためです。
    */
    if(syncCountdown && syncCountdown.chase){ syncCountdown.chase.stop(null); }

    syncStartTimerIds.forEach(function(id){ clearTimeout(id); });
    syncStartTimerIds = [];

    syncCountdown = null;

    releaseSyncWakeLock();

    stopSyncClock();
    stopSyncTempoSound();
    stopSyncMeasure();

    // 拍合わせ画面と、リードのカチッも止めます(v228。v229で拍合わせ画面に)
    closeSyncBeatScreen();
    stopSyncClockBeeps();

    syncRuler.stop();

    /*
    出口を休ませない信号は、少し重ねてから止めます(v232)。
    ここからは曲が鳴るので要りませんが、音量を上げる途中やスタート直後の
    位置の実測の間に、万一にも出口が休まないようにするためです
    (SYNC_KEEP_AWAKE_AFTER_START_MS のコメント)。
    */
    stopSyncKeepAwakeLater();

    if(syncPanelEl){ syncPanelEl.style.display = "none"; }

    syncState.wasPlaying = false;
    syncState.running = true;

    refreshSyncStartStep();

    /*
    【v248 段④】薄暗いロック画面を出し、走行タイマーを1拍目から数え始めます
    (js/sync-lock.js の showSyncLock。音量以外の操作をロックする)。
    ⚠️ typeof で確かめるのは、js/sync-lock.js が無い時(読み込めなかった時)にも
       スタートそのものは止めないためです。
    */
    if(typeof showSyncLock === "function"){ showSyncLock(firstBeatPerfMs); }

    /*
    【v249】少し待ってから、曲が本当に鳴っているかを確かめます(checkSyncStartedPlaying)。
    寝ずの番の札「同期スタートの待ち」は、そこで外します(ここではまだ外さない)。
    ⚠️ syncStartTimerIds には入れません(上で取り消し済みの、カウントダウンの予約の入れ物のため)。
    */
    if(syncStartCheckTimerId){ clearTimeout(syncStartCheckTimerId); }

    syncStartCheckTimerId = setTimeout(checkSyncStartedPlaying,SYNC_START_CHECK_MS);

}

/**
 * スタート後、曲の位置が予定どおりかを10回測って🐛パネルに出します。
 *
 * 予定の位置 = 狙いの位置 + (今 − 狙いの瞬間) × 再生速度
 * ずれ(ms)  = (実際の位置 − 予定の位置) ÷ 再生速度
 *             プラス … 予定より早い / マイナス … 予定より遅い
 *
 * ⚠️ これは「このスマホの中で、予定どおりに始められたか」の確かめです。
 *    2台の拍が本当に揃っているかは、耳で確かめます(ノリノリアシストの
 *    カチッが1つに重なって聞こえるか)。
 *
 * 【v241】一時停止からの再開(5-5)でも使います。その時は label で🐛パネルの
 * 見出しを変え、onReport で平均のずれを受け取ります(頭出しの待ちを直すため)。
 * どちらも省けば、今までどおりの動きです。
 *
 * @param {HTMLAudioElement} deck      - 鳴らし始めたデッキ
 * @param {number}           targetSec - 狙いの位置(曲の何秒目)
 * @param {number}           wPerfMs   - 狙いの瞬間(performance.now の物差し)
 * @param {string}           [label]   - 🐛パネルの見出し(省くと「同期モード ③ スタート位置の実測」)
 * @param {Function}         [onReport] - 測り終えた時に呼ぶ係。平均のずれ(ms)と回数を渡す
 */
function measureSyncAlignment(deck,targetSec,wPerfMs,label,onReport){

    // 本来の速さで測ります(v230。追いかけ補正の途中の値を拾わないため)
    const rate = getSyncDeckBaseRate(deck);

    const errors = [];

    const sample = function(){

        // 途中で曲が変わった・止まった時は、そこまでで打ち切ります
        if(deck !== audioPlayer || deck.paused){

            report("途中で曲が変わったか止まったため " + errors.length + "回で打ち切り");

            return;

        }

        const expectedSec = targetSec + (performance.now() - wPerfMs) / 1000 * rate;

        errors.push((deck.currentTime - expectedSec) / rate * 1000);

        if(errors.length < SYNC_MEASURE_COUNT){

            setTimeout(sample,SYNC_MEASURE_INTERVAL_MS);

        }
        else{

            report(SYNC_MEASURE_COUNT + "回");

        }

    };

    const report = function(note){

        if(errors.length === 0){ return; }

        const mean = errors.reduce(function(a,b){ return a + b; },0) / errors.length;

        console.log(
            (label || "同期モード ③ スタート位置の実測") + " : 予定とのずれ 平均 " + formatSyncSignedMs(mean),
            "(最小 " + formatSyncSignedMs(Math.min.apply(null,errors)) +
            " / 最大 " + formatSyncSignedMs(Math.max.apply(null,errors)) + " / " + note + ")",
            "※プラスは予定より早い、マイナスは遅い"
        );

        // 【v241】頼まれていれば、平均のずれを渡します(再開の頭出しの待ちを直すため)
        if(typeof onReport === "function"){ onReport(mean,errors.length); }

    };

    setTimeout(sample,SYNC_MEASURE_DELAY_MS);

}

/**
 * ミリ秒を「+12ms」「-3ms」の形にします(ログ用)。
 */
function formatSyncSignedMs(ms){

    const rounded = Math.round(ms);

    return (rounded >= 0 ? "+" : "") + rounded + "ms";

}

/**
 * カウントダウンを取りやめます(「やめる」・✕・①②の選び直し・時間切れ)。
 *
 * 先に鳴らし始めていたら止め、曲を止めていた位置へ戻し(v235)、音量を元に戻します。
 * ⚠️ 音量を1に戻し忘れると、次に▶を押した時に**無音のまま鳴ります。**
 * (v231までは消音も元に戻していました。v232から先に鳴らす間も消音を
 *  使わないので、戻すものがありません)
 *
 * ⚠️ 出口を休ませない信号(v232)は止めません。同期モードの画面は開いた
 *    ままで、すぐにもう一度時刻ボタンを押すことがあるためです。
 *
 * @param {string} notice - ③の下に出す知らせ(空なら出さない)
 */
function cancelSyncCountdown(notice){

    if(!syncCountdown){ return; }

    const countdown = syncCountdown;

    /*
    追いかけ補正を止めて、本来の速さに戻します(v230)。
    ⚠️ 戻し忘れると、次に▶を押した時に**少し速い(遅い)まま鳴ります。**
    */
    if(countdown.chase){ countdown.chase.stop(null); }

    syncCountdown = null;

    syncStartTimerIds.forEach(function(id){ clearTimeout(id); });
    syncStartTimerIds = [];

    // 🐛パネルの「取りやめました」の行に付け足す説明(v235。位置を戻したか)
    let restoredText = "";

    if(countdown.warmStarted){

        audioPlayer.pause();

        /*
        【v235】曲を止めていた位置へ戻します(冒頭の【v235 やめた時の曲の位置】)。
        ⚠️ 止めた**後**に戻すこと。鳴っている最中に戻すと、戻した所から
           また少し進んでしまいます。
        */
        restoredText = restoreSyncPausedPosition(countdown);

    }

    /*
    【v233】ノリノリアシストの印をもう外していたら(続きからで、開始の0.4拍前を
    過ぎていたら)、1拍目のカチッがもう予約されています。曲を止めた今、すぐ
    見張りを1回動かして取り消させます(曲が止まっているので、見張りは予約を
    取り消して終わる)。
    アシストは曲の 'pause' の知らせでも予約を取り消しますが(js/metronome.js の
    bindDeckEvent("pause"))、知らせは少し後に届きます。開始の直前にやめた時、
    その前に1拍目の時刻が来ないよう、念のためここですぐ取り消させます。
    ⚠️ 曲を止めた**後**に呼ぶこと。止める前だと、まだ鳴らしてよいと判断されます。
    */
    if(countdown.metronomeReleased === true){

        kickSyncMetronome("やめたので、予約したカチッを取り消す");

    }

    if(countdown.plan){ setDeckVolume(audioPlayer,1); }

    releaseSyncWakeLock();

    // 【v249】寝ずの番の札「同期スタートの待ち」も外します(曲を止めた後に)
    releaseSyncStartKeepAwake("カウントダウンを取りやめた");

    syncState.startNotice = notice || "";

    refreshSyncStartStep();

    console.log("同期モード ③ カウントダウンを取りやめました" + restoredText);

}

/**
 * カウントダウンをやめた時、曲を「止めていた位置」へ戻します(v235)。
 *
 * 戻す位置は、先に鳴らし始める直前(syncWarmup)に覚えたものです。
 *
 *     続きから … 竹弘が曲を止めた位置
 *     頭から   … 頭から鳴らす準備をする前の位置
 *                (一覧のトップの曲を載せた時は、載せた所 = 曲の頭)
 *
 * 詳しい経緯は冒頭の【v235 やめた時の曲の位置】。
 *
 * ⚠️ cancelSyncCountdown() が、曲を止めた**後**に呼びます。
 * ⚠️ 同じデッキに同じ曲が載っている時だけ戻します。
 *
 * @param  {Object} countdown - やめた syncCountdown(この約束)
 * @return {string} 🐛パネルの「取りやめました」の行に付け足す説明
 *                  (位置を覚えていなければ空。戻さなかった時はその理由)
 */
function restoreSyncPausedPosition(countdown){

    /*
    位置を覚えていなければ何もしません(先に鳴らし始める前にやめた時など。
    その時は、曲の位置にまだ触っていません)。
    ⚠️ isFinite(null) は true になるので(null は 0 と見なされる)、
       先に「数かどうか」を typeof で確かめます。
    */
    if(typeof countdown.restoreSec !== "number" || !isFinite(countdown.restoreSec)){ return ""; }

    const deck = audioPlayer;

    if(countdown.restoreDeck !== deck || getDeckTrack(deck) !== countdown.restoreTrack){

        return " : 曲が替わっていたので、位置は戻しません";

    }

    // 戻す前の位置(先に鳴らしていた所)も、🐛パネルに残します
    const fromSec = deck.currentTime;

    deck.currentTime = countdown.restoreSec;

    return " : 曲を止めていた位置(" + countdown.restoreSec.toFixed(2) + "秒)へ戻しました" +
           "(先に鳴らしていた位置 " + fromSec.toFixed(2) + "秒)";

}

/**
 * 画面を消さないようにお願いします(Screen Wake Lock)。
 *
 * 待っている間に画面が消えると、スマホがタイマーを止めてしまい、
 * 時刻に間に合わなくなるためです。使えないブラウザでは何もしません。
 */
async function requestSyncWakeLock(){

    try{

        if(navigator.wakeLock && !syncWakeLock){

            syncWakeLock = await navigator.wakeLock.request("screen");

        }

    }
    catch(error){

        console.warn("同期モード ③ 画面を消さないお願いができませんでした :",error.name,error.message);

    }

}

/**
 * 画面を消さないお願いを取り下げます(スタートした後・やめた時)。
 */
function releaseSyncWakeLock(){

    if(!syncWakeLock){ return; }

    const lock = syncWakeLock;

    syncWakeLock = null;

    lock.release().catch(function(){ /* すでに外れていても構いません */ });

}

/**
 * 寝ずの番(レイヤー5。js/keep-awake.js)に札「同期スタートの待ち」を掛けて、
 * すぐ起こしてもらいます(v249)。
 *
 * 時刻ボタンを押した時(人の操作の中)と、曲を用意し終えた時に呼びます。
 * 理由は定数 SYNC_START_KEEP_AWAKE_TAG のコメント(画面を消されても、開始の
 * 6秒前の play() が断られないように)。何度呼んでも札は1枚です。
 *
 * ⏸ の受け手は付けません(2つ目の null)。カウントダウンの間にイヤホンの ⏸ が
 * 届いた時は、今までどおりの ⏸ として扱われます(js/media-session.js)。
 * 曲がまだ止まっている間なら何も起きず、先に鳴らし始めた後なら曲が止まり、
 * 開始の瞬間に syncFire() の保険が鳴らし直します。
 *
 * 3つ目の true は「1.5秒待たずに、すぐ起こして」の頼みです(js/keep-awake.js の
 * hangKeepAwakeTag)。ボタンを押してすぐ電源ボタンを押されても間に合うように、
 * 人の操作の中で聞こえない曲を鳴らし始めます。
 *
 * ⚠️ typeof で確かめるのは、js/keep-awake.js が無い時(読み込めなかった時・将来
 *    外した時)にも、スタートそのものは止めないためです(releaseSyncKeepAwake と同じ)。
 */
function holdSyncStartKeepAwake(){

    if(typeof hangKeepAwakeTag !== "function"){ return; }

    hangKeepAwakeTag(SYNC_START_KEEP_AWAKE_TAG,null,true);

}

/**
 * 札「同期スタートの待ち」を外します(v249)。掛かっていなければ何もしません。
 *
 * @param {string} why - 外す理由(🐛パネルに出す)
 */
function releaseSyncStartKeepAwake(why){

    if(typeof removeKeepAwakeTag !== "function"){ return; }

    removeKeepAwakeTag(SYNC_START_KEEP_AWAKE_TAG,why);

}

/**
 * スタートの SYNC_START_CHECK_MS 後に、曲が本当に鳴っているかを確かめます(v249)。
 * finishSyncStart() が予約します。
 *
 *     鳴っている             … 札「同期スタートの待ち」を外すだけ
 *     止まっていて
 *       再開の約束がある     … 鳴った後に止められた(5-5 が約束を作った)。札を外すだけ
 *       再開の約束が無い     … ★スタートの play() が断られた(定数 SYNC_START_KEEP_AWAKE_TAG の
 *                              コメント)。ここで約束を作る(handleSyncPause)
 *
 * 【なぜ約束を作るのか】
 *
 * play() が断られた時は、曲が一度も鳴っていないので 'pause' の知らせが来ず、
 * 5-5 の「再開したら、みんなの拍に合わせ直す」約束ができません。そのまま
 * イヤホンの ▶ やロック画面のスライドで再開すると、**合わせ直さずに鳴り、
 * この人だけみんなの拍から外れます。** 約束を作れば、止めて再開した時と
 * 同じ道を通ります:
 *
 *     ・ロック画面は「⏸ 止めています(再開すると、みんなの拍に合わせ直します)」
 *     ・寝ずの番に札「同期の一時停止」が掛かり、イヤホン1回で再開できる(v245〜v247)
 *     ・再開したら、みんなの拍に合わせ直して鳴る(v241・v242)
 *
 * ⚠️ 札「同期スタートの待ち」は、約束を作った**後**に外します。先に外すと、
 *    寝ずの番が一度休んでから起き直す(1.5秒の待ち)ことになり、その間に
 *    また「画面が消えた無音のページ」になってしまうためです。
 */
function checkSyncStartedPlaying(){

    syncStartCheckTimerId = 0;

    /*
    同期モードを終えた・画面を開き直した(syncState.running が false)・次の
    カウントダウンが始まった時は、約束は作らず、札だけ外します
    (次のカウントダウンは、自分で同じ札を掛け直しています)。
    */
    if(isSyncResumeWanted() && audioPlayer.paused && !isConnectSilence() && !syncResume && !syncCountdown){

        console.warn(
            "同期モード : スタートの瞬間に曲が鳴りませんでした(画面が消えていて play() が断られた可能性)。" +
            "止めている扱いにします → イヤホンかロック画面のスライドで再開すると、みんなの拍に合わせ直します"
        );

        handleSyncPause();

    }

    if(syncCountdown){ return; }

    releaseSyncStartKeepAwake(audioPlayer.paused ? "スタート後に曲が止まっていた" : "曲が鳴り始めた");

}


// ==========================================================
// 5-3c. 音の出口を休ませない(v232)
// ==========================================================
/*
【何のための仕組みか】

Chrome は、アプリの音が30秒ほど無音のままだと、電池のために本物の
「音の出口」(スピーカー・イヤホンへの通り道)を休ませ、代わりの
タイマーで「音の時計」だけを進めます(のりの理解)。次に音を出した
瞬間に本物の出口を起こしますが、起きるまでの約0.2秒、作った音は
列に並んで待たされ、その間は音の時計も曲の位置も止まります。

竹弘の実機(2026-10-12)で、これが2か所に入り込んでいると分かりました
(冒頭の【v232 音の出口と消音】)。

    ② Bluetooth遅延 … 無音の後の1回目だけ、約0.2秒高く出る
    同期スタート    … 無音の後のスタートは、曲の位置が約0.2秒遅れる

→ 同期モードの画面を開いている間、**聞こえないごく小さな信号**を
  流し続けて、出口を休ませません。

【流す信号】

ずっと同じ値を出し続けるだけの「直流」です。ConstantSourceNode という
部品(決まった値を出し続ける Web Audio の部品)を使います。大きさは
SYNC_KEEP_AWAKE_LEVEL(0.0001 = −80dB)。なぜこの値かは、その定数の
コメントにあります。
(v239〜v240 の「音だけ消す」の間だけ −60dB にしていた経緯も、そこに残してあります)

⚠️⚠️ **ConstantSourceNode の値は、何もしないと1(最大)です。**
   必ず0から始めて、ゆっくり SYNC_KEEP_AWAKE_LEVEL まで上げること。
   間違えると「ボン」という大きな音が出ます。

【いつ流すか】

    流し始める … 同期モードの画面を開いた時(openSyncPanel)。
                 ②の測定・③のカチッ・④の時刻ボタンでも念のため呼ぶ
                 (流れていれば何もしない)
    止める     … ✕で閉じた時 / スタートして3秒後 / 画面が隠れた時
                 (電源ボタンで消した・別のアプリに切り替えた)
    また流す   … 画面が見えるようになった時(同期モードの画面が開いていれば)

画面が隠れた時に止めるのは、同期モードの画面を開いたままスマホを
しまっても、出口を動かし続けて電池を使い続けないようにするためです。

⚠️ close() は使いません(v157:音の回路を閉じると、次に音を出す時に
   「ブッ」というノイズが出た)。止めるのは信号の部品だけで、
   音の回路(deckAudioCtx)はそのままです。
*/

/**
 * 出口を休ませない信号を流し始めます(v232)。
 *
 * すでに流していれば何もしません(何度呼んでも1本だけ)。音の回路
 * (deckAudioCtx)がまだ無い時も何もしません。回路は人が画面に触れた
 * 操作の中でしか作れないので、その時にもう一度呼ばれます。
 */
function startSyncKeepAwake(){

    // スタート後の「3秒後に止める」予約が残っていたら取り消します(また使うので)
    if(syncKeepAwakeStopTimerId){

        clearTimeout(syncKeepAwakeStopTimerId);

        syncKeepAwakeStopTimerId = 0;

    }

    if(syncKeepAwakeNode || !deckAudioCtx){ return; }

    /*
    ConstantSourceNode が無い古いブラウザでは、何もしません。
    その時は v231 までと同じ動き(出口が休むことがある)になるだけで、
    同期モードそのものは使えます。
    */
    if(typeof deckAudioCtx.createConstantSource !== "function"){

        console.warn("同期モード : この端末では、音の出口を休ませない信号を流せません(今までどおり動きます)");

        return;

    }

    try{

        const node = deckAudioCtx.createConstantSource();

        const now = deckAudioCtx.currentTime;

        /*
        ⚠️ 最初は1(最大)なので、鳴らし始める前に必ず0にします。
        そこから SYNC_KEEP_AWAKE_RAMP_SEC 秒かけて、ゆっくり上げます。

            setValueAtTime(値,時刻)            … その時刻に、その値にする
            linearRampToValueAtTime(値,時刻)   … その時刻までに、まっすぐ
                                                  その値へ近づける
        */
        node.offset.value = 0;
        node.offset.setValueAtTime(0,now);
        node.offset.linearRampToValueAtTime(SYNC_KEEP_AWAKE_LEVEL,now + SYNC_KEEP_AWAKE_RAMP_SEC);

        node.connect(deckAudioCtx.destination);

        node.start();

        syncKeepAwakeNode = node;

        // 【開発用調査ログ】(v232)実機で「開いた時から流れていたか」を確かめるため
        console.log("同期モード : 音の出口を休ませないよう、聞こえない小さな信号を流し始めました");

    }
    catch(error){

        // 流せなくても、同期モードそのものは今までどおり使えます
        console.error("同期モード : 音の出口を休ませない信号を流せませんでした :",error.name,error.message);

    }

}

/**
 * 出口を休ませない信号を止めます(v232)。
 *
 * いきなり0にせず、SYNC_KEEP_AWAKE_RAMP_SEC 秒かけて0まで下げてから止めます
 * (ごく小さな値でも、段差は「プツ」の元になりうるため)。下げきる時刻に
 * 止める予約をするだけなので、ここで待つことはありません。
 */
function stopSyncKeepAwake(){

    if(syncKeepAwakeStopTimerId){

        clearTimeout(syncKeepAwakeStopTimerId);

        syncKeepAwakeStopTimerId = 0;

    }

    if(!syncKeepAwakeNode){ return; }

    const node = syncKeepAwakeNode;

    syncKeepAwakeNode = null;

    try{

        const now = deckAudioCtx.currentTime;

        /*
        予約してある変化(上げている途中など)を取り消し、今の値から
        0へ下げます。cancelScheduledValues は「この時刻より後の予約を
        取り消す」命令です。
        */
        node.offset.cancelScheduledValues(now);
        node.offset.setValueAtTime(node.offset.value,now);
        node.offset.linearRampToValueAtTime(0,now + SYNC_KEEP_AWAKE_RAMP_SEC);

        // 下げきった少し後に止め、止まったら配線を外します(部品を残さない)
        node.onended = function(){ node.disconnect(); };

        node.stop(now + SYNC_KEEP_AWAKE_RAMP_SEC + 0.01);

    }
    catch(error){

        // 止める予約に失敗しても、配線だけは外しておきます(鳴り続けないように)
        try{ node.disconnect(); }catch(ignore){ /* すでに外れていても構いません */ }

    }

    // 【開発用調査ログ】(v232)
    console.log("同期モード : 聞こえない小さな信号を止めました");

}

/**
 * スタートした後、少し待ってから信号を止めます(v232)。
 *
 * 待つ長さは SYNC_KEEP_AWAKE_AFTER_START_MS(3秒)。その間にもう一度
 * 同期モードの画面を開いた時は、startSyncKeepAwake() がこの予約を
 * 取り消すので、信号は流れたままになります。
 */
function stopSyncKeepAwakeLater(){

    if(syncKeepAwakeStopTimerId){ clearTimeout(syncKeepAwakeStopTimerId); }

    syncKeepAwakeStopTimerId = setTimeout(function(){

        syncKeepAwakeStopTimerId = 0;

        stopSyncKeepAwake();

    },SYNC_KEEP_AWAKE_AFTER_START_MS);

}

/**
 * 画面が隠れた・見えるようになった時に呼ばれます(v232)。
 *
 *     隠れた時       … 信号を止める(開いたまましまっても電池を使わない)
 *     見えた時       … 同期モードの画面が開いていれば、また流す
 *
 * ⚠️ 見えた直後は出口が休んでいることがあり、流し始めた瞬間に起こし直し
 *    (約0.2秒)が入ります。②を測る・時刻ボタンを押すのは人の操作なので、
 *    ふつうはそれより後になります。
 *
 * (v239〜v240 では「音だけ消す」の間は隠れても止めていませんでした。
 *  v241 で「音だけ消す」をやめたので、v232 の形に戻しています)
 */
function handleSyncKeepAwakeVisibility(){

    if(document.visibilityState === "hidden"){

        stopSyncKeepAwake();

        return;

    }

    if(syncPanelEl && syncPanelEl.style.display === "flex"){

        startSyncKeepAwake();

    }

}


// ==========================================================
// 5-4. 確認のポップ(v226)
// ==========================================================
/*
竹弘の要望(2026-09-27)で、③の役割ボタンと「決定」の後に
「ワンクッション」を入れるためのポップです。

ポップは c014.html に1つだけ用意してあり、出すたびに中の文字と
ボタンの数を書き換えて使い回します(同じ形のものを2つ作らない)。

⚠️ ブラウザ標準の confirm() / alert() は使いません。押されるまで
   JavaScriptが丸ごと止まり、リードランナーの音の予約(setInterval)まで
   止まってしまうためです。このポップなら、出している間も音は鳴り続けます。
*/

/**
 * 確認のポップを出します。
 *
 * ⚠️ title と message は innerHTML で入れます(<br> で改行位置を決めるため。
 *    日本語は放っておくと文字の途中で折り返すため)。**この関数に渡すのは、
 *    このファイルの中で決めた決まり文句だけ**にすること。曲名など外から
 *    来る文字を渡してはいけません。
 *
 * @param {Object}        options
 * @param {string}        options.icon       - 上の大きな絵文字
 * @param {string}        options.title      - 太字の問いかけ
 * @param {string}        options.message    - 下の小さな説明
 * @param {string}        options.okText     - 主役のボタンの文字
 * @param {string}        options.cancelText - もう1つのボタンの文字(空ならボタン1つ)
 * @param {Function|null} options.onOk       - 主役のボタンが押された時にすること
 */
function openSyncDialog(options){

    if(!syncDialogEl){

        // 万一ポップが見つからない時は、確認を飛ばして先へ進めます(止まらないように)
        if(typeof options.onOk === "function"){ options.onOk(); }

        return;

    }

    if(syncDialogIconEl){ syncDialogIconEl.textContent = options.icon || ""; }
    if(syncDialogTitleEl){ syncDialogTitleEl.innerHTML = options.title || ""; }
    if(syncDialogMessageEl){ syncDialogMessageEl.innerHTML = options.message || ""; }

    if(syncDialogOkBtn){ syncDialogOkBtn.textContent = options.okText || "OK"; }

    const hasCancel = !!options.cancelText;

    if(syncDialogCancelBtn){

        syncDialogCancelBtn.textContent = options.cancelText || "";
        syncDialogCancelBtn.style.display = hasCancel ? "" : "none";

    }

    // ボタンが1つの時は横いっぱいに(CSS の .sync-btn-row-single)
    if(syncDialogButtonsEl){
        syncDialogButtonsEl.classList.toggle("sync-btn-row-single",!hasCancel);
    }

    syncDialogOnOk = (typeof options.onOk === "function") ? options.onOk : null;

    syncDialogEl.style.display = "flex";

}

/**
 * 確認のポップを閉じます(「まだ」・✕で画面を閉じた時など)。
 */
function closeSyncDialog(){

    if(syncDialogEl){ syncDialogEl.style.display = "none"; }

    syncDialogOnOk = null;

}

/**
 * ポップの主役のボタン(「はい」「装着しました」)が押された時。
 *
 * 先にポップを閉じてから、頼まれていたことをします。順番を逆にすると、
 * 頼まれていたことの中で別のポップを出した時に、それをすぐ閉じてしまうためです。
 */
function acceptSyncDialog(){

    const onOk = syncDialogOnOk;

    closeSyncDialog();

    if(onOk){ onOk(); }

}


// ==========================================================
// 5-5. 同期スタート後の一時停止:再開したら、みんなの拍に合わせ直す(v241)
// ==========================================================
/*
【竹弘と決めたこと(2026-10-18)】

v239〜v240 では、同期スタート後のイヤホンの ⏸ を「音だけ消す ⇄ 戻す」に
していました(曲は裏で進むので、戻せばみんなと拍が揃ったまま)。ところが
2台の試験で、**イヤホンを2回タップしないと効かない**と分かりました。

    ・イヤホンは ⏸ と ▶ を自分で交互に送る(スマホの状態が変わったと
      知らされると、そこで合わせ直す)
    ・音だけ消すでは、スマホ側はずっと「再生中」のまま何も変わらない
    ・だからイヤホンは次に ▶ を送り、Chrome は「もう再生中」としてそれを
      このアプリへ渡す前に捨てる(Chromium の MediaNotificationController の onPlay)
    ・2回目の ⏸ でやっと届く

曲を進めたまま(Chrome から見て再生中のまま)では、この食い違いは直せません。
そこで v241 から、同期スタート後も**本当の一時停止**に戻し、

    **再開した時に、みんなの拍(③の基準)へ自動で合わせ直す**

ことにしました(予定していた「みんなの拍の物差し」の前倒し)。

    ・イヤホンは1回タップで効く(ひとりの時と同じ。v238)
    ・止めている間は電池をほとんど使わない(音の出口も休む。v238)
      → ⚠️ v245 で変わりました(下の【v245 止めている間は寝ずの番が起こしておく】)
    ・電話で Chrome が止めた後に鳴らし直した時も、同じように揃う
    ・時刻ボタンで合わせ直す手間も要らない
    ・止めている間は曲が進まない(みんな別の曲なので、拍さえ揃えばよい)

------------------------------------------------------------
【流れ】

  止めた(主役のデッキの 'pause')
    → 再開の約束(syncResume)を作り、止めた位置を覚える
    → 全体の音量つまみ(js/deck.js の 3-4)を0にしておく
      (どこから再開されても、合わせ直すまで音が漏れないように)

  鳴り始めた('play')… イヤホンの ▶・画面の ▶・電話の後に Chrome が
                       鳴らし直した・のり注入やマイピッチ設定を閉じた、のどれでも
    ⓪【v323】合わせる拍(曲のどこから鳴らすか)を決める(decideSyncResumeTarget)
         ・ふつうは「止めた位置の直後の拍」
         ・繋ぐ位置まで SYNC_RESUME_CONNECT_ROOM_SEC(8秒)ない所で止めていたら、繋ぐ位置の8秒前の拍まで戻る
           (下の【v323 繋ぐ位置の近くで止めた時・曲が最後まで鳴り終わった時】)
    ① 曲が実際に進み出すのを待つ(音の出口を起こす時間・鳴り出しの待ち)
    ② ⓪の拍を、みんなの拍の格子に乗せる瞬間を選ぶ
       (今から間に合う、いちばん近い格子の拍)
    ③ その瞬間より「頭出しの待ち」ぶん前に、その拍へ頭出しする
         【v324】拍ちょうどではなく、SYNC_RESUME_AIM_AHEAD_MS(40ms)先を狙って頭出しする
         (進みすぎの側に着けて、⑤で「遅くするだけ」で拍まで寄せるため。下の【v324 XPERIA は速くすると後から効く】)
    ④【v242】曲が動き出したら、音量0のまま位置を測って「揃ったか」を確かめる
         ・【v322】大きく外れていた(SYNC_RESUME_RESEEK_MS = 120ms 超)→ その場で測った
           頭出しの待ちで、次の格子の拍へもう一度頭出し(頭出しは最大 SYNC_RESUME_SEEK_MAX 回)
           【v324】120ms 超は「進みすぎ」の側だけ。40ms 先を狙っても遅れ側(−6ms より後ろ)に着いていたら、
           遅くするだけでは寄せられないので、やはり頭出しし直す
         ・【v322】それ以外 → ⑤へ
           (【v323】±12ms 以内でも⑤へ。v242〜v322 は ±12ms 以内ならすぐ音量を上げていたが、
            v322 の実機で、すぐ上げた3回のうち2回が、その端末のふだんより +28ms・+53ms 先にいた。
            頭出しの直後の測り方では、まだ位置の読みが落ち着いていない時がある。⑤で 0.1秒おきに
            2回続けて揃っているのを確かめてから上げる。そのぶん約0.3秒延びる)
    ⑤【v322】音量0のまま、速さを少し変えて寄せる(追いかけ補正。chaseSyncResume)
         【v324】遅くするだけ(速くはしない。js/connect.js の startDeckChase の opts.slowOnly)
         ・ずれが SYNC_RESUME_CHASE_OK_MS(±6ms)以内に2回続けて入ったら、本来の速さに戻して音量を上げる
         ・【v324】遅れ側(−6ms より後ろ)に2回続けて入ったら、もう遅くしても寄らないので、そのまま音量を上げる
           (数ms 遅れて聞こえ始める。速くして寄せると XPERIA で先へ行き過ぎるため)
         ・SYNC_RESUME_CHASE_MAX_MS(1.5秒)たっても入らなければ、そのまま音量を上げる(無音のままにしない)
    ⑥ 本来の速さのまま、伸び縮みの部品の遅れ(0.15秒)を待って、30msで音量を上げる(raiseSyncResume)
    → 同期スタートの「頭出しで揃える」(syncFire)を短くしたものに、接続の助走と同じ
      追いかけ補正(js/connect.js の startDeckChase)を足した形です

  【v322 なぜ⑤を足したのか】
  v321 の実機テスト(2026-12-13)で、再開位置の実測が S20 +15・+57・+58・−11 / S26 +16・+60・+14ms と
  ばらつき、2台の拍がそのたびに 40〜50ms 割れました(竹弘「停止解除して復帰した際、アシストが合ってない時がある」)。
  v312 より前は ±10ms 以内でした。新しい伸び縮み(v312)と音の出口のゆとり 大きめ(v315)で音の通り道が変わり、
  **頭出しのたびに着く位置が −23〜+66ms の間でばらつく**ようになったためと見ています(頭出しの直後から、
  曲の位置が経った時間より先へ進む = 「本当の待ち」がマイナスになる)。v242 のやり直し(もう一度頭出し)では、
  次の頭出しもまた別の所に着くので揃いません(S26:1回目 −23 → やり直して +68ms)。
  速さを変えて寄せるやり方は頭出しをしないので、新しいばらつきが生まれません
  (接続の助走はこのやり方なので、v315 の後も接続は ±5ms で揃っている)。

  竹弘の目標:**▶ から音が出るまで1秒に近づける**(それ以上だとタップミスと
  思って、もう一度押してしまうため)。見込みは、ふつう 0.4〜1秒ほど:

      出口を起こす(0.01〜0.5秒)+ 頭出しの待ち(25〜50ms)
      + 余裕(SYNC_RESUME_MIN_LEAD_MS)+ 次の格子の拍まで(0〜1拍。ピッチ130なら0〜0.46秒)
      + 確かめる時間(約0.1秒)。やり直した時は、さらに約0.5秒

  ⚠️ v322 から、2回目の頭出し(約0.5秒)の代わりに⑤で寄せる間が入ります。試験
     (sandbox/test-sync-resume-chase-v322.html)では、v321 の実機のずれ −23〜+68ms で 0.5〜1.2秒
     (平均 約0.8秒)・120ms 近いずれで 1.2〜1.5秒。だから🐛の「▶ から音が出るまで」は、ふつう
     1.0〜1.8秒になる見込みです(v321 の実機は 0.79〜1.02秒。竹弘の目標の1秒より長くなる)。
     実際に聞こえ始めるのは、それに伸び縮みの部品の遅れ(0.15秒。raiseSyncResume)を足した時です(v312 から同じ)。
     竹弘 OK 2026-12-13「直し方はOKです。先に直して下さい」。
     v322 の実機(2026-12-13 S20・S26・XPERIA)は、寄せた再開が 0.93〜1.49秒(時間切れの1回だけ 1.89秒)。
     【v323】ずれが最初から ±12ms 以内の時も⑤を通るようにしたので(上の④)、その時は v322 の 0.27〜0.43秒が
     0.6〜0.8秒ほどになる見込みです(⑤が2回測るまで約0.3秒。sandbox/test-sync-resume-v323.html)。
     v323 の実機(2026-12-13)は、GALAXY 0.68〜1.38秒・XPERIA 0.79〜1.65秒(時間切れの2回は 2.1秒)。
     【v324】40ms 先に着けてから遅くして寄せるので、⑤が平均で 0.3〜0.4秒ほど長くなる見込みです
     (下の【v324 …】)。試験(sandbox/test-sync-resume-v324.html の K-2。頭出しの着く所を v323 の実機の
     −40〜+66ms でばらつかせた)では、③の頭出しから音を出すまで 0.43〜1.33秒(平均 約0.94秒)。
     だから🐛の「▶ から音が出るまで」は、ふつう 1.0〜1.8秒ほどになる見込みです(v323 の GALAXY は 0.68〜1.38秒)。

  【v324 XPERIA は速くすると後から効く】
  v323 の実機(2026-12-13)で、XPERIA だけが再開のたびに、ほかの2台より約70ms 早く鳴ることがありました
  (竹弘「XPERIAで一時停止、再開でズレが発生しました」)。🐛 を並べると、寄せ方の向きではっきり分かれていました。

      XPERIA で速くして寄せた(+5.4%・+7.2%)… 寄せている1.5秒の間、ずれが −10ms のまま縮まず時間切れ。
                                             音を出した後の実測は +58・+57ms(速くした分 ≒ 1.5秒 × 4〜5% が、後からまとめて効いた)
      XPERIA で速くして寄せた(+6.6%)       … 揃うまで1.4秒かかり、音を出した後に −20 → +12ms と動いた
      XPERIA で遅くして寄せた(−13.6%・−7.6%)… 0.5〜0.6秒で揃い、実測 −14・−17ms(ふだんどおり)
      GALAXY(S20・S26)                     … 速くしても遅くしても、すぐ効く(23回とも揃った)

  v322 のログも同じ形でした(XPERIA の速くした2回〔再開の時間切れ・「続きから」のスタート〕は後から先へ行き過ぎ、
  遅くした2回は合った)。合わせて、XPERIA で速くした5回は全部ずれ、遅くした4回は全部合っています。
  Chrome の中の理由は分かりません(速さを上げた分が、曲の位置の読みに1秒以上遅れて表れる)。

  そこで v324 から、再開では速くして寄せるのをやめ、遅くするだけで寄せます。そのために③で 40ms 先を狙って
  頭出しし、進みすぎの側に着けます(竹弘 OK 2026-12-13「１.2.ALLOK」)。頭出しの着く所のばらつきは −40〜+66ms
  (v322・v323 の実機)なので、40ms 先を狙えば、ほぼ必ず進みすぎの側(0〜+106ms)に着きます。
  遅れ側に着いた時は④で頭出しし直し、それでも遅れ側なら、速くせずにそのまま音を出します(その分だけ遅れて
  聞こえ始める。2回とも 46ms 以上遅れて着いた時だけなので、v322・v323 の実機の着き方では起きない見込み)。

  ⚠️ 同期スタートの「続きから」(先に鳴らす間の追いかけ補正)も、XPERIA で同じ形になります(v322 で +26ms)。
     今回は再開だけを直し、「続きから」は「みんなの拍の物差し」の時に一緒に見ます。
     接続の助走は、寄せる時間が十数秒あるので、後から効いても最後には揃っています(v323 の XPERIA:★接続 3ms)。

  【v323 繋ぐ位置の近くで止めた時・曲が最後まで鳴り終わった時】
  v322 の実機(2026-12-13)で、XPERIA が繋ぐ位置の 0.2秒前(助走の途中)で止まりました。v241〜v322 は
  「止めた位置の直後の拍が、もう繋ぐ位置より後」なら合わせ直さなかったので、
      ・再開しても合わせ直さない(止めていた時間の分だけ、みんなの拍とずれたまま鳴る)
      ・止めた時に繋ぐ準備も取りやめているので、繋がずに繋ぐ位置を過ぎる
      ・その後に止めて再開しても、繋ぐ位置より後なので、やはり合わせ直さない(3回)
      ・曲が最後まで鳴り終わり、次の曲は頭から鳴る(「違う曲」なので合わせ直さない)
  となり、約1分 XPERIA だけずれていました(竹弘「3端末の一時停止、再開を繰り返した所ズレました」)。
  v323 から、合わせる拍を decideSyncResumeTarget で次のように決めます(竹弘 OK 2026-12-13)。

      止めた位置が繋ぐ位置より前で、直後の拍から繋ぐ位置まで 8秒(SYNC_RESUME_CONNECT_ROOM_SEC)ない
          → 繋ぐ位置の8秒前の拍まで戻して合わせる。その後はいつもどおり助走して繋ぐ。
            止めた所の数秒前(最大で8秒と1拍ほど)が、もう一度聞こえる
            (みんなは別々の曲を聴いているので、曲が少し戻っても、拍さえ揃えばよい)
      止めた位置が繋ぐ位置より後(繋ぎそこねた後だけ起きる)・🎬頭出し接続(繋ぐのは曲の終わり)
          → 直後の拍で合わせる(曲の終わりまで、みんなの拍に乗ったまま鳴る)。
            ただし曲の終わりまで SYNC_RESUME_CHASE_ROOM_SEC(3秒)ないなら合わせない(すぐ終わって、下へ)
      曲が最後まで鳴り終わって、次の曲が頭から始まった(繋ぎそこねた時の受け皿)
          → 鳴り終わった時の 'pause' で作った約束を、次の曲に付け替えて合わせる
            (handleSyncPause の atSongEnd・handleSyncPlay)。曲の頭の1秒ほどは音量0のまま過ぎる。
            1曲ループで同じ曲がまた頭から鳴った時・鳴り終わった曲の ▶ を押した時も同じ

  8秒の理由:合わせ直しに最大約2秒(格子の拍まで 0〜1拍 + 確かめる時間 + ⑤の1.5秒)かかり、その後に
  助走(js/connect.js)が最低3秒(CONNECT_MIN_PRE_ROLL_SEC)と、助走の追いかけ補正の時間が要るため。
  (v322 の実機で、繋ぐ位置の約10秒前で止めた S20 は、合わせ直し → 助走 8.77秒 → 繋ぎのずれ +1ms だった)

  ⚠️ 戻す時は、鳴り始めた瞬間(handleSyncPlay)に、音量0のまま先に8秒前の拍へ移しておきます。
     止めた位置(繋ぐ位置のすぐ手前)のまま鳴らすと、合わせ直している最中に js/connect.js が助走を始めて
     「あと◯秒で繋ぐ」を予約し、その予約は③で戻しても置き直されないので、音を上げる前に繋いでしまうためです
     (主役のデッキが替わり、音量0のまま約束が残る)。

  ⚠️ v241 の実機テスト(2026-10-18)で、XPERIA は頭出しの待ちが再開のたびに
     26〜112ms とばらつき、再開位置が +11 / +15 / −87 / +59ms と外れました
     (GALAXY は 18〜20ms で毎回ほぼ同じ・±8ms)。竹弘の「XPERIA が少しずつ
     遅れて来る」はこれでした。読みどおりに揃う前提をやめ、**音を出す前に
     確かめる**ようにしたのが v242 です。確かめている間に合わせた拍(③)は
     音量0のまま過ぎるので、聞こえ始めは拍の少し後(約0.1秒後)からになります。

------------------------------------------------------------
【なぜ全体の音量つまみで消しておくのか】

合わせ直している最中(音量0で鳴っている間)に竹弘がまた ⏸ や ■ を押すと、
止める前の取りやめ(js/connect.js の prepareUserPause → cancelConnect)が
**主役のデッキの音量つまみを1に戻します。** その直後に曲が止まるまでの
ほんの一瞬、音が漏れます(v239 の試験の「■ で一瞬カチッと曲が聞こえた」と
同じ形)。全体のつまみはその後ろにあるので、ここを0にしておけば漏れません。
止めた後にノリノリアシストが鳴らしきるカチッ(v180)の残りも、一緒に消えます。

------------------------------------------------------------
【頭出しの待ち(このスマホの値)】

頭出しを命令してから、曲が狙いの位置から進み出すまでの待ちです
(GALAXY 約25ms / XPERIA 約50ms。同期スタートの「試し頭出し」の実測)。

    ・同期スタートで試し頭出しをしていれば、その値を使う(syncProbeSeekLag)
    ・無ければ予備の値(SYNC_SEEK_LEAD_MS = 14ms)で頭出しする
    ・【v242】頭出しのたびに、④で本当の待ちを測り、次に使う値にする
      (v241 は「再開した後の位置の実測」から直していましたが、XPERIA のように
       毎回ばらつく機種では振り回されたので、④の測った値に替えました)

------------------------------------------------------------
【合わせ直さない時(今までどおり、すぐ音を出す)】

    ・同期スタートの前 / 🕺ノリノリRunでない / ③の基準が無い
    ・止めた時と違うデッキ・違う曲が鳴り始めた(曲をタップした・⏭ など)
      (【v323】曲が最後まで鳴り終わって次の曲が始まった時は、付け替えて合わせる。上の【v323 …】)
    ・ノリ注入されていない曲(拍の位置が分からない)
    ・【v323】繋ぐ位置より後(または🎬頭出し接続)で止めていて、直後の拍から曲の終わりまで3秒ない
      (v241〜v322 は「直後の拍が、もう繋ぐ位置(endTS)より後」なら合わせなかった。上の【v323 …】)

⚠️ 次の一時停止は、竹弘が止めたものではないので約束を作りません。
    ・🎬頭出し接続の無音で、先行曲が止まる時(isConnectSilence)
    ・同期モードの画面を開く時(syncPanelOpening。走り直しは画面の側で決める)
    ・同期スタートの準備中(syncCountdown)

⚠️ 🎬頭出し接続の無音の間に竹弘が止めた時は、まだ合わせ直せません
   (先行曲がもう止まっていて、'pause' の知らせが来ないため)。
   「次の曲の頭で止めて待たせる」直しを、ひとりの時と一緒に次の版で入れます
   (その時は、ここで同期スタートの「頭から」と同じ合わせ直しをする)。

------------------------------------------------------------
【v245 止めている間は寝ずの番(レイヤー5)が起こしておく】

v242 の実機テスト(2026-10-18)で、XPERIA は止めて画面を消すと約2〜5分で
Chrome がページを凍結し、イヤホンの ▶ が届かなくなりました。そこで止めている
間は、寝ずの番(js/keep-awake.js)に札(SYNC_KEEP_AWAKE_TAG)を掛けます。

    止めて1.5秒後 … 寝ずの番が聞こえない曲(−60dB)を鳴らす。Chrome から見て
                    再生中になる(凍結しない・イヤホンの ⏸ が届く)
                    (v246。v245 は「再生中」と名乗るだけで、イヤホンが全く効かなかった)
    ⏸ が届いた    … 寝ずの番が聞こえない曲を止め、0.2秒後に resumeSyncByPauseKey を呼ぶ
                    → 曲を鳴らす → ここ(handleSyncPlay)で合わせ直す(今までどおり)
    鳴り始めた・取りやめた … 札を外す

⚠️ 起こしている間は、曲を鳴らしている時と同じくらい電池を使います
   (止め忘れの保険は120分。js/keep-awake.js の KEEP_AWAKE_MAX_MIN)。
⚠️ 実験の版です。うまく行かない時の代わりの案は js/keep-awake.js の冒頭。

------------------------------------------------------------
【接続の準備が途中で始まっていたら】

曲の終わり近くで再開すると、合わせ直している間(音量0)に、次の曲へ繋ぐ
助走が始まることがあります(js/connect.js が timeupdate で見張っている)。
その助走は、頭出しする**前の**位置を元に予約されているので、頭出しすると
接続がずれます。そこで音量を上げる時に取りやめ(cancelConnect)、頭出しした
後の位置で助走をやり直してもらいます(■ で止めて再開した時と同じ)。
*/

/*
再開する時、頭出しの命令をいつまでに出せればよいかの余裕(ms)。
選ぶ格子の拍は「今 + 頭出しの待ち + この余裕」より後の拍です。
setTimeout の遅れ(数ms〜十数ms)を吸収するための余裕で、長いほど
▶ から音が出るまでが延びます(竹弘の目標は1秒)。
*/
const SYNC_RESUME_MIN_LEAD_MS = 80;

/*
再開した後、曲が実際に進み出すのを待つ時の、見に行く間隔(ms)と上限(ms)。
上限を過ぎても進み出さなければ、待たずに次へ進みます(止まったままには
しないため)。上限は、出口を起こす実測の最大(約0.46秒。v238)に余裕を持たせた値です。
*/
const SYNC_RESUME_POLL_MS = 20;
const SYNC_RESUME_WAIT_MAX_MS = 1500;

/*
「進み出した」とみなす目安(実秒):鳴り始めた位置から、これだけ進んだら。
出口が起きる前や鳴り出しの待ちの間は、曲の位置が止まったままなので見分けられます。
*/
const SYNC_RESUME_MOVED_SEC = 0.03;

/*
【v242】頭出しの後に「揃ったか」を確かめる時の決めごと(冒頭の【流れ】④)。

    (v242〜v322 にあった SYNC_RESUME_VERIFY_OK_MS〔±12ms 以内ならすぐ音量を上げる〕は、v323 で外しました。
     ±12ms 以内でも⑤で2回確かめてから上げます。理由は冒頭の【流れ】④)
    SYNC_RESUME_SEEK_MAX           … 頭出しの回数の上限(最初の1回 + やり直し)。
                                     やり直すたびに約0.5秒延びるので、竹弘の目標(1秒)と
                                     相談して2回まで。
                                     (v322)やり直すのは、ずれが SYNC_RESUME_RESEEK_MS を超えた時だけ。
                                     それより小さいずれは、頭出しせずに速さで寄せる(冒頭の【流れ】⑤)
    SYNC_RESUME_VERIFY_MOVED_SEC   … 頭出しした位置から、これだけ(実秒)進んでから測る
                                     (動き出した直後は位置の読みがまだ落ち着かないため)
    SYNC_RESUME_VERIFY_SAMPLES     … 何回測って平均するか
    SYNC_RESUME_VERIFY_INTERVAL_MS … 測る間隔(ms)
    SYNC_RESUME_VERIFY_WAIT_MAX_MS … 頭出しから、この時間(ms)たっても曲が動き出さなければ、
                                     確かめるのをあきらめて音量を上げる(無音のままにしない)
*/
const SYNC_RESUME_SEEK_MAX = 2;
const SYNC_RESUME_VERIFY_MOVED_SEC = 0.03;
const SYNC_RESUME_VERIFY_SAMPLES = 2;
const SYNC_RESUME_VERIFY_INTERVAL_MS = 30;
const SYNC_RESUME_VERIFY_WAIT_MAX_MS = 800;

/*
【v322】確かめて外れていた時に、速さを少し変えて寄せる時の決めごと(冒頭の【流れ】⑤・chaseSyncResume)。

    SYNC_RESUME_RESEEK_MS      … ずれがこれ(ms)を超えた時だけ、寄せずにもう一度頭出しする。
                                 v321 の実機の頭出しのばらつきは −23〜+66ms。XPERIA は頭出しの待ちそのものが
                                 長くばらつき、−183ms 外れたことがある(v246)。そういう大外れは、測った待ちで
                                 頭出しし直した方が早い(v242 のやり直しは、この時のためにそのまま残す)
                                 【v324】進みすぎの側だけで使う(遅くするだけで 1.5秒以内に寄せられるのは、約 +120ms まで)。
                                 遅れ側は −SYNC_RESUME_CHASE_OK_MS より後ろなら、大きさに関係なく頭出しし直す
                                 (遅くするだけでは寄せられないため。冒頭の【流れ】④)
    SYNC_RESUME_CHASE_TICK_MS  … 何msごとに測って速さを変えるか(接続の助走は 200ms。音を出すまでを
                                 短くしたいので細かく)
    SYNC_RESUME_CHASE_TAU_SEC  … ずれを縮める速さ(秒)。0.3秒なら、ずれが30msの時に10%速く(遅く)する
                                 (接続の助走は 0.8秒。音量0なので速く寄せても聞こえない)
    SYNC_RESUME_CHASE_MAX_DEV  … 速さを変える上限(±15%)。1秒で約150msぶん寄せられる。
                                 位置の読み取りのばらつき(±4ms ほど)が速さに効くのは ±1.3% ほどで、上限には届かない
    SYNC_RESUME_CHASE_OK_MS    … ずれがこれ(ms)以内に入ったら「揃った」
    SYNC_RESUME_CHASE_OK_COUNT … 何回続けて入ったら音量を上げるか(1回だけだと、読み取りのばらつきで
                                 たまたま入っただけのことがあるため)
    SYNC_RESUME_CHASE_MAX_MS   … 寄せ始めてから、この時間(ms)たっても揃わなければ、そのまま音量を上げる
                                 (無音のままにしない。15% で 1.5秒なら約200ms 寄せられるので、ふつうは届く)
    SYNC_RESUME_CHASE_ROOM_SEC … 繋ぐ位置まで、これ(実秒)より近い時は寄せずに音量を上げる。寄せている間に
                                 次の曲へ繋がると、主役のデッキが替わって音量0のまま残るため
                                 (寄せる時間の上限 1.5秒 + 余裕)
                                 (v323)繋ぐ位置を過ぎてから止めた時・🎬頭出し接続の時は「繋ぐ位置」の代わりに
                                 曲の終わりで数える(resume.limitSec)。直後の拍から曲の終わりまでこれより短ければ、
                                 合わせ直しそのものをしない(すぐ曲が終わり、次の曲で合わせる。冒頭の【v323 …】)
*/
const SYNC_RESUME_RESEEK_MS = 120;
const SYNC_RESUME_CHASE_TICK_MS = 100;
const SYNC_RESUME_CHASE_TAU_SEC = 0.3;
const SYNC_RESUME_CHASE_MAX_DEV = 0.15;
const SYNC_RESUME_CHASE_OK_MS = 6;
const SYNC_RESUME_CHASE_OK_COUNT = 2;
const SYNC_RESUME_CHASE_MAX_MS = 1500;
const SYNC_RESUME_CHASE_ROOM_SEC = 3;

/*
【v324】再開の頭出しで、合わせる拍より何ms 先を狙うか(実時間の ms。冒頭の【v324 XPERIA は速くすると後から効く】)。

進みすぎの側に着けて、⑤で「遅くするだけ」で拍まで寄せるためです。頭出しの着く所のばらつきは −40〜+66ms
(v322・v323 の実機)なので、40ms 先なら、ほぼ必ず進みすぎの側(0〜+106ms)に着きます。
大きくするほど遅れ側に着きにくくなりますが、寄せる時間(▶ から音が出るまで)が延びます
(⑤の速さの決め方〔SYNC_RESUME_CHASE_TAU_SEC 0.3秒〕で、40ms を ±6ms 以内へ寄せて2回確かめるまで約0.7〜0.9秒。
sandbox/test-sync-resume-v324.html の B)。
⚠️ 狙うのは頭出しの位置だけです。④⑤の「居るべき位置」は合わせる拍のまま(ずらさない)なので、
   ④で測るずれは、ちょうどに着けば +40ms と出ます。
*/
const SYNC_RESUME_AIM_AHEAD_MS = 40;

/*
【v323】繋ぐ位置の近くで止めた時に、どこまで戻して合わせるか(実秒。冒頭の【v323 繋ぐ位置の近くで止めた時…】)。

止めた位置の直後の拍から繋ぐ位置まで、これより短ければ、繋ぐ位置のこの秒数前の拍まで戻して合わせます。
合わせ直し(最大約2秒)の後に、助走(最低3秒)と助走の追いかけ補正の時間を残すための長さです。
長くするほど、戻って聞こえ直す所が長くなります(最大で、この秒数と1拍ほど)。
*/
const SYNC_RESUME_CONNECT_ROOM_SEC = 8;

/*
【v245】寝ずの番(レイヤー5。js/keep-awake.js)に掛ける札の名前。

同期スタート後に止めている間、寝ずの番に起きていてもらいます
(XPERIA では、止めて画面を消すと約2〜5分で Chrome がページを凍結し、
イヤホンの ▶ が届かなくなったため。竹弘の実機 2026-10-18)。

    止めた('pause')     … 札を掛ける(handleSyncPause)
    鳴り始めた('play')  … 札を外す(handleSyncPlay)
    取りやめた          … 札を外す(cancelSyncResume)

寝ずの番が起こしている間は、聞こえない曲が鳴っていて Chrome から見て再生中
なので、イヤホン・通知の ⏸ が届きます。それを「再開して」の合図として受け取るのが
下の resumeSyncByPauseKey() です(くわしくは js/keep-awake.js の冒頭)。
(v245 は曲を鳴らさずに「再生中」と名乗るだけにして、イヤホンが全く効かなくなった。
 v246 で聞こえない曲を本当に鳴らす形に直した)
*/
const SYNC_KEEP_AWAKE_TAG = "同期の一時停止";

/*
再開の約束(v241)。null = 約束なし。

    phase      … "paused"(止まっていて、鳴り始めを待っている)/
                 "aligning"(鳴り始めて、みんなの拍に合わせ直している最中)
    deck       … 止めたデッキ
    track      … 止めた曲(libraryMap の中身)
    pausedSec  … 止めた位置(曲の何秒目)
    playAtMs   … 鳴り始めた時刻(performance.now。▶ から音が出るまでを測る)
    movedAtMs  … 曲が進み出したのを確かめた時刻
    moved      … 本当に進み出したか(false = 待ちきれずに先へ進んだ)
    targetSec  … 合わせ直す拍(曲の何秒目。止めた位置の直後の拍)
    wPerfMs    … その拍を鳴らす瞬間(みんなの拍 − 自分の遅延)
    lagMs      … 使った頭出しの待ち
    seekCount  … 【v242】何回頭出ししたか(SYNC_RESUME_SEEK_MAX まで)
    firstLagMs … 【v242】最初の頭出しで使った待ち(🐛パネル用)
    firstLagMeasured … 【v242】その待ちが測った値か(false = 予備の値。🐛パネル用)
    checks     … 【v242】確かめた結果の控え(🐛パネル用の文字)
    timerIds   … 予約した setTimeout の番号(取り消す時に使う)
    chase      … 【v322】速さで寄せている係(js/connect.js の startDeckChase が返すもの)。null = 寄せていない。
                 止める時は clearSyncResumeTimers が一緒に止めます(速さも本来の値へ戻る)
    atSongEnd  … 【v323】曲が最後まで鳴り終わって止まった時の約束か(次の曲が頭から始まったら、付け替えて合わせる。
                 付け替えたら false に戻す)
    limitSec   … 【v323】合わせ直しを邪魔されずに続けられる所(曲の何秒目)。繋ぐ位置、または曲の終わり。
                 寄せてよいか(chaseSyncResume)・やり直す拍がはみ出していないか(syncResumeFire)を見るのに使う
    note       … 【v323】合わせる拍を、ふつうと違う決め方にした時の説明(🐛パネル用の文字。ふつうは "")

⚠️ isSyncWarmingUp() は、これが null でない間 true を返します
   (止めている間・合わせ直している間は、ノリノリアシストを鳴らさない)。
*/
let syncResume = null;

/*
このスマホの「頭出しの待ち」(ms)。null = まだ測っていない。
同期スタートの試し頭出し(syncProbeSeekLag)と、【v242】再開の頭出しのたびに
その場で測った値(verifySyncResume)で置き換えます。
*/
let syncSeekLagMs = null;

/**
 * 同期スタートした後の🕺ノリノリRunで、③の基準があるかを返します(v241)。
 * (止めた時に約束を作るか・鳴り始めた時に合わせ直すか、の共通の条件)
 *
 * @return {boolean}
 */
function isSyncResumeWanted(){

    return syncState.running && isNoriRunMode && syncAnchorPerfMs !== null;

}

/**
 * 曲の中で、ある位置の「直後の拍」(曲の何秒目)を返します(v241)。
 *
 * buildSyncResumePlan()(同期スタートの「続きから」)と同じ求め方です。
 * あちらは繋ぐ位置まで20秒ない時に断る決まりがあるので、ここでは使わず
 * 計算だけを同じ式で書いています。
 *
 * @param  {Object} track - 曲(ノリ注入済み)
 * @param  {number} sec   - 位置(曲の何秒目)
 * @return {number} 直後の拍の位置。計算できない時は NaN
 */
function findSyncNextBeatSec(track,sec){

    // 走る1拍の長さ(曲の秒)。(v276)buildSyncResumePlan と同じく、拍倍率の入った走る1拍
    const beatSongSec = getRunnerBeatSongSec(track);

    const beat0Sec = getBeat0AtSec(track);

    if(!isFinite(beatSongSec) || beatSongSec <= 0){ return NaN; }

    // - 0.000001 は計算の誤差よけです(buildSyncResumePlan のコメント)
    const k = Math.ceil((sec - beat0Sec) / beatSongSec - 0.000001);

    return beat0Sec + k * beatSongSec;

}

/**
 * 曲の中で、ある位置と同じか、それより前の、いちばん近い拍(曲の何秒目)を返します(v323)。
 *
 * findSyncNextBeatSec の「前向き」版です。同じ拍の並び(0拍目から走る1拍ずつ)の上で数えます。
 * Math.floor は「その数以下で、いちばん大きい整数」(例:2.7 → 2、−0.3 → −1)。
 * + 0.000001 は計算の誤差よけです(ちょうど拍の上にある時に、1つ前の拍にならないように)。
 *
 * @param  {Object} track - 曲(ノリ注入済み)
 * @param  {number} sec   - 位置(曲の何秒目)
 * @return {number} その位置以前の、いちばん近い拍の位置。計算できない時は NaN
 */
function findSyncPrevBeatSec(track,sec){

    const beatSongSec = getRunnerBeatSongSec(track);

    const beat0Sec = getBeat0AtSec(track);

    if(!isFinite(beatSongSec) || beatSongSec <= 0){ return NaN; }

    const k = Math.floor((sec - beat0Sec) / beatSongSec + 0.000001);

    return beat0Sec + k * beatSongSec;

}

/**
 * 曲の繋ぎ方が「🎬頭出し接続」かを返します(v323)。
 *
 * 🎬 は繋ぐ位置(13拍目)では繋がず、曲の終わりまで鳴らしてから次の曲の頭へ進みます。
 * 再開で合わせる拍を決める時(decideSyncResumeTarget)に、「繋ぐ位置」の代わりに曲の終わりを見るのに使います。
 *
 * ⚠️ connectStyle・CONNECT_STYLE_HEAD は js/connect.js の変数です。typeof で確かめるのは、
 *    試験のページなど connect.js が無い所でも止まらないためです(raiseSyncResume の connectState と同じ)。
 *
 * @return {boolean}
 */
function isSyncHeadConnectStyle(){

    return typeof connectStyle !== "undefined" &&
           typeof CONNECT_STYLE_HEAD !== "undefined" &&
           connectStyle === CONNECT_STYLE_HEAD;

}

/**
 * 再開した時に、曲のどこ(どの拍)から鳴らして、みんなの拍に合わせるかを決めます(v323。冒頭の【流れ】⓪)。
 *
 * くわしい決まりと理由は、冒頭の【v323 繋ぐ位置の近くで止めた時・曲が最後まで鳴り終わった時】。
 *
 *     止めた位置が繋ぐ位置より前(🎬 でない)
 *         直後の拍から繋ぐ位置まで 8秒以上 → 直後の拍(v241〜v322 と同じ)
 *         8秒ない                          → 繋ぐ位置の8秒前の拍まで戻る
 *     止めた位置が繋ぐ位置より後・🎬頭出し接続
 *         直後の拍から曲の終わりまで 3秒以上 → 直後の拍
 *         3秒ない                            → 合わせない(skipWhy)
 *
 * 秒数はどれも実秒(腕時計の秒)です。曲の秒 ÷ 本来の速さ = 実秒。
 *
 * @param  {Object}           track     - 曲(ノリ注入済み)
 * @param  {HTMLAudioElement} deck      - その曲を鳴らすデッキ(本来の速さと曲の長さを見る)
 * @param  {number}           pausedSec - 止めた位置(曲の何秒目)
 * @return {{targetSec:number, limitSec:number, note:string, skipWhy:string}}
 *         targetSec … 合わせる拍 / limitSec … 合わせ直しを邪魔されずに続けられる所(約束の limitSec)/
 *         note … 🐛パネル用の説明(ふつうは "")/ skipWhy … 合わせない時の理由(合わせる時は "")
 */
function decideSyncResumeTarget(track,deck,pausedSec){

    const answer = { targetSec:NaN, limitSec:NaN, note:"", skipWhy:"" };

    const nextSec = findSyncNextBeatSec(track,pausedSec);

    const rate = getSyncDeckBaseRate(deck);

    if(!isFinite(nextSec) || !(rate > 0)){

        answer.skipWhy = "拍の位置が分からない";

        return answer;

    }

    // (v277)繋ぐ位置は getConnectAtSec で(×½・×¼ は endTS より手前。buildSyncResumePlan のコメント)
    const connectAtSec = getConnectAtSec(track);

    // ---- 繋ぐ位置の手前で止めた(🎬 でない)----
    if(!isSyncHeadConnectStyle() && pausedSec < connectAtSec){

        answer.limitSec = connectAtSec;

        const roomSec = (connectAtSec - nextSec) / rate;

        if(roomSec >= SYNC_RESUME_CONNECT_ROOM_SEC){

            answer.targetSec = nextSec;

            return answer;

        }

        // 繋ぐ位置の8秒前(曲の秒)と同じか、それより前の、いちばん近い拍まで戻ります
        const backSec = findSyncPrevBeatSec(track,connectAtSec - SYNC_RESUME_CONNECT_ROOM_SEC * rate);

        /*
        戻る拍が曲の頭より前になる(繋ぐ位置が曲の頭から8秒もない、ふつうは無い曲)時は、戻らずに
        直後の拍にします。それも繋ぐ位置を越えるなら、v322 までと同じく合わせません。
        */
        if(!(backSec >= 0)){

            if(nextSec < connectAtSec){

                answer.targetSec = nextSec;

                return answer;

            }

            answer.skipWhy = "止めた位置が繋ぐ位置に近すぎる(戻れる拍が無い)";

            return answer;

        }

        answer.targetSec = backSec;

        answer.note =
            "繋ぐ位置まで " + (Math.max(0,(connectAtSec - pausedSec) / rate)).toFixed(1) + "秒の所で止めたので、" +
            ((pausedSec - backSec) / rate).toFixed(1) + "秒戻って、繋ぐ位置の " + SYNC_RESUME_CONNECT_ROOM_SEC + "秒前の拍から";

        return answer;

    }

    // ---- 繋ぐ位置を過ぎてから止めた・🎬頭出し接続:曲の終わりまでに合わせる ----
    /*
    曲の長さは <audio> が実際に測った値を使います(js/connect.js の maybeStartHeadConnect と同じ理由)。
    読めない時だけ、DB の値(track.duration)を使います。
    */
    const durationSec = (isFinite(deck.duration) && deck.duration > 0) ? deck.duration : track.duration;

    answer.limitSec = durationSec;

    const endRoomSec = (durationSec - nextSec) / rate;

    // 「!(a >= b)」は、曲の長さが分からない(NaN)時も「足りない」側に入れるための書き方です
    if(!(endRoomSec >= SYNC_RESUME_CHASE_ROOM_SEC)){

        answer.skipWhy = "止めた位置が曲の終わりに近すぎる(終わったら、次の曲で合わせます)";

        return answer;

    }

    answer.targetSec = nextSec;

    if(!isSyncHeadConnectStyle()){

        answer.note = "繋ぐ位置を過ぎていたので、繋がずに曲の終わりまで合わせます";

    }

    return answer;

}

/**
 * 合わせ直す間、音を消しておく・戻す(v241)。
 *
 * 全体の音量つまみ(js/deck.js の 3-4)を使います。理由は冒頭の
 * 【なぜ全体の音量つまみで消しておくのか】。つまみが無い古いブラウザでは、
 * デッキの音量で代わりにします。
 *
 * @param {HTMLAudioElement} deck   - 対象のデッキ(つまみが無い時だけ使う)
 * @param {number}           volume - 0(消す)/ 1(戻す)
 */
function setSyncResumeVolume(deck,volume){

    if(hasDeckMaster()){

        setDeckMasterVolume(volume);

        return;

    }

    setDeckVolume(deck,volume);

}

/**
 * 再開の約束で予約した setTimeout を、すべて取り消します(v241)。
 *
 * 【v322】速さで寄せている最中(chaseSyncResume)なら、それも止めて本来の速さへ戻します。
 * 呼ぶ所(また止めた時の handleSyncPause・取りやめる cancelSyncResume・音量を上げる raiseSyncResume)は
 * どれも「もう寄せる必要が無い」場面なので、ここで一緒に止めれば止め忘れがありません。
 * stop(null) は🐛パネルに何も出さない止め方です(結果を出す止め方は chaseSyncResume の中)。
 */
function clearSyncResumeTimers(){

    if(!syncResume){ return; }

    syncResume.timerIds.forEach(function(id){ clearTimeout(id); });

    syncResume.timerIds = [];

    if(syncResume.chase){

        syncResume.chase.stop(null);

        syncResume.chase = null;

    }

}

/**
 * 再開の約束を取り消し、消しておいた音を戻します(v241)。約束が無ければ何もしません。
 *
 *     呼ぶ所 … 同期モードの画面を開いた時(openSyncPanel)/ 合わせ直さない場面で
 *              鳴り始めた時(下の handleSyncPlay)
 *
 * @param {string} why - 🐛パネルに出す理由
 */
function cancelSyncResume(why){

    if(!syncResume){ return; }

    const resume = syncResume;

    clearSyncResumeTimers();

    syncResume = null;

    setSyncResumeVolume(resume.deck,1);

    // 【v245】寝ずの番(レイヤー5)の札も外します(合わせ直さないので、起こしておく理由が無い)
    releaseSyncKeepAwake(why);

    // 【開発用調査ログ】(v241)
    console.log("同期モード : 再開の合わせ直しはしません(" + why + ")。音量を戻しました");

}

/**
 * 寝ずの番(レイヤー5。js/keep-awake.js)の札「同期の一時停止」を外します(v245)。
 * 掛かっていなければ何もしません。
 *
 * ⚠️ typeof で確かめるのは、js/keep-awake.js が無い時(読み込めなかった時・
 *    将来外した時)にもエラーにならないようにするためです。
 *
 * @param {string} why - 外す理由(🐛パネルに出す)
 */
function releaseSyncKeepAwake(why){

    if(typeof removeKeepAwakeTag !== "function"){ return; }

    removeKeepAwakeTag(SYNC_KEEP_AWAKE_TAG,why);

}

/**
 * 寝ずの番(レイヤー5)が起こしている間に、イヤホン・通知・ロック画面の ⏸ が
 * 届いた時に呼ばれます(v245。js/keep-awake.js の handleKeepAwakePauseKey が
 * 札の受け手として呼ぶ)。
 *
 * 寝ずの番が聞こえない曲を鳴らしていて Chrome から見て再生中なので ⏸ が
 * 届きますが、竹弘の曲は止まっています。つまり竹弘の「再開して」の合図です。
 *
 * やることは、イヤホンの ▶ と同じです(js/media-session.js の ▶ の受け口)。
 * 曲が鳴り始めると、下の handleSyncPlay が、みんなの拍に合わせ直します
 * (v241・v242 のまま)。
 */
function resumeSyncByPauseKey(){

    const resume = syncResume;

    // もう再開している・取りやめた後なら、何もしません
    if(!resume || resume.phase !== "paused" || !audioPlayer.paused){ return; }

    // 【開発用調査ログ】(v245)
    console.log("同期モード : 止めている間の ⏸ を「再開して」として受け取りました(寝ずの番から)");

    // 止めた時に休ませた音の出口を、鳴らす前に起こします(v238。休んでいなければ何もしない)
    resumeDeckAudio();

    /*
    play() は「鳴らし始めてください」と頼む命令で、結果(Promise)が後から返ります。
    鳴らせなかった時は、寝ずの番の保険(KEEP_AWAKE_REARM_MS)がまた起こし直します。
    */
    const result = audioPlayer.play();

    if(result && typeof result.catch === "function"){

        result.catch(function(error){

            console.warn("同期モード : ⏸ で再開しようとしましたが、鳴らせませんでした :",error.name,error.message);

        });

    }

}

/**
 * 曲が止まった時(主役のデッキの 'pause')に呼ばれます(v241)。
 * 「再開したら合わせ直す」約束を作り、音を消しておきます。
 */
function handleSyncPause(){

    if(!isSyncResumeWanted()){ return; }

    // 竹弘が止めたのではない一時停止には、約束を作りません(冒頭の ⚠️)
    if(isConnectSilence() || syncPanelOpening || syncCountdown){ return; }

    const deck = audioPlayer;
    const track = getDeckTrack(deck);

    /*
    合わせ直している途中に、また止められた時は、その予約を取り消します。
    止めた位置は、最初に止めた位置のままにします(合わせ直している間は
    音を消していて、その間に進んだぶんは誰にも聞こえていないため)。
    */
    let pausedSec = deck.currentTime;

    if(syncResume && syncResume.phase === "aligning" && syncResume.deck === deck && syncResume.track === track){

        pausedSec = syncResume.pausedSec;

    }

    clearSyncResumeTimers();

    /*
    【v323】曲が最後まで鳴り終わって止まったのか(冒頭の【v323 …】)。
    曲が終わると、<audio> は 'pause' → 'ended' の順に知らせます。'pause' の時点で deck.ended はもう true です。
    念のため「位置が曲の長さに届いている」でも確かめます(0.05秒は読み取りの誤差よけ)。
    */
    const atSongEnd = deck.ended === true ||
                      (isFinite(deck.duration) && deck.duration > 0 && deck.currentTime >= deck.duration - 0.05);

    syncResume = {
        phase:"paused",
        deck:deck,
        track:track,
        pausedSec:pausedSec,
        atSongEnd:atSongEnd,
        limitSec:NaN,
        note:"",
        playAtMs:0,
        movedAtMs:0,
        moved:false,
        targetSec:0,
        wPerfMs:0,
        lagMs:0,
        seekCount:0,
        firstLagMs:null,
        firstLagMeasured:false,
        checks:[],
        timerIds:[],
        chase:null
    };

    /*
    全体の音量つまみを0にしておきます(冒頭の【なぜ全体の音量つまみで…】)。
    止まっている曲の音量を変えるだけなので、何も聞こえません。
    */
    setSyncResumeVolume(deck,0);

    // 【開発用調査ログ】(v241)
    console.log(
        "同期モード : 一時停止しました(" + pausedSec.toFixed(2) + "秒)。" +
        "再開したら、みんなの拍に合わせ直します"
    );

    /*
    【v245】寝ずの番(レイヤー5。js/keep-awake.js)に札を掛けて、止めている間も
    アプリを眠らせないようにします(冒頭の定数 SYNC_KEEP_AWAKE_TAG の説明)。
    ⏸ が届いたら resumeSyncByPauseKey を呼んでもらいます。
    typeof の理由は releaseSyncKeepAwake と同じです。
    */
    if(typeof hangKeepAwakeTag === "function"){

        hangKeepAwakeTag(SYNC_KEEP_AWAKE_TAG,resumeSyncByPauseKey);

    }

}

/**
 * 曲が鳴り始めた時(主役のデッキの 'play')に呼ばれます(v241)。
 * 約束があれば、みんなの拍に合わせ直し始めます。
 */
function handleSyncPlay(){

    /*
    【v245】曲が鳴り始めたら、合わせ直すかどうかに関係なく、寝ずの番(レイヤー5)の
    札を外します(曲そのものが「聞こえる音」になるので、起こしておく必要が無い)。
    */
    releaseSyncKeepAwake("曲が鳴り始めた");

    const resume = syncResume;

    if(!resume || resume.phase !== "paused"){ return; }

    /*
    同期スタートの準備中(syncWarmup が音量0で先に鳴らした)なら、約束だけ
    捨てて、消しておいた全体の音量を戻します。曲の音量は準備の側が決めます。
    (ふつうは同期モードの画面を開いた時に、もう取り消してあります)
    */
    if(syncCountdown){

        cancelSyncResume("同期スタートの準備中");

        return;

    }

    const deck = audioPlayer;
    const track = getDeckTrack(deck);

    /*
    【v323】曲が最後まで鳴り終わって止まった約束(atSongEnd)で、次の曲が鳴り始めたなら、
    約束をその曲に付け替えて、その曲をみんなの拍に合わせます(冒頭の【v323 …】の3つ目)。
    繋ぎそこねた時(繋ぐ位置の手前で止めて戻れなかった・助走が間に合わなかった など)に、
    js/queue.js の「次の曲へ」が次の曲を頭から鳴らした所です。止めた位置は、今の位置(ほぼ曲の頭)にします。
    鳴り終わった時の 'pause' で、全体の音量つまみはもう0なので(handleSyncPause)、合わせ終わるまで聞こえません。
    デッキと曲が同じ時(1曲ループで同じ曲をまた頭から・鳴り終わった曲の ▶ を押した)も付け替えます。
    鳴り終わった <audio> は、play() で曲の頭から鳴り直すので、止めた位置(曲の終わり)から合わせることは無いためです。
    */
    if(resume.atSongEnd){

        resume.deck = deck;
        resume.track = track;
        resume.pausedSec = deck.currentTime;
        resume.atSongEnd = false;
        resume.note = "曲が最後まで鳴り終わったので、次に鳴り始めた曲を頭から合わせます";

    }

    // ---- 合わせ直さない場面なら、約束を取り消して、すぐ音を出します ----

    let skipWhy = "";

    if(!isSyncResumeWanted()){

        skipWhy = "同期スタートの後の🕺ノリノリRunではない";

    }
    else if(deck !== resume.deck || track !== resume.track){

        skipWhy = "止めた時と違う曲が鳴り始めた";

    }
    else if(!track || !hasSavedTapResult(track)){

        skipWhy = "ノリ注入されていない曲";

    }
    else{

        /*
        【v323】合わせる拍を決めます(decideSyncResumeTarget。冒頭の【流れ】⓪)。
        v241〜v322 は「止めた位置の直後の拍が、もう繋ぐ位置より後」なら合わせませんでした。
        */
        const plan = decideSyncResumeTarget(track,deck,resume.pausedSec);

        if(plan.skipWhy){

            skipWhy = plan.skipWhy;

        }
        else{

            resume.targetSec = plan.targetSec;
            resume.limitSec = plan.limitSec;

            // 付け替えの説明(上)がある時は、そちらを残します
            if(plan.note){ resume.note = resume.note ? resume.note + "・" + plan.note : plan.note; }

        }

    }

    if(skipWhy){

        cancelSyncResume(skipWhy);

        return;

    }

    // ---- ここから合わせ直し ----

    resume.phase = "aligning";
    resume.playAtMs = performance.now();

    // 念のため、もう一度消しておきます(止めている間に誰かが戻していても)
    setSyncResumeVolume(deck,0);

    /*
    【v323】合わせる拍が今の位置より前(繋ぐ位置の手前から8秒前の拍へ戻る時・合わせ直している途中でまた止めた時)は、
    今すぐ(音量0のまま)その拍へ移しておきます。③の頭出しは、その後でいつもどおり格子の拍の瞬間にします
    (ここは「大まかに先に移す」だけ)。

    ⚠️ なぜ先に移すのか:今の位置のまま鳴らしておくと、繋ぐ位置のすぐ手前なので、js/connect.js が
       timeupdate で助走を始め、「あと何秒で繋ぐか」を setTimeout で予約します(scheduleConnect)。その予約は、
       後で③が戻しても置き直されません。音を上げる前(合わせ直している最中)に予約の時刻が来ると、
       戻した位置のまま繋いでしまい、主役のデッキが替わります(音量0のまま約束が残る)。先に戻しておけば、
       助走は戻した位置(繋ぐ位置の約8秒前)から数えて予約され、音を上げる時の取りやめ
       (raiseSyncResume の cancelConnect)より後になります。
       念のため、もう繋ぐ準備が始まっていたら、ここでも取りやめます(戻した位置で js/connect.js が始め直す)。
       connecting の確かめ方は raiseSyncResume と同じです(準備が無い時に cancelConnect を呼ぶと、
       裏で鳴り終わりかけの先行曲の音量まで0にするため、準備がある時だけ呼びます)。
    */
    if(resume.targetSec < deck.currentTime){

        deck.currentTime = resume.targetSec;

        const connecting =
            (typeof connectState !== "undefined" && connectState !== null) ||
            (typeof isPreRolling !== "undefined" && isPreRolling === true);

        if(connecting){ cancelConnect(); }

    }

    waitSyncResumeMoving(resume,deck.currentTime);

}

/**
 * ① 曲が実際に進み出すのを待ちます(v241)。
 *
 * 止めている間に休ませた音の出口(v238)を起こす間や、鳴り出しの待ちの間は、
 * 曲の位置が止まったままです。その最中に頭出しすると、頭出しの待ちが
 * いつもと変わってしまうので、進み出してから次へ進みます。
 *
 * @param {Object} resume   - この約束(syncResume)
 * @param {number} startSec - 鳴り始めた時の曲の位置
 */
function waitSyncResumeMoving(resume,startSec){

    const deck = resume.deck;

    const rate = getSyncDeckBaseRate(deck);

    const check = function(){

        // 取り消された・また止められた時は、何もしません(止めた時は 'pause' の側が引き継ぐ)
        if(syncResume !== resume || deck.paused){ return; }

        const moved = (deck.currentTime - startSec) >= SYNC_RESUME_MOVED_SEC * rate;

        const awake = !deckAudioCtx || deckAudioCtx.state === "running";

        const waitedMs = performance.now() - resume.playAtMs;

        if((moved && awake) || waitedMs >= SYNC_RESUME_WAIT_MAX_MS){

            resume.moved = moved && awake;
            resume.movedAtMs = performance.now();

            scheduleSyncResumeFire(resume);

            return;

        }

        resume.timerIds.push(setTimeout(check,SYNC_RESUME_POLL_MS));

    };

    check();

}

/**
 * ② みんなの拍の格子の上で、合わせ直す瞬間を選んで予約します(v241)。
 *
 * scheduleSyncStart() と同じ式です。
 *
 *     みんなの拍         = 基準 + 1拍 × n
 *     その拍を鳴らす瞬間 = みんなの拍 − 自分の遅延(遠い人ほど早く家を出る)
 *
 * 「今 + 頭出しの待ち + 余裕」より後で、いちばん近い拍を選びます。
 * 頭出しの命令は、その瞬間の「頭出しの待ち」ぶん前に予約します。
 *
 * 【v242】確かめて外れていた時のやり直し(verifySyncResume)も、ここを通ります。
 * その時は、その場で測った待ち(syncSeekLagMs)で次の格子の拍を選び直し、
 * 合わせる拍(曲の位置)も同じ拍数だけ先へ進めます(格子の拍どうしの間は
 * ちょうど何拍かなので、曲の拍の上に乗ったまま)。
 *
 * @param {Object} resume - この約束(syncResume)
 */
function scheduleSyncResumeFire(resume){

    /*
    【v242】止めている間にスマホが深く眠って指の時計が止まっていたら、みんなの基準を
    その分戻してから格子の拍を選びます(fixSyncAnchorAfterSleep)。画面を消して
    止めるとほぼ必ず眠るので(v241 のテスト2:GALAXY 327秒・XPERIA 131秒)、これが
    無いと、再開のたびに本当の拍からずれた格子へ合わせ直してしまいます。
    */
    fixSyncAnchorAfterSleep("一時停止から再開");

    const lagMs = (syncSeekLagMs !== null) ? syncSeekLagMs : SYNC_SEEK_LEAD_MS;

    // 最初の頭出しで使った待ちを、🐛パネル用に控えます(測った値か予備の値か)
    if(resume.firstLagMs === null){

        resume.firstLagMs = lagMs;
        resume.firstLagMeasured = (syncSeekLagMs !== null);

    }

    const beatMs = 60000 / syncState.pitch;

    // (v312)Bluetooth の遅れ + 新しい伸び縮みの遅れ(スタートの scheduleSyncStart と同じ。getSyncStretchLatencyMs の説明)
    const latencyMs = (syncState.latencyMs || 0) + getSyncStretchLatencyMs();

    const earliestMs = performance.now() + lagMs + SYNC_RESUME_MIN_LEAD_MS;

    // その時刻以降に鳴らせる、最初の「みんなの拍」
    const stepCount = Math.ceil((earliestMs + latencyMs - syncAnchorPerfMs) / beatMs);

    const wPerfMs = syncAnchorPerfMs + stepCount * beatMs - latencyMs;

    /*
    【v242】やり直しの時は、合わせる拍を、選び直した瞬間までの拍数ぶん先へ進めます
    (最初の時は wPerfMs がまだ0なので進めません)。
    */
    if(resume.seekCount > 0){

        resume.targetSec += (wPerfMs - resume.wPerfMs) / 1000 * getSyncDeckBaseRate(resume.deck);

    }

    resume.wPerfMs = wPerfMs;
    resume.lagMs = lagMs;

    resume.timerIds.push(setTimeout(
        function(){ syncResumeFire(resume); },
        Math.max(0,resume.wPerfMs - lagMs - performance.now())
    ));

}

/**
 * ③ 合わせ直す拍へ頭出しします(v241。v242 から、この後に確かめる)。
 *
 * syncFire()(同期スタートの「頭出しで揃える」)と同じく、setTimeout が
 * 遅れたぶん狙う位置を先へずらして打ち消します(syncFire の【遅れの打ち消し】)。
 *
 * v241 は頭出しが終わったらすぐ音量を上げていましたが、v242 からは
 * verifySyncResume() で「揃ったか」を確かめてから上げます(冒頭の【流れ】④)。
 *
 * 【v324】拍ちょうどではなく、SYNC_RESUME_AIM_AHEAD_MS(40ms)先を狙って頭出しします(冒頭の【流れ】③)。
 *
 * @param {Object} resume - この約束(syncResume)
 */
function syncResumeFire(resume){

    if(syncResume !== resume || resume.phase !== "aligning"){ return; }

    const deck = resume.deck;

    // 曲が替わった・止められた時は、何もしません(止めた時は 'pause' の側が引き継ぐ)
    if(deck !== audioPlayer || deck.paused){ return; }

    /*
    やり直しの拍が繋ぐ位置より後になっていたら、もう頭出しせずに音を出します
    (v277)繋ぐ位置は getConnectAtSec で(×½・×¼ は endTS より手前)
    (v323)繋ぐ位置を過ぎてから止めた時・🎬頭出し接続の時は、曲の終わりで見ます(約束の limitSec。
    decideSyncResumeTarget が決める)。「!(a < b)」は limitSec が NaN の時も「はみ出した」側に入れる書き方です
    */
    if(!(resume.targetSec < resume.limitSec)){

        resume.checks.push("やり直す拍が繋ぐ位置(または曲の終わり)より後なので、このまま音を出します");

        raiseSyncResume(resume,null);

        return;

    }

    const issuedAtMs = performance.now();

    // 本来の命令の瞬間(合わせる瞬間 − 頭出しの待ち)から、どれだけ遅れたか
    const lateMs = issuedAtMs - (resume.wPerfMs - resume.lagMs);

    const rate = getSyncDeckBaseRate(deck);

    /*
    【v324】合わせる拍より SYNC_RESUME_AIM_AHEAD_MS(40ms)先を狙います(進みすぎの側に着けて、⑤で遅くするだけで
    寄せるため。冒頭の【v324 XPERIA は速くすると後から効く】)。命令の遅れ(lateMs)の打ち消しと同じく、ms を
    曲の秒に直して足します。
    ④(verifySyncResume)の「本当の待ち」は、この seekToSec(狙った位置)から進んだ分で測るので、ずらしても狂いません。
    */
    const seekToSec = Math.max(0,resume.targetSec + (lateMs + SYNC_RESUME_AIM_AHEAD_MS) / 1000 * rate);

    deck.currentTime = seekToSec;

    resume.seekCount += 1;

    verifySyncResume(resume,issuedAtMs,seekToSec,lateMs);

}

/**
 * ④ 頭出しの後、音量0のまま「揃ったか」を確かめます(v242)。
 *
 * 曲が頭出しした位置から SYNC_RESUME_VERIFY_MOVED_SEC 秒ぶん進んだら、
 * SYNC_RESUME_VERIFY_SAMPLES 回測って平均します。測るのは2つです。
 *
 *     ずれ        = (曲の位置 − 予定の位置)÷ 再生速度
 *                   予定の位置 = 合わせる拍 +(今 − 合わせる瞬間)× 再生速度
 *                   (measureSyncAlignment と同じ物差し。プラスは早い・マイナスは遅い)
 *     本当の待ち  = (今 − 頭出しを命令した時刻)− 頭出しした位置から進んだぶん
 *                   (syncProbeSeekLag と同じ考え方)
 *
 *     ・【v322】ずれが SYNC_RESUME_RESEEK_MS を超えていて、まだやり直せる
 *       → 本当の待ちで次の格子の拍へもう一度(scheduleSyncResumeFire)
 *       【v324】超えたのが進みすぎの側の時だけ。遅れ側(−6ms より後ろ)は、大きさに関係なくやり直す
 *       (⑤が遅くするだけになったため。冒頭の【流れ】④)
 *     ・【v322】それ以外 → 音量0のまま、速さを少し変えて寄せる(chaseSyncResume)
 *       【v323】ずれが小さい(±12ms 以内)時も、ここへ来ます。寄せる係が 0.1秒おきに測り、
 *       2回続けて ±6ms 以内なら音量を上げます(冒頭の【流れ】④の理由)
 *     (v242〜v321 は、外れていれば大きさに関係なく頭出しをやり直し、2回目も外れていたら
 *      そのまま音量を上げていました。v315 の後は頭出しの着く所が毎回ばらつくので、
 *      やり直しても揃わなかった。冒頭の【v322 なぜ⑤を足したのか】。
 *      v242〜v322 は ±12ms 以内ならすぐ音量を上げていました)
 *
 * 本当の待ちは、このスマホの頭出しの待ち(syncSeekLagMs)として、次の頭出しに使います。
 *
 * @param {Object} resume     - この約束(syncResume)
 * @param {number} issuedAtMs - 頭出しを命令した時刻
 * @param {number} seekToSec  - 頭出しした位置(曲の何秒目)
 * @param {number} lateMs     - 命令の遅れ(位置をずらして打ち消し済み)
 */
function verifySyncResume(resume,issuedAtMs,seekToSec,lateMs){

    const deck = resume.deck;

    const rate = getSyncDeckBaseRate(deck);

    const samples = [];

    const average = function(list){ return list.reduce(function(a,b){ return a + b; },0) / list.length; };

    const judge = function(){

        const errMs = average(samples.map(function(s){ return s.errMs; }));

        // 本当の待ち。ありえない値にならないよう、試し頭出しと同じ範囲に収めます
        const lagMs = Math.min(Math.max(average(samples.map(function(s){ return s.lagMs; })),0),SYNC_PROBE_MAX_LAG_MS);

        const usedLagMs = resume.lagMs;

        syncSeekLagMs = lagMs;

        // 【v324】🐛 に「何ms 先を狙ったか」も出します(ちょうど着けば、ずれは +40ms と出るため)
        resume.checks.push(
            resume.seekCount + "回目 ずれ " + formatSyncSignedMs(errMs) +
            "(" + SYNC_RESUME_AIM_AHEAD_MS + "ms 先を狙った・頭出しの待ち 使った " + Math.round(usedLagMs) + "ms / 本当 " + Math.round(lagMs) + "ms" +
            "・命令の遅れ " + formatSyncSignedMs(lateMs) + ")"
        );

        /*
        【v323】v242〜v322 はここで「±12ms 以内なら、すぐ音量を上げる」をしていました。v322 の実機で、すぐ上げた
        3回のうち2回が、その端末のふだんより +28ms・+53ms 先にいたので外しました(冒頭の【流れ】④)。
        小さいずれも、下の⑤(chaseSyncResume)で2回続けて確かめてから上げます。
        */

        /*
        【v322】大きく外れていて、まだやり直せる時だけ、本当の待ちで次の格子の拍へもう一度頭出しします
        (音量0のまま。XPERIA の頭出しの待ちの大外れのような時。SYNC_RESUME_RESEEK_MS のコメント)。
        【v324】⑤は遅くするだけなので、やり直すのは次の2つの時です(冒頭の【流れ】④)。
            ・進みすぎが SYNC_RESUME_RESEEK_MS(120ms)を超えた … 遅くしても 1.5秒で寄せきれない
            ・遅れ側(−SYNC_RESUME_CHASE_OK_MS より後ろ)      … 遅くするだけでは寄せられない
              (40ms 先を狙っても遅れ側に着くのは、着く所が 46ms 以上遅れた時だけ。ふつうは起きない)
        v322〜v323 は「±120ms を超えた時」だけでした(遅れ側は速くして寄せていた)。
        */
        const tooFarAhead = (errMs > SYNC_RESUME_RESEEK_MS);
        const behind = (errMs < -SYNC_RESUME_CHASE_OK_MS);

        if((tooFarAhead || behind) && resume.seekCount < SYNC_RESUME_SEEK_MAX){

            scheduleSyncResumeFire(resume);

            return;

        }

        // 【v322】それ以外は、頭出しせずに速さで寄せてから音を出します(冒頭の【流れ】⑤。v323 から小さいずれも)
        chaseSyncResume(resume,errMs);

    };

    const check = function(){

        // 取り消された・止められた・曲が替わった時は、何もしません(止めた時は 'pause' の側が引き継ぐ)
        if(syncResume !== resume || deck.paused || deck !== audioPlayer){ return; }

        const nowMs = performance.now();

        // 頭出しした位置から、どれだけ進んだか(実秒)
        const movedSec = (deck.currentTime - seekToSec) / rate;

        if(!deck.seeking && movedSec >= SYNC_RESUME_VERIFY_MOVED_SEC){

            const expectedSec = resume.targetSec + (nowMs - resume.wPerfMs) / 1000 * rate;

            samples.push({
                errMs: (deck.currentTime - expectedSec) / rate * 1000,
                lagMs: (nowMs - issuedAtMs) - movedSec * 1000
            });

            if(samples.length >= SYNC_RESUME_VERIFY_SAMPLES){

                judge();

                return;

            }

            resume.timerIds.push(setTimeout(check,SYNC_RESUME_VERIFY_INTERVAL_MS));

            return;

        }

        // いつまでも動き出さない時は、あきらめて音を出します(無音のままにしない)
        if(nowMs - issuedAtMs >= SYNC_RESUME_VERIFY_WAIT_MAX_MS){

            resume.checks.push(resume.seekCount + "回目 確かめられず(曲が動き出さなかった)");

            raiseSyncResume(resume,null);

            return;

        }

        resume.timerIds.push(setTimeout(check,SYNC_RESUME_POLL_MS));

    };

    check();

}

/**
 * ⑤ 音量0のまま、速さを少し変えて、みんなの拍の位置へ寄せます(v322)。
 *
 * v315 の後は、頭出しをやり直しても着く所が毎回ばらつくので(冒頭の【v322 なぜ⑤を足したのか】)、
 * 曲を止めずに速さだけ変えて寄せます。接続の助走・同期スタートの「続きから」と同じ係
 * (js/connect.js の startDeckChase)を、細かく・速く寄せる値で使います(SYNC_RESUME_CHASE_* のコメント)。
 *
 *     居るべき位置 = 合わせる拍 +(今 − 合わせる瞬間)× 本来の速さ
 *                    (verifySyncResume・measureSyncAlignment と同じ物差し)
 *
 *     【v324】遅くするだけで寄せます(startDeckChase の opts.slowOnly。冒頭の【v324 XPERIA は速くすると後から効く】)。
 *     ③で 40ms 先を狙って頭出ししてあるので、ふつうは進みすぎの側から拍へ寄っていきます。
 *
 *     ・ずれが ±SYNC_RESUME_CHASE_OK_MS 以内に SYNC_RESUME_CHASE_OK_COUNT 回続けて入った
 *       → 本来の速さに戻して、音量を上げる(raiseSyncResume)
 *     ・【v324】遅れ側(−SYNC_RESUME_CHASE_OK_MS より後ろ)に SYNC_RESUME_CHASE_OK_COUNT 回続けて入った
 *       → 遅くしても寄らないので、そのまま音量を上げる(数ms 遅れて聞こえ始める。速くはしない)
 *     ・SYNC_RESUME_CHASE_MAX_MS たっても入らない → 本来の速さに戻して、そのまま音量を上げる
 *     ・繋ぐ位置まで SYNC_RESUME_CHASE_ROOM_SEC 秒ない → 寄せずに、そのまま音量を上げる
 *       (v323)繋ぐ位置を過ぎてから止めた時・🎬頭出し接続の時は、曲の終わりまでで数える(約束の limitSec)
 *     ・寄せている間に曲が替わった(次の曲へ繋がった など)→ 約束を取りやめて音量を戻す
 *       (主役のデッキが替わると、ここでは音量を上げる相手がいなくなり、音量0のまま残るため)
 *     ・寄せている間にまた止められた → 何もしない('pause' の側の handleSyncPause が、
 *       clearSyncResumeTimers で寄せる係も止めて、新しい約束を作る)
 *
 * 寄せている間は全体の音量つまみが0なので、速さが変わっても聞こえません。速さを戻してから
 * 音量を上げるまでには、伸び縮みの部品の遅れ(0.15秒)を待つので(raiseSyncResume)、寄せている間の
 * 音が部品の中に残っていても聞こえません。
 *
 * ⚠️ 速さは deck.playbackRate を直接変えます(startDeckChase の作り。伸び縮みの部品には知らせない)。
 *    音の高さもそのぶん変わりますが、音量0の間だけなので構いません。音を出す前に必ず本来の速さへ
 *    戻すこと(下の finish の chase.stop。戻すのは「自分が変えた値のままの時」だけ = startDeckChase の
 *    【本来の速さに戻すのは…】)。
 *
 * @param {Object} resume        - この約束(syncResume)
 * @param {number} verifiedErrMs - ④で確かめたずれ(ms。測れずに終わった時の🐛パネル用)
 */
function chaseSyncResume(resume,verifiedErrMs){

    const deck = resume.deck;

    const rate = getSyncDeckBaseRate(deck);

    /*
    繋ぐ位置まで何秒あるか(実秒)。今「居るべき位置」から数えます。
    (v277)繋ぐ位置は getConnectAtSec で(×½・×¼ は endTS より手前)
    (v323)繋ぐ位置は、合わせる拍を決めた時(decideSyncResumeTarget)の limitSec を使います。
    繋ぐ位置を過ぎてから止めた時・🎬頭出し接続の時は、曲の終わりです。
    */
    const expectedNowSec = resume.targetSec + (performance.now() - resume.wPerfMs) / 1000 * rate;

    const roomSec = (resume.limitSec - expectedNowSec) / rate;

    // 「!(a >= b)」は、roomSec が計算できなかった(NaN)時も「足りない」側に入れるための書き方です
    if(!(roomSec >= SYNC_RESUME_CHASE_ROOM_SEC)){

        resume.checks.push("繋ぐ位置(または曲の終わり)まで " + (isFinite(roomSec) ? roomSec.toFixed(1) : "?") + "秒しかないので、寄せずに音を出します");

        raiseSyncResume(resume,verifiedErrMs);

        return;

    }

    const startedAtMs = performance.now();

    // ずれが続けて「揃った」に入った回数と、最後に見た測定の回数(同じ測定を2回数えないため)
    let okCount = 0;
    let seenSamples = 0;

    // 【v324】ずれが続けて「遅れ側」に入った回数(遅くするだけでは寄らないので、音を出す合図)
    let behindCount = 0;

    const chase = startDeckChase({

        deck  : deck,
        label : "同期モード : 再開の追いかけ補正",
        endSec: 0,

        tickMs    : SYNC_RESUME_CHASE_TICK_MS,
        tauSec    : SYNC_RESUME_CHASE_TAU_SEC,
        maxRateDev: SYNC_RESUME_CHASE_MAX_DEV,

        // 【v324】遅くするだけ(速くしない。冒頭の【v324 XPERIA は速くすると後から効く】)
        slowOnly  : true,

        /*
        終わりは下の watch が決めるので(揃った・時間切れ)、係の側の「揃えたい瞬間が近づいたら終える」
        「残りが長い時だけ位置を置き直す」は使いません。Infinity(どんな数より大きい数)を返すと、
        どちらも起きません(「残り > endSec」はいつも true・置き直しの条件「残りの時間の8割で
        取り返せない」はいつも false)。
        */
        getRemainSec: function(){ return Infinity; },

        getExpectedSec: function(baseRate){

            return resume.targetSec + (performance.now() - resume.wPerfMs) / 1000 * baseRate;

        },

        isAlive: function(){

            /*
            取りやめた・また止めた(新しい約束になった)・音を出し終えた・曲が替わった時は、もう寄せません。
            止まっている時(deck.paused)も、ここで終えて本来の速さに戻します(ふつうは 'pause' の側の
            handleSyncPause が先に止めますが、同期モードを終えた直後など、約束を作らない一時停止の時の保険)。
            */
            return syncResume === resume && resume.phase === "aligning" && deck === audioPlayer && !deck.paused;

        }

    });

    resume.chase = chase;

    // 本来の速さに戻して(chase.stop が戻す。理由を渡すと🐛パネルに結果の1行)、音量を上げます
    const finish = function(why){

        chase.stop(why);

        resume.chase = null;

        const measured = (chase.samples > 0);

        resume.checks.push(
            "速さで寄せた : " + why + "(" + (performance.now() - startedAtMs).toFixed(0) + "ms" +
            (measured ? "・ずれ " + formatSyncSignedMs(chase.firstErrMs) + " → " + formatSyncSignedMs(chase.lastErrMs) : "・測れず") +
            ")"
        );

        raiseSyncResume(resume,measured ? chase.lastErrMs : verifiedErrMs);

    };

    const watch = function(){

        // 取りやめた・また止めた時は、何もしません(止めた時は 'pause' の側が引き継ぐ)
        if(syncResume !== resume || deck.paused){ return; }

        // 寄せている間に曲が替わった(上の説明)。音量0のまま残さないよう、約束を取りやめて音量を戻します
        if(deck !== audioPlayer || getDeckTrack(deck) !== resume.track){

            cancelSyncResume("寄せている間に曲が替わった");

            return;

        }

        // 新しく測れた時だけ、「揃った」に入ったかを数えます
        if(chase.samples !== seenSamples){

            seenSamples = chase.samples;

            okCount = (Math.abs(chase.lastErrMs) <= SYNC_RESUME_CHASE_OK_MS) ? okCount + 1 : 0;

            // 【v324】遅れ側に入ったかも数えます
            behindCount = (chase.lastErrMs < -SYNC_RESUME_CHASE_OK_MS) ? behindCount + 1 : 0;

        }

        if(okCount >= SYNC_RESUME_CHASE_OK_COUNT){

            finish("揃った");

            return;

        }

        /*
        【v324】遅れ側で落ち着いた(遅くするだけでは寄らない)。速くはせずに、そのまま音を出します
        (速くすると XPERIA で後から先へ行き過ぎるため。数ms 遅れて聞こえ始めるだけで済む)。
        */
        if(behindCount >= SYNC_RESUME_CHASE_OK_COUNT){

            finish("遅れ側(速くはしないので、このまま)");

            return;

        }

        if(performance.now() - startedAtMs >= SYNC_RESUME_CHASE_MAX_MS){

            finish("時間切れ");

            return;

        }

        resume.timerIds.push(setTimeout(watch,SYNC_RESUME_POLL_MS));

    };

    watch();

}

/**
 * ⑥ 音量を上げて、合わせ直しを終えます(v241。v242 から、確かめた後に呼ばれる。
 *    v322 から、速さで寄せた後〔chaseSyncResume〕にも呼ばれる)。
 *
 * @param {Object}      resume - この約束(syncResume)
 * @param {number|null} errMs  - 確かめたずれ(ms)。確かめられなかった時は null
 */
function raiseSyncResume(resume,errMs){

    const deck = resume.deck;

    const raisedAtMs = performance.now();

    /*
    次の曲へ繋ぐ準備が始まっていたら、取りやめます(冒頭の【接続の準備が…】)。
    頭出しした後の位置で、js/connect.js が助走をやり直します。

    ⚠️ connectState と isPreRolling は js/connect.js の変数です。typeof で
       確かめるのは、検証ページなど connect.js が無い所でも止まらないためです
       (typeof は、まだ無い名前でもエラーにならず "undefined" を返します)。
    */
    const connecting =
        (typeof connectState !== "undefined" && connectState !== null) ||
        (typeof isPreRolling !== "undefined" && isPreRolling === true);

    if(connecting){ cancelConnect(); }

    /*
    主役のデッキの音量つまみを1にしてから(cancelConnect も1にします)、
    全体の音量つまみを30msで上げます(setDeckMasterVolume。🎬と同じ長さ)。
    つまみが無い古いブラウザでは、デッキの音量を30msで上げます。
    */
    if(hasDeckMaster()){

        setDeckVolume(deck,1);

        /*
        (v312)全体の音量つまみは、新しい伸び縮みの部品の後ろにあります(js/deck.js の【回路のかたち】)。
        部品の中には0.15秒前の音 = 頭出しする前の位置の音が残っているので、今すぐ上げるとそれが一瞬聞こえます。
        部品の遅れの分だけ待ってから上げます(使っていない時は 0 = 今すぐ。v311 までと同じ)。
        */
        setDeckMasterVolume(1,getSyncStretchLatencyMs() / 1000);

    }
    else{

        startFade(deck,0,1,CONNECT_HEAD_FADE_SEC);

    }

    /*
    ノリノリアシスト:合わせた拍の15ms後まで黙らせておき、その時すぐ予約させます
    (同期スタートの「頭から」と同じ。holdSyncMetronomeUntilStart)。
    【v242】確かめている間に合わせた拍はもう過ぎているので、ふつうはすぐ予約され、
    次の拍から鳴ります(曲の聞こえ始めと同じく、拍の少し後から)。
    ⚠️ 約束を消す(syncResume = null)**前に**呼ぶこと。間が空くと、その一瞬だけ
       isSyncWarmingUp() が false になり、カチッを早めに予約されるおそれがあるため。
    */
    holdSyncMetronomeUntilStart(resume.wPerfMs,"再開");

    clearSyncResumeTimers();

    syncResume = null;

    /*
    【開発用調査ログ】(v241。v242 で確かめた結果を足した)▶ から音が出るまでの時間と、揃い方を実機で確かめるため
    (v323)合わせる拍をふつうと違う決め方にした時は、その説明(resume.note)も出します
    */
    console.log(
        "同期モード : 再開 → みんなの拍に合わせ直しました",
        ": ▶ から音が出るまで " + Math.round(raisedAtMs - resume.playAtMs) + "ms",
        "(曲が動き出すまで " + Math.round(resume.movedAtMs - resume.playAtMs) + "ms" + (resume.moved ? "" : "・待ちきれず") + ")",
        "/ 確かめたずれ " + (errMs === null ? "測れず" : formatSyncSignedMs(errMs)),
        "/ 頭出し " + resume.seekCount + "回 : " + resume.checks.join(" → "),
        "/ 最初の頭出しの待ちは" + (resume.firstLagMeasured ? "測った値" : "予備の値"),
        (resume.note ? "/ " + resume.note + " " : "") +
        "/ 位置 " + resume.pausedSec.toFixed(2) + "秒で止めて、" + resume.targetSec.toFixed(2) + "秒の拍から",
        "/ 時計の点検 " + formatSyncSignedMs(getSyncAnchorDriftMs()),
        (connecting ? "/ 繋ぐ準備をやり直します" : "")
    );

    /*
    音を出した後も、位置が予定どおりかを10回測って🐛パネルに出します
    (同期スタートと同じ物差し)。v241 はこの結果で頭出しの待ちを直していましたが、
    v242 からは④で頭出しのたびに測った値を使うので、ここは記録だけです。
    */
    measureSyncAlignment(deck,resume.targetSec,resume.wPerfMs,"同期モード : 再開位置の実測");

}

/*
曲が止まった・鳴り始めた知らせを受けます(v241)。

bindDeckEvent は「主役のデッキ」の知らせだけを渡します(繋いだ後に裏で
完走していく先行曲の知らせは聞き流す。js/deck.js)。
⚠️ js/metronome.js の受け口の方が先に登録されているので、先に動きます。
   止めた時のカチッの取り消しも、鳴り始めた時のアシストの判断
   (isSyncWarmingUp。約束がある間は鳴らさない)も、それで問題ありません。
*/
bindDeckEvent("pause",function(){

    handleSyncPause();

});

bindDeckEvent("play",function(){

    handleSyncPlay();

});


// ==========================================================
// 6. テンポの音(定規を触った時のカチッ)
// ==========================================================
/*
初期設定の定規と同じく、触るとテンポの音が鳴り始めます。
定規を動かすと、音の速さもその場で変わります。

【どの音を、どこから鳴らすか】

  音     … 「カチッ」(click.wav)。初期設定の定規と同じ音源です。
            読み込みは js/metronome.js の loadMetronomeClick() に任せ、
            読み込んだ音(metronomeClickBuffer)を借ります。
            ⚠️ 同じファイルを2回読み込まないためです。

  出口   … js/deck.js が作った deckAudioCtx(曲と同じ音の出口)。
            ⚠️ **AudioContext を自分で新しく作らないこと。** v157で、
               作っては閉じることが「ブッ」というノイズの原因だったと
               判明しています。アプリ全体で1つだけ使い回す決まりです。

  頭の無音 … click.wav は先頭に約190msの無音を抱えているので、
            ノリノリアシストと同じく、そこを読み飛ばして鳴らします
            (METRONOME_CLICK_OFFSET_SEC。js/metronome.js)。
*/

/**
 * テンポの音を鳴らし始めます(定規に触った時に呼ばれます)。
 */
function startSyncTempoSound(){

    // すでに鳴っていれば何もしません(触るたびに二重に鳴らさない)
    if(syncTempoTimerId){ return; }

    // 決定済みの①では鳴らしません(定規もロックされていますが念のため)
    if(syncState.pitchDecided){ return; }

    /*
    音の出口を用意して、眠っていたら起こします。

    ⚠️ **指で触った瞬間の中で呼ぶのが要です。** ブラウザは、人の操作と
       関係なく音を鳴らし始めることを禁じています。曲をまだ1度も
       鳴らしていない時は出口そのものが無いので、ここで作ります
       (曲を鳴らす時 js/player.js が呼んでいるのと同じ2つ)。
    */
    ensureDeckAudioGraph();
    resumeDeckAudio();

    if(!deckAudioCtx){ return; }

    // カチッの音源がまだ無ければ、読み込みを始めます(読めた拍から鳴ります)
    loadMetronomeClick();

    if(!syncTempoGainNode){

        syncTempoGainNode = deckAudioCtx.createGain();

        // 大きさはノリノリアシストのカチッと同じにします
        syncTempoGainNode.gain.value = METRONOME_GAIN_CLICK;

        syncTempoGainNode.connect(deckAudioCtx.destination);

    }

    syncTempoNextSec = deckAudioCtx.currentTime + SYNC_TEMPO_FIRST_DELAY_SEC;

    syncTempoTimerId = setInterval(scheduleSyncTempo,SYNC_TEMPO_TIMER_MS);

    scheduleSyncTempo();

}

/**
 * 見回りのたびに、少し先までのテンポの音を予約します。
 */
function scheduleSyncTempo(){

    if(!deckAudioCtx){ return; }

    const horizon = deckAudioCtx.currentTime + SYNC_TEMPO_LOOKAHEAD_SEC;

    /*
    スマホが忙しくて見回りが大きく遅れた時、過ぎてしまった拍を
    まとめて鳴らすと「ダダダッ」と連打になります。過ぎた分は捨てて、
    今から数え直します。
    */
    if(syncTempoNextSec < deckAudioCtx.currentTime){

        syncTempoNextSec = deckAudioCtx.currentTime + SYNC_TEMPO_FIRST_DELAY_SEC;

    }

    while(syncTempoNextSec < horizon){

        playSyncTempoClick(syncTempoNextSec);

        /*
        次の拍までの長さは、**今この瞬間に定規が指している値**で
        決めます(吸い付きの途中の小数を含む)。初期設定の定規と同じく、
        定規を動かすと音の速さもなめらかに変わります。
        */
        const bpm = syncRuler.getCurrentBpm();

        syncTempoNextSec += 60 / Math.max(bpm,SYNC_PITCH_MIN);

    }

}

/**
 * カチッを1つ予約します。
 *
 * @param {number} atCtxSec - いつ鳴らすか(deckAudioCtx の時計で何秒か)
 */
function playSyncTempoClick(atCtxSec){

    // 音源がまだ読めていなければ、この拍は諦めます(次の拍から鳴ります)
    if(!metronomeClickBuffer){ return; }

    /*
    🔇 消音中は鳴らしません。

    竹弘の要望(2026-09-13)「スピーカーoffにしたらメトロノームも
    音量offにして欲しい」に合わせています。この音は <audio> を通らない
    ので、audioPlayer.muted を自分で見に行く必要があります
    (ノリノリアシストと同じ事情)。
    */
    if(audioPlayer.muted){ return; }

    /*
    音源は1回鳴らすたびに作り捨てます(Web Audio の決まりで、一度
    start() した音源は二度目が使えません。作る負担はごく軽いです)。

    start() の1つ目は「いつ鳴らすか」、2つ目は「音源の何秒目から
    鳴らすか」です。2つ目で頭の無音を読み飛ばしています。
    */
    const source = deckAudioCtx.createBufferSource();

    source.buffer = metronomeClickBuffer;

    source.connect(syncTempoGainNode);

    source.start(atCtxSec,METRONOME_CLICK_OFFSET_SEC);

}

/**
 * テンポの音を止めます。
 *
 * 見回り係を止めるだけです。すでに予約した音(最大0.12秒先まで)は
 * そのまま鳴り終わります。途中で切るとノイズが出るため、わざと
 * 取り消しません。
 */
function stopSyncTempoSound(){

    if(!syncTempoTimerId){ return; }

    clearInterval(syncTempoTimerId);

    syncTempoTimerId = 0;

}


// ==========================================================
// 7. ボタンの結び付け
// ==========================================================

(function bindSyncButtons(){

    const closeBtn = document.getElementById("sync-close-btn");

    if(closeBtn){
        closeBtn.addEventListener("click",function(){
            closeSyncPanel();
        });
    }

    if(syncPitchDecideBtn){
        syncPitchDecideBtn.addEventListener("click",function(){
            decideSyncPitch();
        });
    }

    if(syncPitchResetBtn){
        syncPitchResetBtn.addEventListener("click",function(){
            resetSyncPitch();
        });
    }

    /*
    ② ターンテーブル(v222)。

    ⚠️ click ではなく pointerdown で受けます。click は「指を離した時」に
       起きるので、叩いた瞬間より数十〜百ms遅れます。測りたいのは
       **指が触れた瞬間**なので、触れた時に起きる pointerdown を使います
       (タップ補正と同じ考え方)。
    */
    if(syncLatencyPadEl){
        syncLatencyPadEl.addEventListener("pointerdown",function(event){
            handleSyncPadPress(event);
        });
    }

    if(syncLatencyDecideBtn){
        syncLatencyDecideBtn.addEventListener("click",function(){
            decideSyncLatency();
        });
    }

    if(syncLatencyRedoBtn){
        syncLatencyRedoBtn.addEventListener("click",function(){
            redoSyncLatency();
        });
    }

    /*
    画面の幅が変わった時(折り畳みスマホを開いた・閉じた等)に、
    ターンテーブルの大きさを合わせ直します(v223)。
    */
    window.addEventListener("resize",function(){
        fitSyncDeck();
    });

    /*
    ③ みんなの時計を合わせる(v225)。

    ⚠️ ターンテーブルは②と同じく pointerdown で受けます(叩いた瞬間を
       知りたいので、指を離した時に起きる click では遅すぎます)。

    ⚠️ v226から、役割ボタンはすぐに始めず、確認のポップを出します
       (askSyncClockRole → 「はい」で startSyncClockRole)。
    */
    if(syncRoleLeadBtn){
        syncRoleLeadBtn.addEventListener("click",function(){
            askSyncClockRole("lead");
        });
    }

    if(syncRoleFollowBtn){
        syncRoleFollowBtn.addEventListener("click",function(){
            askSyncClockRole("follow");
        });
    }

    if(syncClockPadEl){
        syncClockPadEl.addEventListener("pointerdown",function(event){
            handleSyncClockPad(event);
        });
    }

    if(syncClockDecideBtn){
        syncClockDecideBtn.addEventListener("click",function(){
            decideSyncClock();
        });
    }

    if(syncClockRedoBtn){
        syncClockRedoBtn.addEventListener("click",function(){
            redoSyncClock();
        });
    }

    // ④ 時刻ボタン(v226から1つ)と「やめる」(v224)
    syncTimeBtnEls.forEach(function(button){
        button.addEventListener("click",function(){
            handleSyncTimeButton(button);
        });
    });

    if(syncCountdownCancelBtn){
        syncCountdownCancelBtn.addEventListener("click",function(){
            cancelSyncCountdown("");
        });
    }

    // ④ リードだけの「もう一度カチッを鳴らす / カチッを止める」(v228)
    if(syncReplayBtn){
        syncReplayBtn.addEventListener("click",function(){
            toggleSyncReplay();
        });
    }

    // ---- 拍合わせ画面(v229) ----

    if(syncBeatOpenBtn){
        syncBeatOpenBtn.addEventListener("click",function(){
            openSyncBeatScreen();
        });
    }

    if(syncBeatCloseBtn){
        syncBeatCloseBtn.addEventListener("click",function(){
            closeSyncBeatScreen();
        });
    }

    /*
    パッド。押した量は各パッドの data-nudge に書いてあります
    (−50 / −10 / 10 / 50)。HTMLの並びを変えてもJSは直さずに済みます。
    */
    syncNudgePadEls.forEach(function(pad){
        pad.addEventListener("click",function(){
            nudgeSyncBeat(Number(pad.dataset.nudge));
        });
    });

    if(syncNudgeResetBtn){
        syncNudgeResetBtn.addEventListener("click",function(){
            resetSyncNudge();
        });
    }

    // リードの「もう一度カチッを鳴らす」(④のボタンと同じ働き)
    if(syncBeatReplayBtn){
        syncBeatReplayBtn.addEventListener("click",function(){
            toggleSyncReplay();
        });
    }

    // 確認のポップ(v226)
    if(syncDialogOkBtn){
        syncDialogOkBtn.addEventListener("click",function(){
            acceptSyncDialog();
        });
    }

    if(syncDialogCancelBtn){
        syncDialogCancelBtn.addEventListener("click",function(){
            closeSyncDialog();
        });
    }

    /*
    画面が隠れた・見えるようになった時(v232)。
    出口を休ませない信号を、隠れている間は止め、見えたら(同期モードの
    画面が開いていれば)また流します。handleSyncKeepAwakeVisibility のコメント。
    */
    document.addEventListener("visibilitychange",function(){
        handleSyncKeepAwakeVisibility();
    });

})();
