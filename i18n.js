// Language layer: 0 = 简体中文, 1 = English, 2 = 日本語, 3 = 한국어.
// Chinese and English live inline next to each string in catalog.js / app.js; Japanese and Korean live here.
// Plush character names and bios fall back to English for ja/ko for now.

export const LANG_LABELS = ['中', 'EN', '日', '한'];
export const HTML_LANG = ['zh-CN', 'en', 'ja', 'ko'];

export function detectLang(nav = globalThis.navigator) {
  const l = (nav?.language || 'en').toLowerCase();
  if (l.startsWith('zh')) return 0;
  if (l.startsWith('ja')) return 2;
  if (l.startsWith('ko')) return 3;
  return 1;
}

// Strings that are new in this version, in all four languages.
export const EXTRA = {
  modeNight: ['黑金夜间', 'Luxe Night', 'ナイト', '나이트'],
  modeLight: ['奶油盲盒', 'Pastel Box', 'パステル', '파스텔'],
  modeGallery: ['明黄画廊', 'Pop Gallery', 'ギャラリー', '갤러리'],
  moreMenu: ['更多', 'Menu', 'メニュー', '메뉴'],
  themeLabel: ['界面主题', 'Theme', 'テーマ', '테마'],
  langLabel: ['语言', 'Language', '言語', '언어'],
  giftShort: ['🎁 领币', '🎁 Gift', '🎁 報酬', '🎁 선물'],
  dexShort: ['图鉴', 'Dex', '図鑑', '도감'],
  bentoMachines: ['全部 9 台', '9 Machines', '全9台', '전체 9대'],
  bentoMachinesSub: ['切换主题机台', 'Switch arcade', '台をえらぶ', '기계 바꾸기'],
  bentoDexSub: ['72 款全收集', 'All 72 models', '全72種一覧', '72종 도감'],
  bentoWsSub: ['AI 定制 3D 娃', 'Create 3D plush', 'オリジナル生成', 'AI 3D 인형'],
  bentoRelay: ['同台挑战', 'Relay Duel', '同じ盤面で挑戦', '같은 판 대결'],
  bentoRelaySub: ['邀好友补一爪', 'Share this board', '友だちにパス', '친구에게 공유'],
  pityTitle: ['⚡ 强力保底', '⚡ Pity Charge', '⚡ パワーチャージ', '⚡ 파워 충전'],
  soundOn: ['音乐', 'BGM', 'BGM', 'BGM'],
  soundOff: ['静音', 'Muted', 'ミュート', '음소거'],
  wsDesc: [
    '输入一句话设定，AI 将为你生成专属 3D 毛绒角色并投进当前娃娃机亲自抓取。',
    'Describe a character in one line and get your own 3D plush to drop into the machine.',
    'ひとことで設定を書くと、オリジナルの3Dぬいぐるみを作って台に入れられます。',
    '한 줄로 설정을 적으면 나만의 3D 인형을 만들어 기계에 넣을 수 있어요.',
  ],
  ugcGen: ['✦ 生成 3D 娃娃', '✦ Generate 3D plush', '✦ 3Dぬいを生成', '✦ 3D 인형 만들기'],
  ugcSpawn: ['投入当前娃娃机开抓！', 'Drop it into this machine!', 'この台に入れて遊ぶ！', '이 기계에 넣고 뽑기!'],
  ugcPh: [
    '描述物种、主色、穿搭、手持物与性格…',
    'Species, colors, outfit, item, personality…',
    '動物・色・服・持ち物・性格を書いてね…',
    '동물, 색, 옷, 소품, 성격을 적어 주세요…',
  ],
  enter: ['轻触开启营业 · TAP TO ENTER', 'TAP TO ENTER', 'タップしてはじめる', '탭해서 시작'],
  castSub: ['9 台主题机 · 72 款毛绒与模型', '9 themed machines · 72 plush & scale models', '9台のテーマ台 · 72種のぬい＆ミニチュア', '9개 테마 기계 · 72종 인형 & 미니어처'],
  secret: ['隐藏', 'SECRET', 'シークレット', '시크릿'],
  calloutPerfect: ['✦ PERFECT! 黄金时机下爪', '✦ PERFECT TIMING! +GRIP', '✦ PERFECT! ゴールドタイミング', '✦ PERFECT! 황금 타이밍'],
  calloutPower: ['⚡ FULL POWER! 满电压强力爪', '⚡ FULL VOLTAGE CLAW!', '⚡ フルパワー！', '⚡ 풀파워 집게!'],
  calloutClose: ['😱 差一毫米！好悬', '😱 SO CLOSE!', '😱 おしい！', '😱 아깝다!'],
  calloutWin: ['🎉 一爪入魂！', '🎉 CATCH!', '🎉 ゲット！', '🎉 뽑았다!'],
  calloutOrb: ['💥 震荡波爆发！退还 1 币 + 道具充能', '💥 SHOCKWAVE! +1 Coin & Tools', '💥 衝撃波！コイン返却＆チャージ', '💥 충격파! 코인 환급 + 도구 충전'],
  calloutMagnet: ['🧲 强磁吸锁！金属/闪光稳抓', '🧲 MAGNET LOCK! Metal & Shiny', '🧲 マグネットロック！', '🧲 자석 락온!'],
  calloutSweep: ['🥊 推拨横扫！冲向取偶口', '🥊 POWER SWEEP TO CHUTE!', '🥊 押し出しスイープ！', '🥊 출구로 밀어내기!'],
  modeNormal: ['经典爪', 'Classic', '標準', '기본'],
  modeMagnet: ['磁吸', 'Magnet', '磁石', '자석'],
  modeSweep: ['推拨', 'Sweep', '押出', '밀기'],
  traitLowG: ['🪐 低重力漂浮', '🪐 Low-G Float', '🪐 低重力', '🪐 저중력'],
  traitGlide: ['❄️ 顺滑滑轨', '❄️ Glide Rail', '❄️ スライド', '❄️ 슬라이드'],
  traitMetal: ['🧲 强磁金属台', '🧲 Metal Mag', '🧲 メタル台', '🧲 메탈 자석'],
};

