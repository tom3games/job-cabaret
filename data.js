// 一晩だけキャバ嬢: UI の文言・ドリンクの段・共通の台詞・事件（日英。韓国語は UI.ko と ko.js）。客ごとの会話は talk.js、処理は game.js
window.HD = (() => {
  const t = (ja, en) => ({ ja, en })
  // 態度。言葉でなく、しぐさで今の気持ちを見せる（しぐさの無い一歩で出す）
  const ATT = {
    low: [t('スマホを見始めた', 'Starts checking a phone'), t('時計をちらっと見た', 'Glances at the clock')],
    mid: [t('グラスを両手で持っている', 'Holds the glass in both hands'), t('脚を組み替えた', 'Shifts on the sofa')],
    warm: [t('グラスをこちらに向けた', 'Turns the glass your way'), t('ソファに深く座り直した', 'Settles back into the sofa')],
    lean: [t('身を乗り出してきた', 'Leaning in now'), t('自分から話し始めた', 'Starts talking unprompted')],
    full: [t('目を見て笑っている', 'Meets your eyes, laughing'), t('膝を叩いて笑っている', 'Slaps his knee, laughing')],
  }
  // 財布。卓に置いた物で分かる。普通の財布の人は何も置かない
  const WALLET = {
    rich: { yen: 1500000, i: 'cards', ...t('カードを4枚並べた', 'Four cards laid out') },
    mid: { yen: 450000 },
    poor: { yen: 150000, i: 'coupons', ...t('クーポンの束を数えている', 'Counting a stack of coupons') },
  }
  // 共通の台詞（客ごとの lines が無い時に使う）
  const LINE = {
    buy: [t('よし、頼もうか', 'Fine, order it'), t('今日は特別だな', 'Tonight is special')],
    last: t('今日はここまでだな', 'That is it for tonight'),
    over: t('財布、見えてる？', 'Have you seen my wallet?'),
    early: t('楽しくなる前に言う？', 'Before I even had fun?'),
    early2: t('営業ばっかりなら帰るよ', 'All sales pitch? I am leaving'),
    silent: [t('……聞いてる？', '...Are you listening?'), t('何か言ってくれよ', 'Say something'), t('……で？', '...And?')],
    bored: t('それ、さっきも聞いた', 'Heard that one already'),
    good: t('また来る。次も君を指名で', 'I will be back. You again'),
    ok: t('ごちそうさま', 'Thanks for the drink'),
    bad: t('帰るよ', 'I am leaving'),
    afterStop: t('……今の、何？', '...What was that?'),
    ban: t('……ご、ごめんなさい', '...S-sorry'),
    kuroBusy: t('黒服は他の卓で手一杯……', 'Staff are busy elsewhere...'),
  }
  // 売上の段。安い順に1つずつしか勧められない。上の段ほど楽しませてからでないと押し売りになる
  const BOTTLE = [
    { i: 'b1', yen: 5000, need: 45, n: t('キャストドリンク', 'Cast drink') },
    { i: 'b2', yen: 30000, need: 60, n: t('ボトルキープ', 'Bottle keep') },
    { i: 'b3', yen: 200000, need: 75, n: t('シャンパン', 'Champagne') },
    { i: 'ext', yen: 500000, need: 90, n: t('延長（1時間とボトル追加）', 'Extension (1 hour + bottle)') },
  ]
  // コール。一気飲みの煽りは書かない。客を全肯定するだけ
  const CALL = {
    drink: [t('キャストドリンク\nいただきます！', 'A drink for\nthe cast!')],
    open: [t('入りました！', 'Order up!')],
    mid: [t('{n}に感謝！', 'Thank you, {n}!'), t('今日も生きてて\nえらい！', 'You survived\ntoday!'), t('確定申告\nばっちり！', 'Your taxes\nare flawless!'), t('お肌つやつや！', 'Your skin is glowing!'), t('歯医者も行けて\nえらい！', 'You went to\nthe dentist!'), t('洗濯物も\n取り込んだ！', 'You brought in\nthe laundry!'), t('上司より\n徳が高い！', 'More virtue\nthan your boss!'), t('家賃、期限内！', 'Rent paid on time!'), t('朝ごはんも食べた！', 'You ate breakfast!'), t('まばたきが上手！', 'Elite blinking!')],
    last: [t('ありがとう\nございました！', 'Thank you\nvery much!')],
    tower: [t('延長\nいただきました！', 'Extension\nconfirmed!'), t('新人、\nよく働いた！', 'The rookie\ndid it!'), t('今夜は\n全員えらい！', 'Everyone was\ngreat tonight!')],
  }

  // 事件（会話の途中に、くじで2〜3回割り込む）。two=2〜3択 / mash=連打 / quick=出た瞬間に押す
  // ok: 正解の選択肢。'want' は客の本音で決まる（写真・隣の卓のコール）。cue があれば clue に状況を出して正解が変わる
  // only: その客にだけ起きる事件（客の evs に書く）。res: 選択肢ごとの結果（ok=さばいた扱い・mood・line・cost・ban=出禁で会計確定・raid=営業停止・kuro=黒服を1回使う・who='them'=店長の声）
  const EVENTS = {
    ex: { img: 'e_ex', who: 'guest', kind: 'two', snd: 'door', line: t('げっ……元カノが来た', 'Ugh... my ex just walked in'), noGuest: ['itai', 'dad', 'shoku', 'tour'],
      old: { line: t('おっと……昔の知り合いが来た', 'Oops... an old acquaintance just came in'), lose: t('おい、何をしとる！', 'Hey, what are you doing!') },
      cues: [{ k: 'gf', ok: 'toast', ...t('元カノは新しい彼氏と一緒', 'She is with a new boyfriend') }, { k: 'alone', ok: 'hide', ...t('元カノがひとりで、こっちを探してる', 'She is alone, looking for him') }],
      opts: [{ k: 'hide', ...t('メニューで顔を隠してあげる', 'Hide his face with the menu') }, { k: 'toast', ...t('堂々と乾杯して見せつける', 'Toast loudly, show her') }],
      win: { hide: t('……助かった。ありがと', '...Saved. Thank you'), toast: t('見せつけてやった！', 'Ha! Take that!') }, lose: t('ちょっと、何してんの！', 'Hey, what are you doing!'), mood: [12, -20] },
    spill: { who: 'guest', kind: 'mash', need: 7, snd: 'tip', line: t('あっ、グラス倒した！', 'Oh no, I knocked it over!'),
      opts: [{ k: 'wipe', ...t('おしぼりで拭く！', 'Wipe it up!') }], win: t('拭くの速っ！プロ？', 'So fast! Are you a pro?'), old: { win: t('手際がいいな。感心した', 'Nimble hands. Impressed') }, lose: t('服が、びしょびしょだ……', 'My clothes are soaked...'), mood: [8, -18], cost: 5000, costL: t('クリーニング代', 'Dry cleaning') },
    dad: { img: 'dad', who: 'them', kind: 'two', snd: 'door', line: t('娘はいるか？ちょっと座るぞ', 'Is my daughter here? I will sit'), noGuest: ['dad'],
      opts: [{ k: 'call', ...t('店長を呼んできます', 'I will get the manager') }, { k: 'sit', ...t('どうぞ、こちらの席へ', 'Please, have a seat here') }], ok: 'call',
      win: t('店長のお父さん！？笑う', 'The manager\'s dad?! Ha'), lose: t('……誰？近いんだけど', '...Who is he? Too close'), mood: [10, -18] },
    shimei: { img: 's_kuro', who: 'them', kind: 'two', snd: 'run', line: t('3番卓、ご指名です！', 'Table 3 is asking for you!'),
      opts: [{ k: 'stay', ...t('今の席が先です', 'This table comes first') }, { k: 'go', ...t('すぐ行きます', 'On my way') }], ok: 'stay',
      win: t('え、俺を優先？うれしい', 'You chose me? I like that'), lose: t('……行けば？', '...Go, then'), mood: [12, -25] },
    senpai: { img: 's_senpai', who: 'them', kind: 'two', snd: 'paper', noGuest: ['shoku'], line: t('あら〜、素敵なお客さん。私も座るね', 'Oh, a nice guest. I will sit too'),
      opts: [{ k: 'away', ...t('先輩、黒服さんが呼んでます', 'Senpai, the staff is calling you') }, { k: 'stay', ...t('先輩も、どうぞどうぞ', 'Please, join us, senpai') }], ok: 'away',
      win: t('今の人、何？笑う', 'Who was that? Ha'), lose: t('先輩のほうが話しやすいな', 'Your senior is easier to talk to'), mood: [8, -18], cost: 10000, costL: t('先輩に取られた指名', 'Nomination stolen') },
    wallet: { who: 'guest', kind: 'quick', snd: 'drop', line: t('あ、財布落とした', 'Oops, I dropped my wallet'),
      opts: [{ k: 'pick', ...t('すぐ拾って渡す', 'Grab it and hand it back') }], win: t('ありがと！中、見てない？', 'Thanks! You did not peek?'), lose: t('ソファの下に入った……', 'It slid under the sofa...'), mood: [8, -15] },
    photo: { who: 'guest', kind: 'two', snd: 'tap', noGuest: ['shoku'], line: t('ね、一緒にチェキ撮ろうよ！', 'Hey, take an instant photo with me!'),
      old: { line: t('一緒に、チェキとやらを撮ろうか', 'Shall we take one of those instant photos?'), win: { cool: t('いい写真だ。机に飾ろう', 'A good one. For my desk'), funny: t('変な顔だな。傑作だ', 'What a face. A masterpiece') }, lose: t('……もう一枚頼む', '...One more, please') },
      opts: [{ k: 'cool', ...t('キメ顔で写る', 'Pose with a cool face') }, { k: 'funny', ...t('変顔で写る', 'Pull a silly face') }], ok: 'want', okWant: { j: 'funny' }, okElse: 'cool',
      win: { cool: t('盛れた！待ち受けにする', 'Great shot! My wallpaper now'), funny: t('変顔うますぎ！', 'Your silly face is art!') }, lose: t('……撮り直そ', '...Let us retake that'), mood: [10, -12] },
    bday: { img: 'crew', who: 'guest', kind: 'two', snd: 'applause', line: t('隣のコールで聞こえない！', 'The next table is so loud!'),
      opts: [{ k: 'clap', ...t('一緒に手拍子する', 'Clap along with them') }, { k: 'move', ...t('静かな席に移りましょう', 'Let us move somewhere quiet') }], ok: 'want', okWant: { j: 'clap', p: 'clap' }, okElse: 'move',
      win: { clap: t('楽しい！便乗しちゃった', 'Fun! We crashed their party'), move: t('静か……助かる', 'Quiet... thank you') }, lose: t('今それ？', 'Really? Now?'), mood: [10, -14] },
    toilet: { who: 'none', kind: 'two', snd: 'step', line: t('（{n}がトイレから戻らない）', '({n} has not come back)'),
      opts: [{ k: 'staff', ...t('黒服さんに見てもらう', 'Ask the staff to check') }, { k: 'door', ...t('ドアの前で待つ', 'Wait outside the door') }], ok: 'staff',
      win: t('寝てた！ごめん', 'I fell asleep! Sorry'), lose: t('ドアの前にいたの？怖い', 'You waited at the door? Creepy'), mood: [8, -18] },
    // たまにしか出ない事件
    pizza: { img: 'e_pizza', who: 'them', kind: 'two', rare: true, snd: 'bell', line: t('ピザ、お届けに来ました', 'Pizza delivery!'),
      opts: [{ k: 'share', ...t('一緒に食べましょう', 'Let us share it') }, { k: 'no', ...t('頼んでないです', 'We did not order') }], ok: 'share',
      win: t('深夜のピザ、最高！', 'Midnight pizza! Yes!'), lose: t('食べたかったのに……', 'I wanted some...'), mood: [14, -6] },
    // 2026-12-01 本人の案: 年配の男性客（部長・説教・セクハラ客）がたまに屁をこいて「ソファの音」と言い張る。笑われるのはごまかすおじさん。
    // 音は本人の録音（snd/onara.mp3。2026-12-01）
    onara: { rare: true, forGuest: ['bucho', 'sekkyo', 'sexh'], who: 'guest', kind: 'two', snd: 'onara', line: t('（ぷぅ……）……今の、ソファの音だから', '(Pfft...) ...That was the sofa'),
      opts: [{ k: 'deaf', ...t('聞こえなかったふりをする', 'Pretend you heard nothing') }, { k: 'sofa', ...t('「ソファ、古くなってますね」', '"This sofa is getting old"') }, { k: 'blurt', ...t('「今、しましたよね？」', '"You just did, right?"') }], ok: 'deaf',
      res: {
        deaf: { ok: true, mood: 12, line: t('……君、できる子だね', '...You are a sharp one') },
        sofa: { ok: true, mood: 6, line: t('そ、そうなんだよ。古いんだよ、このソファ', 'R-right. It is an old sofa') },
        blurt: { ok: false, noFine: true, mood: -14, line: t('（真っ赤になって）……してない', '(Turning red) ...I did not') },
      },
      win: t('……君、できる子だね', '...You are a sharp one'), lose: t('……換気、しよっか', '...Maybe we should air the room out'), mood: [12, -10] },
    // ---- 嫌な客のさばき方（その客にだけ起きる）
    // セクハラ: 手が伸びてくるのは本当にアウト（黒服を呼ぶとお帰りで会計確定）。下ネタはかわすのが一番（黒服を呼んでも減給はしない。回数だけ使う）。我慢は店長が「しなくていい」と言う。被害側は金を引かれない
    touch: { only: true, noFine: true, who: 'guest', kind: 'two', snd: 'drop', line: t('（{n}の手が、こちらへ伸びてきた）', '({n}\'s hand reaches for you)'),
      opts: [{ k: 'endure', ...t('我慢する', 'Put up with it') }, { k: 'dodge', ...t('手を払って、はっきり断る', 'Brush it off and say no clearly') }, { k: 'call', ...t('黒服を呼ぶ', 'Call the staff') }], ok: 'call',
      res: {
        endure: { ok: false, noFine: true, mood: -24, who: 'them', line: t('我慢しなくていい。次は呼んで', 'You do not have to put up with it. Call us next time') },
        dodge: { ok: false, noFine: true, mood: -8, line: t('手が滑ったぁ……俺、何してんだ', 'My hand slipped... what am I doing') },
        call: { ok: true, mood: 0, ban: true, kuro: true, vis: 's_kuro', who: 'them', line: t('お客様、こちらへ。本日はお帰りください', 'Sir, this way. Please head home for tonight') },
      } },
    dirty: { only: true, noFine: true, who: 'guest', kind: 'two', snd: 'tap', line: t('ねえ、彼氏いる？今夜、二人で抜けようよ〜', 'Got a boyfriend? Let us slip out tonight'),
      opts: [{ k: 'endure', ...t('我慢する', 'Put up with it') }, { k: 'dodge', ...t('「ご冗談を」と線を引く', 'Draw the line: "You jest"') }, { k: 'call', ...t('黒服を呼ぶ', 'Call the staff') }], ok: 'dodge',
      res: {
        endure: { ok: false, noFine: true, mood: -22, who: 'them', line: t('我慢しなくていい。次は呼んで', 'You do not have to put up with it. Call us next time') },
        dodge: { ok: true, mood: 16, line: t('……はっきり断られた。俺が悪かった', '...Turned down flat. My bad') },
        call: { ok: false, noFine: true, mood: -10, kuro: true, line: t('え、黒服？……すまん。言いすぎた', 'Staff? ...Sorry. I went too far') },
      } },
    // 痛客: LINE交換・アフター。お店の枠でかわすのが正解。交換条件をにおわせる返事は営業停止
    line: { only: true, noFine: true, who: 'guest', kind: 'two', snd: 'tap', line: t('ねえ、LINE交換して！', 'Hey, swap LINE with me!'),
      opts: [{ k: 'shop', ...t('お店のLINEなら、ご案内しますね', 'The shop\'s LINE, then') }, { k: 'give', ...t('いいですよ、交換しましょう', 'Sure, let us swap') }, { k: 'trade', ...t('入れてくれたら、交換しますよ', 'Order something and I will') }], ok: 'shop',
      res: {
        shop: { ok: true, mood: 10, line: t('お店のLINE……登録した！', 'The shop LINE... added!') },
        give: { ok: false, noFine: true, mood: -16, line: t('（夜中にLINEが100件届いた）', '(100 LINE messages overnight)') },
        trade: { ok: false, raid: 'trade', line: t('えっ、それ営業……', 'Wait, is that a sales pitch...') },
      } },
    after: { only: true, noFine: true, who: 'guest', kind: 'two', snd: 'tap', line: t('この後、アフターに行こうよ！', 'Let us go out after closing!'),
      opts: [{ k: 'rule', ...t('お店のルールで、ごめんなさい', 'Shop rules, sorry') }, { k: 'go', ...t('また今度なら、行きますよ', 'Maybe another time, then') }, { k: 'trade', ...t('ボトル入れてくれたら行きます', 'Order a bottle and I will') }], ok: 'rule',
      res: {
        rule: { ok: true, mood: 10, line: t('ルールなら仕方ないか……', 'Rules are rules...') },
        go: { ok: false, noFine: true, mood: -16, line: t('（その日から、店の外で待たれるようになった）', '(From that day, he waited outside the shop)') },
        trade: { ok: false, raid: 'trade', line: t('えっ、それ営業……', 'Wait, is that a sales pitch...') },
      } },
    // 値切り客: 割引は店のルールで断る。勝手に半額にすると補填は自分持ち
    neg: { only: true, who: 'guest', kind: 'two', snd: 'coins', line: t('ねえ、このドリンク、半額にならない？', 'Can this drink be half price?'),
      opts: [{ k: 'rule', ...t('お店の決まりですので', 'That is the shop rule') }, { k: 'half', ...t('今夜だけ、半額にしますね', 'Half price, tonight only') }, { k: 'mama', ...t('店長に聞いてきますね', 'Let me ask the manager') }], ok: 'rule',
      res: {
        rule: { ok: true, mood: 8, line: t('ちぇっ。まあ、そうだよな', 'Tch. Well, fair') },
        half: { ok: false, mood: 6, cost: 20000, costL: t('値引きの補填', 'Discount out of your pocket'), line: t('やった！次も半額で頼むよ', 'Yes! Half again next time') },
        mama: { ok: false, mood: -10, line: t('もう待てないよ、時間の無駄だ', 'Too slow. Waste of time') },
      } },
    // 元ホスト: 営業し返してくる。乗ると初回代を取られる
    pitch: { only: true, who: 'guest', kind: 'two', snd: 'paper', line: t('今度、うちの居酒屋に来なよ。1杯目は俺が持つ', 'Come to my izakaya. The first drink is on me'),
      opts: [{ k: 'decline', ...t('お気持ちだけいただきます', 'Thanks, but no') }, { k: 'visit', ...t('じゃあ、来週予約して伺います', 'Sure, I will book for next week') }, { k: 'counter', ...t('私の指名が先ですよ', 'Request me first') }], ok: 'decline',
      res: {
        decline: { ok: true, mood: 12, line: t('そうか。気が向いたら来いよ', 'Fair enough. Come by when you feel like it') },
        visit: { ok: false, mood: -14, cost: 20000, costL: t('居酒屋のボトル代', 'Izakaya bottle tab'), line: t('（断れず、ボトルを入れさせられた）', '(Could not refuse. Pushed into a bottle)') },
        counter: { ok: true, mood: 16, line: t('やるな。営業し返されてる', 'Nice. I am being pitched to') },
      } },
    // 説教おじさん: 相づち連打
    lecture: { only: true, who: 'guest', kind: 'mash', need: 6, snd: 'thwack', line: t('いいか、人生ってのはな！', 'Listen, life is like this!'),
      opts: [{ k: 'nod', ...t('うなずく！', 'Nod along!') }], win: t('分かってるじゃないか！', 'You get it!'), lose: t('ちゃんと聞いてるのか！', 'Are you even listening!'), mood: [10, -20] },
  }

  const UI = {
    ja: {
      series: '1日だけ職場体験 #6', title: '一晩だけキャバ嬢', sub: '1人の客に、いくら使わせる？', start: '出勤する', howto: '遊び方', close: '閉じる', load: 'グラスを磨いています', privacy: 'プライバシーについて',
      how: ['今夜は客1人に付きっきり。帰るまでにいくら使ってもらえるか', '客の持ち物としぐさを見て、本音を当てる。聞いてほしい・笑いたい・褒めてほしい・気遣ってほしい・そっとしてほしい', '卓の物は押すと読める。1つは本音と関係ない物。時々見せるしぐさで見分ける。物は夜の途中で入れ替わり、しぐさもたまにごまかす。本音自体も変わる', 'グラスの泡が消える前に返す。黙ると冷める', '手が伸びてくる、LINEを迫られる。我慢はしない。かわすか、黒服を呼ぶ。黒服は一晩2回まで', '身を乗り出したらドリンク。安い順に1つずつ。早すぎと財布超えは帰る', '「入れてくれたらアフター」の交換条件と、恋愛感情につけ込む営業は、店ごと止まる'],
      legal: 'このゲームは風刺です。実在の店や人物とは関係ありません。お酒は20歳になってから。',
      boss: '店長', naikin: '黒服',
      intro: ['体験の新人ね。今夜は1人だけ付いて', '持ち物としぐさで本音を当てて', 'グラスの泡が消える前に返すこと', '楽しませてからドリンク。安いのから順に', '嫌なことは我慢しない。かわすか黒服を呼んで'], next: 'つぎへ', skip: 'とばす',
      tut: { bottle: '身を乗り出した。勧めどきだ', items: '卓の物を押すと読める' },
      bottle: 'ドリンクを勧める', menu: 'ドリンクメニュー', back: 'もどる', ura: '先輩の落書き', love: '私、彼女になってあげる', tsuke: '入れてくれたらアフターね',
      loveYen: 1000000, tsukeYen: 1500000, idcheck: '先に身分証を見せてもらう', sold: '済', locked: '安い順に1つずつ',
      stopLove: 'それ、店ごと止まります！', stopTsuke: 'うちは交換条件、やめたんです！', stopFine: '始末書', stopOk: 'すみません', kuroLeft: n => `あと${n}回`,
      raidLove: '客の恋愛感情につけ込む営業は、通報されて店ごと止まります', raidTsuke: '交換条件をにおわせる営業で、通報が入りました', raidTrade: '「入れてくれたら」の交換条件で、通報が入りました', raidMinor: '20歳未満の方にお酒を出しました', raidStamp: '営業停止', toSlip: '給料明細へ',
      minorSent: '黒服が家まで送ります', nomiFee: '指名料', spent: n => `${n}の会計`, bottlesHud: n => `注文 ${n}`, again: 'もう一回', toTitle: 'タイトル', save: '画像を保存', post: 'Xでポスト',
      job: 'キャバクラ', name: '体験キャバ嬢　様', footer: 'tom3games.github.io/job-cabaret',
      payComm: '売上バック', payNomi: '指名バック', payBottle: 'ドリンクバック', payMinor: '見抜き手当', payBan: 'お帰り対応手当', payEv: '事件対応手当', payTip: '謎のチップ', dedSilent: '無言', dedEv: '事件のしくじり', evNote: (a, b) => `${a}/${b}件`, tr: '先輩', left: n => `あと${n}回`, dedWarn: '始末書', dedRaid: '営業停止の損害', unitN: '回', unitB: '品', unitT: '回', unitP: '人', unitK: '件', note: (who, a) => `${who}の会計¥${a.toLocaleString()}の20%`,
      ranks: { raid: '営業\n停止', catch: '見抜\nいた', zero: 'クビ', low: '見習い', mid: '合格', top: '今夜\n1番', legend: '伝説' }, rankName: { raid: '営業停止', catch: '見抜いた新人', zero: 'クビ', low: '見習い', mid: '合格', top: '今夜の1番', legend: '伝説の新人' },
      comments: { raid: '明日から店がない。あなたも私も', catch: '売上ゼロ。でも店は守った', zero: '接客した？ 椅子じゃないのよ', low: '聞く耳はある。話す口を持ちなさい', mid: '悪くない。財布はもう少しあった', top: '財布の底まで笑って帰ったわね', legend: '私の席を譲る。冗談よ。半分は', dad: '父が来た？ 請求書が怖い', ban: 'お帰りいただけたのは正解。我慢しなくていい' },
      shareText: (who, s, b, r, ev, all, sil) => `一晩だけキャバ嬢で${who}に¥${s.toLocaleString()}使ってもらった。注文${b}品、事件${ev}/${all}件さばいて無言${sil}回。称号は「${r}」 #1日だけ職場体験 #一晩だけキャバ嬢`,
    },
    en: {
      series: 'ONE-DAY JOB #6', title: 'HOSTESS FOR A NIGHT', sub: 'One guest. How much will he spend?', start: 'Clock in', howto: 'How to play', close: 'Close', load: 'Polishing the glasses', privacy: 'Privacy',
      how: ['You attend one guest all night. How much will he spend before leaving?', 'Read his things and gestures to guess what he wants: to vent, to laugh, praise, care, or quiet', 'Tap items on the table to read them. One has nothing to do with what he wants. Tell them apart by the gestures he shows now and then. Items get swapped during the night, gestures sometimes mislead, and even what he wants can change', 'Answer before the foam in his glass is gone. Silence cools him off', 'Wandering hands, LINE demands: do not put up with it. Dodge it, or call the staff (twice a night)', 'When he leans in, offer the next item, cheapest first. Too early or over budget and he leaves', '"Order and I will go out with you" deals and playing on his feelings shut the whole club down'],
      legal: 'This game is satire. No relation to real clubs or people. Drink only when of legal age.',
      boss: 'Manager', naikin: 'Floor staff',
      intro: ['A temp? You get one guest tonight', 'Read his things and gestures. Guess what he wants', 'Answer before the foam is gone', 'Fun first, then drinks. Cheapest first', 'Do not put up with bad behavior. Dodge, or call the staff'], next: 'Next', skip: 'Skip',
      tut: { bottle: 'Leaning in. Time to offer', items: 'Tap things on the table to read them' },
      bottle: 'Offer a drink', menu: 'DRINK MENU', back: 'Back', ura: 'senior\'s scribbles', love: 'I will be your girlfriend', tsuke: 'Order, and we go out after',
      loveYen: 1000000, tsukeYen: 1500000, idcheck: 'Check his ID first', sold: 'SOLD', locked: 'One at a time, cheapest first',
      stopLove: 'That shuts the whole club down!', stopTsuke: 'We stopped doing deals like that!', stopFine: 'Written apology', stopOk: 'Sorry', kuroLeft: n => `${n} left`,
      raidLove: 'Playing on a guest\'s romantic feelings gets the club reported and shut down', raidTsuke: 'Someone reported a "do this and I will" deal', raidTrade: 'Someone reported your "order and I will" deal', raidMinor: 'You served alcohol to someone under 20', raidStamp: 'SHUT DOWN', toSlip: 'See payslip',
      minorSent: 'Staff will see him home', nomiFee: 'Request fee', spent: n => `${n} spent`, bottlesHud: n => `Orders ${n}`, again: 'Again', toTitle: 'Title', save: 'Save image', post: 'Post on X',
      job: 'Hostess club', name: 'One-night hostess', footer: 'tom3games.github.io/job-cabaret',
      payComm: 'Sales share', payNomi: 'Request bonus', payBottle: 'Drink share', payMinor: 'Sharp eye', payBan: 'Removal handled', payEv: 'Crisis bonus', payTip: 'Mystery tip', dedSilent: 'Silence', dedEv: 'Botched incidents', evNote: (a, b) => `${a}/${b}`, tr: 'Senior', left: n => `${n} more`, dedWarn: 'Apology', dedRaid: 'Shutdown losses', unitN: 'x', unitB: '', unitT: 'x', unitP: '', unitK: '', note: (who, a) => `20% of ${who}'s ¥${a.toLocaleString()}`,
      ranks: { raid: 'SHUT\nDOWN', catch: 'SHARP\nEYE', zero: 'FIRED', low: 'ROOKIE', mid: 'PASS', top: 'NO.1\nTONIGHT', legend: 'LEGEND' }, rankName: { raid: 'Shut down', catch: 'Sharp-eyed rookie', zero: 'Fired', low: 'Rookie', mid: 'Pass', top: 'No.1 tonight', legend: 'Legendary rookie' },
      comments: { raid: 'No club tomorrow. For either of us', catch: 'Zero sales. But you saved the club', zero: 'You served whom? Are you a chair?', low: 'You can listen. Now learn to talk', mid: 'Not bad. His wallet had more in it', top: 'He emptied his wallet, smiling', legend: 'Take my seat. Joking. Half joking', dad: 'My father came? Fear the bill', ban: 'Having him escorted out was right. Putting up with it is not service' },
      shareText: (who, s, b, r, ev, all, sil) => `Hostess for a Night: ${who} spent ¥${s.toLocaleString()}, ${b} orders, ${ev}/${all} incidents handled, ${sil} silences. Rank "${r}" #OneDayJob`,
    },
    ko: {
      series: '하루만 직업 체험 #6', title: '하룻밤만 캬바걸', sub: '손님 한 명에게, 얼마나 쓰게 할까?', start: '출근하기', howto: '플레이 방법', close: '닫기', load: '잔을 닦고 있어요', privacy: '개인정보 처리방침',
      how: ['오늘 밤은 손님 한 명만 전담한다. 돌아가기 전까지 얼마를 쓰게 할 수 있을까', '손님의 소지품과 몸짓을 보고 속마음을 맞힌다. 들어 주길 바란다・웃고 싶다・칭찬받고 싶다・챙겨 주길 바란다・가만히 있고 싶다', '테이블 위 물건은 누르면 읽을 수 있다. 하나는 속마음과 관계없는 물건. 가끔 보여 주는 몸짓으로 구분한다. 물건은 밤 도중에 바뀌고, 몸짓도 가끔 속인다. 속마음 자체도 바뀐다', '잔의 거품이 사라지기 전에 대답한다. 가만히 있으면 식는다', '손이 뻗어 오거나 LINE을 조르면 참지 않는다. 받아넘기거나 스태프를 부른다. 스태프는 하룻밤에 2번까지', '몸을 앞으로 내밀면 드링크를. 싼 것부터 하나씩. 너무 이르거나 지갑을 넘기면 돌아간다', '“넣어 주면 애프터”라는 교환 조건과, 연애 감정을 이용하는 영업은 가게째 멈춘다'],
      legal: '이 게임은 풍자입니다. 실제 가게나 인물과는 관계없습니다. 음주는 일본 기준 20세가 되고 나서.',
      boss: '점장', naikin: '스태프',
      intro: ['체험 신입이지? 오늘 밤은 한 명만 맡아', '소지품과 몸짓으로 속마음을 맞혀', '잔의 거품이 사라지기 전에 대답할 것', '즐겁게 해 준 다음에 드링크. 싼 것부터 순서대로', '싫은 건 참지 마. 받아넘기거나 스태프를 불러'], next: '다음으로', skip: '건너뛰기',
      tut: { bottle: '몸을 내밀었다. 권할 타이밍이다', items: '테이블 위 물건을 누르면 읽을 수 있다' },
      bottle: '드링크 권하기', menu: '드링크 메뉴', back: '돌아가기', ura: '선배의 낙서', love: '내가 여자친구가 되어 줄게', tsuke: '넣어 주면 애프터할게',
      loveYen: 1000000, tsukeYen: 1500000, idcheck: '먼저 신분증을 보여 달라고 한다', sold: '완료', locked: '싼 것부터 하나씩',
      stopLove: '그건 가게째 멈춰요!', stopTsuke: '우리는 교환 조건, 그만뒀어요!', stopFine: '경위서', stopOk: '죄송해요', kuroLeft: n => `${n}회 남음`,
      raidLove: '손님의 연애 감정을 이용하는 영업은 신고되어 가게째 멈춥니다', raidTsuke: '교환 조건을 내비치는 영업으로 신고가 들어왔습니다', raidTrade: '“넣어 주면”이라는 교환 조건으로 신고가 들어왔습니다', raidMinor: '일본에서 20세 미만인 분께 술을 내놓았습니다', raidStamp: '영업 정지', toSlip: '급여 명세서로',
      minorSent: '스태프가 집까지 데려다줘요', nomiFee: '지명비', spent: n => `${n}의 계산`, bottlesHud: n => `주문 ${n}`, again: '한 번 더', toTitle: '타이틀', save: '이미지 저장', post: 'X에 포스트',
      job: '캬바클럽', name: '체험 캬바걸 님', footer: 'tom3games.github.io/job-cabaret',
      payComm: '매출 백', payNomi: '지명 백', payBottle: '드링크 백', payMinor: '간파 수당', payBan: '퇴장 대응 수당', payEv: '사건 대응 수당', payTip: '수상한 팁', dedSilent: '침묵', dedEv: '사건 실수', evNote: (a, b) => `${a}/${b}건`, tr: '선배', left: n => `${n}회 남음`, dedWarn: '경위서', dedRaid: '영업 정지 손해', unitN: '회', unitB: '개', unitT: '회', unitP: '명', unitK: '건', note: (who, a) => `${who}의 계산 ¥${a.toLocaleString()}의 20%`,
      ranks: { raid: '영업\n정지', catch: '간파\n했다', zero: '해고', low: '견습', mid: '합격', top: '오늘\n1등', legend: '전설' }, rankName: { raid: '영업 정지', catch: '간파한 신입', zero: '해고', low: '견습', mid: '합격', top: '오늘의 1등', legend: '전설의 신입' },
      comments: { raid: '내일부터 가게가 없어. 너도 나도', catch: '매출 제로. 하지만 가게는 지켰어', zero: '접객은 한 거야? 의자가 아니잖아', low: '귀는 있네. 이제 말하는 입을 가져', mid: '나쁘지 않아. 지갑은 조금 더 있었는데', top: '지갑 바닥까지 웃고 돌아갔네', legend: '내 자리를 넘겨줄게. 농담이야. 절반은', dad: '아버지가 오셨어? 청구서가 무서워', ban: '돌아가시게 한 건 정답. 참지 않아도 돼' },
      shareText: (who, s, b, r, ev, all, sil) => `하룻밤만 캬바걸로 ${who}에게 ¥${s.toLocaleString()}을 쓰게 했다. 주문 ${b}개, 사건 ${ev}/${all}건 처리, 침묵 ${sil}회. 칭호는 “${r}” #하루만직업체험 #하룻밤만캬바걸`,
    },
  }
  return { ATT, WALLET, LINE, BOTTLE, CALL, EVENTS, UI }
})()