const JA = {
  // catalog.js copy
  collection: 'コレクション', workshop: 'AIぬい工房', open: 'みんなのクレーンゲーム', title: 'いっしょにクレーン',
  tag: 'ゴールドの瞬間にツメを下ろそう。', live: '営業中', viewHint: 'タップで狙う · ドラッグで見回す',
  webgl: '3Dを起動できませんでした。WebGL 2対応のブラウザで開いてください。', machineLabel: 'いまの台',
  balance: 'コイン', refill: 'コイン補充', free: '無料プレイ', align: 'ねらう', rotate: 'ツメ回転', grab: 'ツメを下ろす',
  cost: '1コイン', keys: '矢印 / WASDで移動 · Q/Eで回転 · スペースでキャッチ', local: 'ローカル保存 · 課金なし',
  admin: '管理', share: 'ゲームをシェア', card: 'コレクションカード', saveCard: 'PNG保存', owned: 'マイコレクション', dex: '図鑑',
  empty: 'まだ空っぽ。最初の1体をつかまえよう。', ready: 'リングが金色に光ったらツメを下ろすとPERFECT！',
  lower: 'ツメが下りています…', close: 'ツメを閉じています…', lift: 'ゆっくり持ち上げ中…', carry: '取り出し口へ…',
  release: '取り出し口へ落下…', miss: 'おしい！金色のタイミングでつかむともっと強い。', win: 'ゲット！', new: '図鑑に登録',
  duplicate: 'コレクション +1', none: 'コインを補充すると続けられます。', copied: 'リンクをコピーしました！', started: '台を準備中…',
  // app.js questCopy
  challengeTitle: '無料チャレンジ', createQuest: '3回チャレンジを始める', caughtQuest: '友だちに挑戦',
  relayTitle: '✦ 同じ盤面チャレンジ', relayCta: '✦ この盤面で友だちに挑戦', relayNext: '✦ 次の友だちにパス',
  relayPop: '✦ おしい！この盤面で友だちに挑戦 →', relayGoal: '友だちと同じ3D盤面 · 無料2回', relayFree: '無料チャレンジ',
  relayWon: 'ゲット！コレクションに追加しました', relayLost: '2回使い切り！次の友だちにパスしよう',
  copyQuest: 'チャレンジリンクをコピー', retry: 'もう一度', lobby: 'ロビーへ戻る',
  invalid: 'リンクが無効です。通常の台で遊べます。', budget: '残り回数', freeClaw: '無料1回', won: 'チャレンジ成功',
  lost: '3回使い切り', wrong: '別のぬいぐるみをゲット。もう一度！', aimGoal: '3回以内にターゲットをゲット', used: '使用回数',
  giftBtn: '🎁 今日のプレゼント', giftGot: '今日のプレゼント +{n}コイン · {s}日連続', luck: 'ラッキー',
  luckTip: '外すたびにつかむ力がアップ。狙いも大事。', luckUp: 'ラッキー +1、次はもっと強くつかむ',
  luckFull: 'ラッキー満タン！狙えばいける', combo: '連続ゲット ×{n}！', shinyGot: '✦ シャイニー！レアだよ',
  shinySeen: '✦ シャイニー', shareCatch: 'シェア', saved: '画像を保存しました', setDone: '{m} コンプリート！+{n}コイン',
  sets: 'シリーズ', groupPhoto: '集合写真', coach1: '① 好きなぬいぐるみをタップ', coach2: '②「ツメを下ろす」を押す',
};

const KO = {
  collection: '컬렉션', workshop: 'AI 인형 공방', open: '함께하는 인형뽑기', title: '같이 뽑자',
  tag: '황금빛 순간에 집게를 내려요.', live: '영업 중', viewHint: '탭해서 조준 · 드래그로 둘러보기',
  webgl: '3D를 시작할 수 없어요. WebGL 2를 지원하는 브라우저에서 열어 주세요.', machineLabel: '현재 기계',
  balance: '코인', refill: '코인 충전', free: '무료 플레이', align: '조준', rotate: '집게 회전', grab: '집게 내리기',
  cost: '1코인', keys: '방향키 / WASD 이동 · Q/E 회전 · 스페이스 잡기', local: '로컬 저장 · 실제 결제 없음',
  admin: '관리', share: '게임 공유', card: '컬렉션 카드', saveCard: 'PNG 저장', owned: '내 컬렉션', dex: '도감',
  empty: '아직 비어 있어요. 첫 인형을 뽑아 보세요.', ready: '링이 금빛으로 빛날 때 내리면 PERFECT!',
  lower: '집게 내려가는 중…', close: '집게 닫는 중…', lift: '천천히 올리는 중…', carry: '출구로 이동 중…',
  release: '출구로 떨어지는 중…', miss: '아깝다! 금빛 타이밍에 잡으면 더 단단해요.', win: '뽑았다!', new: '도감 등록',
  duplicate: '컬렉션 +1', none: '코인을 충전하면 계속할 수 있어요.', copied: '링크를 복사했어요!', started: '기계 준비 중…',
  challengeTitle: '무료 챌린지', createQuest: '3회 챌린지 시작', caughtQuest: '친구에게 도전',
  relayTitle: '✦ 같은 판 챌린지', relayCta: '✦ 이 판으로 친구에게 도전', relayNext: '✦ 다음 친구에게 넘기기',
  relayPop: '✦ 아깝다! 이 판으로 친구에게 도전 →', relayGoal: '친구와 같은 3D 판 · 무료 2회', relayFree: '무료 도전',
  relayWon: '성공! 컬렉션에 추가했어요', relayLost: '2회 모두 사용! 다음 친구에게 넘겨요',
  copyQuest: '챌린지 링크 복사', retry: '다시 하기', lobby: '로비로',
  invalid: '링크가 유효하지 않아요. 일반 기계로 플레이할 수 있어요.', budget: '남은 횟수', freeClaw: '무료 1회',
  won: '챌린지 성공', lost: '3회 모두 사용', wrong: '다른 인형을 뽑았어요. 다시 도전!', aimGoal: '3회 안에 목표 인형 뽑기',
  used: '사용 횟수', giftBtn: '🎁 오늘의 선물 받기', giftGot: '오늘의 선물 +{n}코인 · {s}일 연속', luck: '행운',
  luckTip: '놓칠 때마다 집게 힘이 세져요. 조준도 중요해요.', luckUp: '행운 +1, 다음엔 더 세게 잡아요',
  luckFull: '행운 가득! 조준만 잘하면 돼요', combo: '연속 성공 ×{n}!', shinyGot: '✦ 샤이니! 아주 희귀해요',
  shinySeen: '✦ 샤이니', shareCatch: '공유', saved: '이미지를 저장했어요', setDone: '{m} 세트 완성! +{n}코인',
  sets: '시리즈', groupPhoto: '단체 사진', coach1: '① 마음에 드는 인형을 탭', coach2: '② "집게 내리기"를 눌러요',
};

export const I18N = { 2: JA, 3: KO };

// Machine names and stories for ja / ko, in themes[] order.
export const THEME_I18N = {
  2: [
    ['月あかりの宿', '月がおやすみしたあと、小さな旅人たちが泊まりにくる。'],
    ['こけの森郵便局', '森の手紙は、かならず届く。'],
    ['くもパン工房', '焼きたてのハグ、あたたかいうちにどうぞ。'],
    ['しおさい灯台', '小さな灯りが、大きな海を照らす。'],
    ['オービット駅', '宇宙の最終便、あなたの席はとってあるよ。'],
    ['三国志英傑', '桃園の灯の下、英雄たちがぬいぐるみに。'],
    ['水滸伝・梁山泊', '霧の水辺に、好漢たちが集う夜。'],
    ['ミッドナイト急行', '星の駅に汽笛がひびく。次はやさしい夢の駅。'],
    ['モデル格納庫', '飛行機やレトロ家電の精巧なミニチュアコレクション。'],
  ],
  3: [
    ['달빛 여관', '달이 퇴근하면, 작은 여행자들이 묵으러 와요.'],
    ['이끼숲 우체국', '숲속 편지는 꼭 도착해요.'],
    ['구름 베이커리', '갓 구운 포옹, 따뜻할 때 가져가세요.'],
    ['물결 등대', '작은 불빛 하나가 넓은 바다를 비춰요.'],
    ['궤도 정거장', '우주 막차에 당신 자리가 남아 있어요.'],
    ['삼국 영웅', '도원의 등불 아래, 영웅들이 인형이 되었어요.'],
    ['수호지 양산박', '안개 낀 물가에 호걸들이 모이는 밤.'],
    ['한밤의 특급열차', '별빛 승강장에 기적이 울려요. 다음 역은 포근한 꿈.'],
    ['미니어처 격납고', '비행기와 레트로 소품 정밀 미니어처 컬렉션.'],
  ],
};

export const RARITY_I18N = {
  2: ['コモン', 'アンコモン', 'レア', 'レジェンド'],
  3: ['일반', '고급', '희귀', '전설'],
};

// Workshop prompt chips: Chinese prompts for zh, English prompts (understood by the local parser) for others.
export const PROMPT_CHIPS = {
  zh: [
    ['披风奶茶傲娇橘猫', '穿紫色披风拿奶茶的傲娇橘猫'],
    ['皇冠宝剑小白龙', '戴皇冠持宝剑的小白龙少年'],
    ['POLO衫电竞柴犬', '穿天蓝POLO衫打游戏的开心柴犬'],
    ['簪花斗篷粉兔侠', '头戴小花披斗篷的粉兔女侠'],
  ],
  other: [
    ['Boba cat with cape', 'orange cat with purple cape holding boba tea'],
    ['Crowned white dragon', 'white dragon with a crown and a sword'],
    ['Gamer shiba in polo', 'happy shiba dog in a sky blue polo with a game controller'],
    ['Flower bunny knight', 'pink bunny with a flower and a cape'],
  ],
};
