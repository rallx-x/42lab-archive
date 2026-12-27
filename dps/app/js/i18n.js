/* 인형 계산기 · 화면 글 번역 — 42LAB 기록 열람실 i18n.js 와 같은 방식 · 같은 용어
   - 화면에 그려진 한국어 글을 그 자리에서 고른 언어로 바꿈 (인형 · 스킬 · 세트 · 능력치 이름은 데이터에서 바로 그 언어로 옴)
   - 표 순서: [한국어, 日本語, English, 繁體中文, 简体中文]
   - 언어: ?lang=ja|en|tw|zh|ko (42LAB 에서 링크할 때) → 브라우저 저장(pnc-dps.lang)
   - 새 화면 글을 넣으면 여기 한 줄 추가. 빠진 글은 한국어 그대로 보임 */
(function(){
'use strict';
const LANGS=[['ko','한국어'],['ja','日本語'],['en','English'],['tw','繁體中文'],['zh','简体中文']];
let lang='ko';
try{const q=new URLSearchParams(location.search).get('lang');if(LANGS.some(([id])=>id===q))localStorage.setItem('pnc-dps.lang',q)}catch(e){}
try{const v=localStorage.getItem('pnc-dps.lang');if(LANGS.some(([id])=>id===v))lang=v}catch(e){}
window.UI_LANG=lang;window.UI_LANGS=LANGS;
window.setLang=id=>{try{localStorage.setItem('pnc-dps.lang',id)}catch(e){}location.reload()};
if(lang==='ko'){window.L=s=>s;window.I18N_ADD=()=>{};window.applyI18n=()=>{};return}
const I={ja:1,en:2,tw:3,zh:4}[lang];

/* ---------- 그대로 바뀌는 글 ---------- */
const D=[
// 머리 · 탭
['뉴럴 클라우드 계산기 — 육성 · 작전능력 · 최대 성능','ニューラルクラウド 計算機 — 育成 · 作戦能力 · 最大性能','Neural Cloud Calculator — Growth · Combat Effectiveness · Max Build','雲圖計劃 計算器 — 培養 · 作戰效能 · 最大性能','云图计划 计算器 — 培养 · 作战效能 · 最大性能'],
['//:_ 인형 계산기','//:_ 人形計算機','//:_ Doll Calculator','//:_ 人形計算器','//:_ 人形计算器'],
['알고리즘','アルゴリズム','Algorithms','演算法','算法'],
['육성','育成','Growth','培養','培养'],
['작전 능력','作戦能力','Combat Eff.','作戰效能','作战效能'],
['최대 성능','最大性能','Max Build','最大性能','最大性能'],
['추천 빌드','おすすめビルド','Recommended Builds','推薦配置','推荐配置'],
['빌드 코드','ビルドコード','Build Code','配置代碼','配置代码'],
['일러스트 위치','イラスト位置','Art Position','立繪位置','立绘位置'],
['커스텀','カスタム','Custom','自訂','自定义'],
['이미지로 저장','画像で保存','Save as Image','存成圖片','保存为图片'],
['데이','デイ','Day','日間','日间'],['미들','ミドル','Mid','中間','中间'],['나이트','ナイト','Night','夜間','夜间'],
['데이터','データ','Data','資料','数据'],
['© Sunborn Network Technology Co., Ltd. / MICA Team · 제작','© Sunborn Network Technology Co., Ltd. / MICA Team · 制作','© Sunborn Network Technology Co., Ltd. / MICA Team · Made by','© Sunborn Network Technology Co., Ltd. / MICA Team · 製作','© Sunborn Network Technology Co., Ltd. / MICA Team · 制作'],
['· 팬 제작, 비공식','· ファンメイド・非公式','· Fan-made, unofficial','· 粉絲製作・非官方','· 粉丝制作・非官方'],
['© Sunborn Network Technology Co., Ltd. / MICA Team · 제작 @Sueyoiwife','© Sunborn Network Technology Co., Ltd. / MICA Team · 制作 @Sueyoiwife','© Sunborn Network Technology Co., Ltd. / MICA Team · Made by @Sueyoiwife','© Sunborn Network Technology Co., Ltd. / MICA Team · 製作 @Sueyoiwife','© Sunborn Network Technology Co., Ltd. / MICA Team · 制作 @Sueyoiwife'],
['언어','言語','Language','語言','语言'],
// 인형 화면 (캔버스)
['작전능력','作戦能力','Combat Effectiveness','作戰效能','作战效能'],
['마인드 확장','マインド拡張','Neural Expansion','心智擴容','心智扩容'],
['친밀도','親密度','Intimacy','親密度','亲密度'],
['무장각인','武装刻印','Arma Inscripta','武裝刻印','武装刻印'],
['미해금','未解放','Locked','未解鎖','未解锁'],
['재능','潜在能力','Potential','潛能','潜能'],
['돌파','突破','Break','突破','突破'],
['공격 성장','攻撃成長','ATK Growth','攻擊成長','攻击成长'],['연산 성장','演算成長','Hashrate Growth','算力成長','算力成长'],['체력 성장','HP成長','HP Growth','生命成長','生命成长'],
['물방 성장','物理防御成長','Phys.DEF Growth','物防成長','物防成长'],['산방 성장','演算防御成長','Op.DEF Growth','算防成長','算防成长'],
['서약하기','誓約する','Make Oath','誓約','誓约'],['서약 보기','誓約を見る','View Oath','查看誓約','查看誓约'],['소중한 추억','大切な思い出','Precious Memories','珍貴回憶','珍贵回忆'],
['전속 칭호','専用称号','Exclusive Title','專屬稱號','专属称号'],['애칭 설정','愛称設定','Set Nickname','暱稱設定','昵称设定'],['추가 버프','追加バフ','Extra Buff','額外加成','额外加成'],
// 상태 입력
['인형','人形','Doll','人形','人形'],['검색','検索','Search','搜尋','搜索'],['이름 · 영문 · 애칭 · 번호','名前 · 英語名 · 愛称 · 番号','Name · English · nickname · ID','名稱 · 英文 · 暱稱 · 編號','名称 · 英文 · 昵称 · 编号'],
['찾는 인형이 없어요','該当する人形がいません','No matching doll','找不到人形','找不到人形'],
['일러스트','イラスト','Art','立繪','立绘'],['없음','なし','None','無','无'],
['현재','現在','Current','目前','当前'],['목표','目標','Target','目標','目标'],['육성 상태 (현재)','育成状態（現在）','Growth state (current)','培養狀態（目前）','培养状态（当前）'],
['성급','星級','Stars','星級','星级'],['레벨','レベル','Level','等級','等级'],['재능돌파','潜在突破','Potential Breakthrough','潛能突破','潜能突破'],
['스킬','スキル','Skills','技能','技能'],['패시브','パッシブ','Passive','被動','被动'],['자동','オート','Auto','自動','自动'],['궁극기','必殺技','Ultimate','終極技','终极技'],
['패시브 스킬','パッシブスキル','Passive skill','被動技能','被动技能'],['자동 스킬','オートスキル','Auto skill','自動技能','自动技能'],
['3★부터 해금','3★から解放','Unlocks at 3★','3★解鎖','3★解锁'],['16+ = 서약','16以上 = 誓約','16+ = Oath','16以上 = 誓約','16以上 = 誓约'],['서약','誓約','Oath','誓約','誓约'],
['전자대항 (계정 설정)','電子対抗（アカウント設定）','Electronic Warfare (account)','電子對抗（帳號設定）','电子对抗（账号设定）'],['전자대항','電子対抗','Electronic Warfare','電子對抗','电子对抗'],
['적용','適用','Apply','套用','应用'],['전부 MAX','すべてMAX','All MAX','全部MAX','全部MAX'],['내 계정','自分のアカウント','My account','我的帳號','我的账号'],
['효율','効率','Efficiency','效率','效率'],['알고리즘 효율','アルゴリズム効率','Algorithm efficiency','演算法效率','算法效率'],
['알고리즘 배치 바꾸기 →','アルゴリズム配置を変更 →','Change algorithm layout →','變更演算法配置 →','更改算法配置 →'],
['화면 숫자 = 입력한 현재 상태의 계산값','画面の数値 = 入力した現在状態の計算値','Numbers on screen = calculated from the current state you entered','畫面數值 = 依輸入的目前狀態計算','画面数值 = 按输入的当前状态计算'],
['화면은 현재 상태. 오른쪽에 목표까지의 재화.','画面は現在の状態。右に目標までの素材。','Screen shows the current state. Materials to the target are on the right.','畫面為目前狀態，右側為到目標所需資源。','画面为当前状态，右侧为到目标所需资源。'],
['최대 성능: 5★ · Lv70 · 재능돌파 6 · 스킬 MAX · 서약 · 각인 30 · 전자대항 해당 직군 MAX (알고리즘은 입력값)','最大性能: 5★ · Lv70 · 潜在突破6 · スキルMAX · 誓約 · 刻印30 · 電子対抗 該当クラスMAX（アルゴリズムは入力値）','Max build: 5★ · Lv70 · Potential 6 · Skills MAX · Oath · Arma 30 · Electronic Warfare MAX for the class (algorithms as entered)','最大性能: 5★ · Lv70 · 潛能突破6 · 技能MAX · 誓約 · 刻印30 · 電子對抗 該職業MAX（演算法為輸入值）','最大性能: 5★ · Lv70 · 潜能突破6 · 技能MAX · 誓约 · 刻印30 · 电子对抗 该职业MAX（算法为输入值）'],
// 오른쪽
['종합 능력치','総合ステータス','Total Stats','綜合屬性','综合属性'],['능력치','ステータス','Stat','屬性','属性'],['기본','基本','Base','基礎','基础'],['추가','追加','Bonus','加成','加成'],['최종','最終','Final','最終','最终'],
['능력치 몫','ステータス分','From stats','屬性部分','属性部分'],['스킬 몫','スキル分','From skills','技能部分','技能部分'],['전자대항 기여','電子対抗の寄与','From Electronic Warfare','電子對抗貢獻','电子对抗贡献'],
['모든 육성 MAX','すべて育成MAX','Everything MAX','全部培養MAX','全部培养MAX'],['육성 — 필요 재화','育成 — 必要素材','Growth — materials needed','培養 — 所需資源','培养 — 所需资源'],
['체력','HP','HP','生命','生命'],['공격','攻撃','ATK','攻擊','攻击'],['연산','演算','Hashrate','算力','算力'],['물방','物理防御','Phys.DEF','物防','物防'],['단계','段階','Stage','階段','阶段'],['상한','上限','Cap','上限','上限'],
['친밀도 포인트','親密度ポイント','Intimacy points','親密度點數','亲密度点数'],
// 알고리즘 도감
['알고리즘 장착','アルゴリズム装着','Equip Algorithms','裝配演算法','装配算法'],['세트 도감','セット図鑑','Set Codex','套裝圖鑑','套装图鉴'],['주요 · 부가 수치','メイン · サブ数値','Main · Sub Stats','主要 · 附加數值','主要 · 附加数值'],
['효율 강화 · 재구성 · 분해','効率強化 · 再構成 · 分解','Efficiency · Reroll · Dismantle','效率強化 · 重構 · 分解','效率强化 · 重构 · 分解'],['알고리즘 목록','アルゴリズム一覧','Algorithm List','演算法列表','算法列表'],
['공격성','攻撃性','Offense','攻擊性','攻击性'],['안정성','安定性','Stability','穩定性','稳定性'],['특이성','特異性','Special','特異性','特异性'],
['공','攻','O','攻','攻'],['안','安','S','穩','稳'],['특','特','Sp','特','特'],
['하양','白','White','白','白'],['파랑','青','Blue','藍','蓝'],['보라','紫','Purple','紫','紫'],['주황','橙','Orange','橙','橙'],
['세트','セット','Set','套裝','套装'],['칸','マス','Slots','格','格'],['조각','ピース','Piece','碎片','碎片'],['등급','レア度','Rarity','稀有度','稀有度'],['구역','エリア','Area','區域','区域'],['이름','名前','Name','名稱','名称'],
['2세트','2セット','2-piece','2件套','2件套'],['3세트','3セット','3-piece','3件套','3件套'],
['세트 조각은 2칸 알고리즘. 같은 세트의 다른 조각 번호를 2개 / 3개 끼우면 효과. 2세트 능력치는 작전능력에 들어가고, 3세트 효과는 전투 중 조건부(작전능력 무관)','セットのピースは2マスのアルゴリズム。同じセットの異なる番号を2つ / 3つ装着すると効果。2セットのステータスは作戦能力に含まれ、3セット効果は戦闘中の条件付き（作戦能力に無関係）','Set pieces are 2-slot algorithms. Equip 2 / 3 different piece numbers of the same set for the effect. 2-piece stats count toward Combat Effectiveness; 3-piece effects are conditional in battle (not counted).','套裝碎片為2格演算法。裝配同套裝不同編號2個 / 3個即生效。2件套屬性計入作戰效能，3件套效果為戰鬥中條件觸發（不計入）','套装碎片为2格算法。装配同套装不同编号2个 / 3个即生效。2件套属性计入作战效能，3件套效果为战斗中条件触发（不计入）'],
['단일 — 세트 없음','単体 — セットなし','Single — no set','單件 — 無套裝','单件 — 无套装'],
['1칸 알고리즘 + 세트 없는 2칸 알고리즘. 같은 이름은 등급만 다름. 주요 수치 · 부가 수치만 있음','1マスのアルゴリズム + セットなし2マス。同名はレア度だけ違う。メイン · サブ数値のみ','1-slot algorithms + 2-slot algorithms without a set. Same name differs only in rarity. Main · sub stats only.','1格演算法 + 無套裝2格演算法。同名僅稀有度不同。只有主要 · 附加數值','1格算法 + 无套装2格算法。同名仅稀有度不同。只有主要 · 附加数值'],
['이름에 -1 · -2 · -3 이 붙은 2칸 알고리즘이지만 세트 효과가 없음 (suit 0). 아이템 번호가 비어 있는 세트 23 · 24 · 28 · 29 자리(2443x · 2444x · 2448x · 2449x)라 세트에서 빠진 데이터로 봄. KR · CN 모두 같음 → 계산기에서 고를 수 없음','名前に -1 · -2 · -3 が付く2マスだがセット効果なし（suit 0）。セット23 · 24 · 28 · 29 の空き番号（2443x · 2444x · 2448x · 2449x）で、セットから外れたデータと判断。KR · CN 共通 → 計算機では選べません','2-slot algorithms with -1 · -2 · -3 names but no set effect (suit 0). They sit in empty set slots 23 · 24 · 28 · 29 (2443x · 2444x · 2448x · 2449x), so treated as data left out of sets. Same in KR · CN → not selectable.','名稱帶 -1 · -2 · -3 的2格演算法但無套裝效果（suit 0）。位於空缺的套裝23 · 24 · 28 · 29（2443x · 2444x · 2448x · 2449x），視為未收錄資料。KR · CN 相同 → 計算器中不可選','名称带 -1 · -2 · -3 的2格算法但无套装效果（suit 0）。位于空缺的套装23 · 24 · 28 · 29（2443x · 2444x · 2448x · 2449x），视为未收录数据。KR · CN 相同 → 计算器中不可选'],
['통합 보기','まとめて表示','All','綜合檢視','综合查看'],
['알고리즘마다 1개. 값 × 알고리즘 효율(1.0~2.0). 위 줄 = 고정값, 아래 줄 = % (% 는 주황만)','アルゴリズムごとに1つ。値 × アルゴリズム効率（1.0〜2.0）。上段 = 固定値、下段 = %（%は橙のみ）','One per algorithm. Value × algorithm efficiency (1.0–2.0). Top row = flat, bottom row = % (% only on Orange).','每個演算法1個。數值 × 演算法效率（1.0~2.0）。上列 = 固定值，下列 = %（%僅橙色）','每个算法1个。数值 × 算法效率（1.0~2.0）。上行 = 固定值，下行 = %（%仅橙色）'],
['주요 수치','メイン数値','Main stat','主要數值','主要数值'],['부가 수치','サブ数値','Sub stat','附加數值','附加数值'],
['부가 수치 후보 (구역 공통 / 구역 고유)','サブ数値の候補（全エリア共通 / エリア固有）','Sub stat pool (all areas / area-only)','附加數值候選（區域共通 / 區域獨有）','附加数值候选（区域共通 / 区域独有）'],
['공통 등장 옵션 (부가 수치)','共通オプション（サブ数値）','Common options (sub stats)','共通選項（附加數值）','共通选项（附加数值）'],
['구역별 고유 옵션 (부가 수치)','エリア固有オプション（サブ数値）','Area-only options (sub stats)','區域獨有選項（附加數值）','区域独有选项（附加数值）'],
['도)','も)','too)','也有)','也有)'],
['알고리즘마다 2개(1칸은 1개), 구역 후보 중 무작위. 효율 영향 없음','アルゴリズムごとに2つ（1マスは1つ）、エリア候補からランダム。効率の影響なし','Two per algorithm (one for 1-slot), random from the area pool. Not affected by efficiency.','每個演算法2個（1格為1個），從區域候選隨機。不受效率影響','每个算法2个（1格为1个），从区域候选随机。不受效率影响'],
['효율 강화 (인형별)','効率強化（人形ごと）','Efficiency upgrade (per doll)','效率強化（每個人形）','效率强化（每个人形）'],['계수','係数','Multiplier','係數','系数'],['필요 경험치','必要経験値','EXP needed','所需經驗','所需经验'],['누적','累計','Total','累計','累计'],
['주요 수치에만 곱함 (ath_efficiency)','メイン数値のみに乗算（ath_efficiency）','Multiplies the main stat only (ath_efficiency)','僅乘在主要數值（ath_efficiency）','仅乘在主要数值（ath_efficiency）'],
['부가 수치 재구성 품질 확률','サブ数値 再構成の品質確率','Sub stat reroll grade odds','附加數值重構品質機率','附加数值重构品质概率'],
['ath_reconsitution · lock_num 의미 확인 필요','ath_reconsitution · lock_num の意味は要確認','ath_reconsitution · meaning of lock_num unconfirmed','ath_reconsitution · lock_num 含義待確認','ath_reconsitution · lock_num 含义待确认'],
['분해 보상 (등급 · 칸)','分解報酬（レア度 · マス）','Dismantle rewards (rarity · slots)','分解獎勵（稀有度 · 格）','分解奖励（稀有度 · 格）'],['디그코인','DGC','Diggcoin','底格幣','底格币'],['알고리즘 파편','アルゴリズムの欠片','Algorithm Fragment','演算法碎片','算法碎片'],
['1칸 알고리즘','1マスのアルゴリズム','1-slot algorithms','1格演算法','1格算法'],['2칸 알고리즘 — 단일 (세트 없음)','2マス — 単体（セットなし）','2-slot — single (no set)','2格 — 單件（無套裝）','2格 — 单件（无套装）'],
['2칸 알고리즘 — 2세트','2マス — 2セット','2-slot — 2-piece sets','2格 — 2件套','2格 — 2件套'],['2칸 알고리즘 — 3세트','2マス — 3セット','2-slot — 3-piece sets','2格 — 3件套','2格 — 3件套'],
// 장착 화면
['아이콘을 누르거나 판으로 끌면 들어가요 — 세트 조각 번호(-1 · -2 · -3)는 자동','アイコンを押すか盤面へドラッグで装着 — セットのピース番号（-1 · -2 · -3）は自動','Tap an icon or drag it onto the board — set piece numbers (-1 · -2 · -3) are automatic','點擊圖示或拖到盤面即可裝配 — 套裝碎片編號（-1 · -2 · -3）自動','点击图标或拖到盘面即可装配 — 套装碎片编号（-1 · -2 · -3）自动'],
['배치 복사','配置コピー','Copy layout','複製配置','复制配置'],['이 배치를 다른 직군으로…','この配置を別のクラスへ…','Copy this layout to another class…','把此配置複製到其他職業…','把此配置复制到其他职业…'],
['자리가 없어요 — 2칸은 위아래 빈 칸 두 개가 필요해요','空きがありません — 2マスは上下2つの空きが必要です','No room — a 2-slot needs two empty slots stacked vertically','沒有空位 — 2格需要上下兩個空格','没有空位 — 2格需要上下两个空格'],
['누르거나 판으로 끌어서 넣기','押すか盤面へドラッグで装着','Tap or drag onto the board','點擊或拖到盤面','点击或拖到盘面'],
['1칸','1マス','1-slot','1格','1格'],['2칸','2マス','2-slot','2格','2格'],
['주 옵션','メインオプション','Main option','主要選項','主要选项'],['선택 안 함','選択なし','None','不選擇','不选择'],['주 등급','メインのレア度','Main rarity','主要稀有度','主要稀有度'],
['부 옵션 1','サブオプション1','Sub option 1','附加選項1','附加选项1'],['부 옵션 2 (2칸만)','サブオプション2（2マスのみ）','Sub option 2 (2-slot only)','附加選項2（僅2格）','附加选项2（仅2格）'],['부 등급','サブの品質','Sub grade','附加品質','附加品质'],
['알고리즘 추가 — 선택','アルゴリズム追加 — 選択','Add algorithm — choose','新增演算法 — 選擇','添加算法 — 选择'],['단일 (세트 없음)','単体（セットなし）','Single (no set)','單件（無套裝）','单件（无套装）'],
['공통 옵션 (이 구역 알고리즘 전부에 적용)','共通オプション（このエリアの全アルゴリズムに適用）','Common options (applied to every algorithm in this area)','共通選項（套用至此區域全部演算法）','共通选项（应用到此区域全部算法）'],
['같은 조각 번호는 하나만','同じピース番号は1つだけ','Only one of each piece number','同一碎片編號只能一個','同一碎片编号只能一个'],['⧉ 복사','⧉ コピー','⧉ Copy','⧉ 複製','⧉ 复制'],['빼기','外す','Remove','移除','移除'],
['복사 — 같은 알고리즘 · 옵션을 하나 더','コピー — 同じアルゴリズム · オプションをもう1つ','Copy — add one more with the same algorithm · options','複製 — 再加一個相同演算法 · 選項','复制 — 再加一个相同算法 · 选项'],
['이 알고리즘만 따로','このアルゴリズムだけ個別','This algorithm only','僅此演算法','仅此算法'],['공통 옵션 따르기','共通オプションに戻す','Use common options','套用共通選項','使用共通选项'],['+ 이 알고리즘만 옵션 따로 설정','+ このアルゴリズムだけ個別に設定','+ Set options for this algorithm only','+ 僅此演算法個別設定','+ 仅此算法单独设定'],
['주 옵션 없음','メインなし','No main','無主要','无主要'],['기본 능력 (알고리즘 합계)','基本能力（アルゴリズム合計）','Stats (algorithm total)','基礎能力（演算法合計）','基础能力（算法合计）'],['배치한 알고리즘 없음','配置したアルゴリズムなし','No algorithms placed','未配置演算法','未配置算法'],['알고리즘 세트','アルゴリズムセット','Algorithm sets','演算法套裝','算法套装'],
['지금 성급 · 재능돌파에서는 잠긴 칸 (계산 제외)','現在の星級 · 潜在突破ではロック中のマス（計算対象外）','Locked at the current stars · potential (not counted)','目前星級 · 潛能突破下為鎖定格（不計算）','当前星级 · 潜能突破下为锁定格（不计算）'],
// 추천 빌드
['인형 검색 (이름 · 영문 · 애칭)','人形検索（名前 · 英語名 · 愛称）','Search doll (name · English · nickname)','搜尋人形（名稱 · 英文 · 暱稱）','搜索人形（名称 · 英文 · 昵称）'],
['추천 능력치','おすすめステータス','Recommended stats','推薦屬性','推荐属性'],['공식 추천 빌드','公式おすすめビルド','Official recommended build','官方推薦配置','官方推荐配置'],['공식 추천 데이터 없음','公式おすすめデータなし','No official recommendation data','無官方推薦資料','无官方推荐数据'],
['작전능력 최고치 세팅 (AI 계산)','作戦能力 最大値セッティング（AI計算）','Max Combat Effectiveness setup (AI-calculated)','作戰效能最高值配置（AI計算）','作战效能最高值配置（AI计算）'],
['Claude(AI)가 게임 안 작전능력 계산식대로 숫자가 가장 높아지는 주 옵션 · 부 옵션 · 세트를 찾은 결과. 작전능력 숫자 기준이라 실전 성능(딜 · 생존)과는 다를 수 있음 — 3세트 효과는 작전능력에 안 들어가서 빠짐','Claude（AI）がゲーム内の作戦能力の計算式どおりに、数値が最も高くなるメイン · サブ · セットを探した結果。作戦能力の数値基準なので実戦性能（火力 · 生存）とは異なる場合あり — 3セット効果は作戦能力に含まれないため除外','Found by Claude (AI) using the in-game Combat Effectiveness formula: the main · sub options and sets that give the highest number. It targets the CE number, so it can differ from real performance (damage · survival). 3-piece effects are not in CE and are left out.','由 Claude（AI）依遊戲內作戰效能公式，找出數值最高的主要 · 附加選項與套裝。以作戰效能數值為準，可能與實戰表現（輸出 · 生存）不同 — 3件套效果不計入作戰效能故不考慮','由 Claude（AI）按游戏内作战效能公式，找出数值最高的主要 · 附加选项与套装。以作战效能数值为准，可能与实战表现（输出 · 生存）不同 — 3件套效果不计入作战效能故不考虑'],
['게임 안 추천(인형 정보 › 알고리즘 추천): 구역별 세트 우선순위대로 칸을 채우고, 옵션은 추천 능력치 중에서 작전능력이 높은 쪽','ゲーム内のおすすめ（人形情報 › アルゴリズムおすすめ）: エリアごとのセット優先順でマスを埋め、オプションはおすすめステータスの中で作戦能力が高い方','In-game recommendation (Doll info › Recommended algorithms): slots filled by each area\'s set priority; options picked from the recommended stats by highest CE','遊戲內推薦（人形資訊 › 演算法推薦）：依各區域套裝優先順序填格，選項從推薦屬性中挑作戰效能較高者','游戏内推荐（人形信息 › 算法推荐）：按各区域套装优先顺序填格，选项从推荐属性中挑作战效能较高者'],
// 일러스트 · 커스텀
['이 인형은 공식 일러스트가 없어요','この人形には公式イラストがありません','This doll has no official art','此人形沒有官方立繪','此人形没有官方立绘'],['가로','横','X','水平','水平'],['세로','縦','Y','垂直','垂直'],['크기 %','サイズ %','Size %','大小 %','大小 %'],
['이 스킨 기본값으로','このスキンを初期値に','Reset this outfit','此時裝恢復預設','此时装恢复默认'],['지우기','消去','Clear','清除','清除'],['그대로','そのまま','Keep','不變','不变'],
['그림이 커서 브라우저에 저장 못 함 — 새로고침하면 다시 넣어야 해요','画像が大きくブラウザに保存できません — 再読み込み後は入れ直してください','Image too large to store in the browser — add it again after reloading','圖片太大無法存入瀏覽器 — 重新整理後需再放入','图片太大无法存入浏览器 — 刷新后需重新放入'],
['커스텀 — OC 세팅','カスタム — OC設定','Custom — OC setup','自訂 — OC設定','自定义 — OC设定'],
['비워 둔 칸은 지금 고른 인형 값 그대로. 작전능력 · 능력치 계산은 고른 인형 기준','空欄は選択中の人形の値のまま。作戦能力 · ステータス計算は選択中の人形基準','Empty fields keep the selected doll\'s values. CE and stats are calculated from the selected doll.','空白欄沿用目前人形的值。作戰效能 · 屬性以所選人形計算','空白栏沿用当前人形的值。作战效能 · 属性以所选人形计算'],
['인형 이름','人形の名前','Doll name','人形名稱','人形名称'],['영문','英語名','English','英文','英文'],['직군','クラス','Class','職業','职业'],['태그','タグ','Tag','標籤','标签'],['예: 공격','例: アタック','e.g. Attack','例：攻擊','例：攻击'],['태그 2','タグ2','Tag 2','標籤2','标签2'],
['계산값','計算値','Calculated','計算值','计算值'],['회사 로고','企業ロゴ','Company logo','企業標誌','企业标志'],['성장 등급','成長ランク','Growth grades','成長等級','成长等级'],['커미션','コミッション','Commission','委託','委托'],['커미션주','依頼主','Commissioner','委託者','委托者'],
['그림 작가 · 의뢰주 (스킬 칸 아래 「© 이름」)','絵師 · 依頼主（スキル欄の下に「© 名前」）','Artist · commissioner (shown as "© name" under the skills)','繪師 · 委託者（技能欄下方「© 名稱」）','画师 · 委托者（技能栏下方「© 名称」）'],
['그림','画像','Image','圖片','图片'],['화면에서 끌어서 옮기기 · 휠로 크기','画面でドラッグして移動 · ホイールでサイズ','Drag on screen to move · wheel to resize','在畫面拖曳移動 · 滾輪調整大小','在画面拖动移动 · 滚轮调整大小'],['스킬 이름','スキル名','Skill name','技能名稱','技能名称'],
['빨강','赤','Red','紅','红'],['초록','緑','Green','綠','绿'],['회색','灰','Gray','灰','灰'],
['이 화면 PNG 저장','この画面をPNG保存','Save this screen as PNG','此畫面存成PNG','此画面保存为PNG'],['커스텀 전부 초기화','カスタムをすべてリセット','Reset all custom','重設全部自訂','重置全部自定义'],
['저장 실패 — 공식 그림 서버가 막아서예요. 커스텀으로 일러스트 · 스킬 그림을 직접 넣으면 저장돼요','保存失敗 — 公式画像サーバーがブロックしています。カスタムでイラスト · スキル画像を入れると保存できます','Save failed — the official image server blocks it. Add your own art · skill images in Custom to save.','儲存失敗 — 官方圖片伺服器阻擋。用自訂放入立繪 · 技能圖即可儲存','保存失败 — 官方图片服务器拦截。用自定义放入立绘 · 技能图即可保存'],
// 이미지로 저장
['육성 단계','育成段階','Growth state','培養階段','培养阶段'],
// 빌드 코드
['만드는 중…','作成中…','Generating…','產生中…','生成中…'],['빌드 코드 또는 링크를 붙여 넣기','ビルドコードまたはリンクを貼り付け','Paste a build code or link','貼上配置代碼或連結','粘贴配置代码或链接'],
['복사 실패 — 직접 복사해 주세요','コピー失敗 — 手動でコピーしてください','Copy failed — please copy it manually','複製失敗 — 請手動複製','复制失败 — 请手动复制'],['코드를 복사했어요','コードをコピーしました','Code copied','已複製代碼','已复制代码'],['코드 복사','コードをコピー','Copy code','複製代碼','复制代码'],
['링크 복사','リンクをコピー','Copy link','複製連結','复制链接'],['링크를 복사했어요 — 열면 이 빌드로 시작','リンクをコピーしました — 開くとこのビルドで開始','Link copied — opens with this build','已複製連結 — 開啟即套用此配置','已复制链接 — 打开即应用此配置'],
['불러오기','読み込み','Load','載入','载入'],['닫기','閉じる','Close','關閉','关闭'],
['이 코드의 인형 · 육성 상태 · 직군 알고리즘 배치로 바꿀까요?','このコードの人形 · 育成状態 · クラスのアルゴリズム配置に変更しますか？','Switch to this code\'s doll · growth state · class algorithm layout?','要換成此代碼的人形 · 培養狀態 · 職業演算法配置嗎？','要换成此代码的人形 · 培养状态 · 职业算法配置吗？'],
['빌드 코드가 아니에요','ビルドコードではありません','Not a build code','不是配置代碼','不是配置代码'],['지원하지 않는 빌드 코드 버전','未対応のビルドコードのバージョン','Unsupported build code version','不支援的配置代碼版本','不支持的配置代码版本'],
['넣을 자리가 없어요 (같은 조각 번호 · 칸 수 확인)','空きがありません（同じピース番号 · マス数を確認）','No room (check piece numbers · slots)','沒有空位（確認碎片編號 · 格數）','没有空位（确认碎片编号 · 格数）'],
];

/* ---------- 숫자 · 이름이 섞인 글 ($1 $2 = 괄호 속 값, 한국어면 다시 번역) ---------- */
const P=[
[/^(\d)세트 (.*)$/,'$1セット $2','$1-piece $2','$1件套 $2','$1件套 $2'],
[/^현재 조건\(성급 ([\d.]+)★ · 재능돌파 (\d)\) 최대:$/,'現在の条件（星級 $1★ · 潜在突破 $2）の最大:','Max under current conditions ($1★ · Potential $2):','目前條件（星級 $1★ · 潛能突破 $2）最大：','当前条件（星级 $1★ · 潜能突破 $2）最大：'],
[/^\(\+([\d,]+)\) — 레벨 (\d+) · 스킬 · 친밀도 15\+ · 각인 30$/,'(+$1) — レベル$2 · スキル · 親密度15+ · 刻印30','(+$1) — Level $2 · skills · Intimacy 15+ · Arma 30','(+$1) — 等級$2 · 技能 · 親密度15+ · 刻印30','(+$1) — 等级$2 · 技能 · 亲密度15+ · 刻印30'],
[/^현재 상태 대비$/,'現在の状態との差','vs current state','與目前狀態相比','与当前状态相比'],
[/^\(현재 ([\d,]+)\)$/,'（現在 $1）','(current $1)','（目前 $1）','（当前 $1）'],
[/^작전능력 ([\d,]+) →$/,'作戦能力 $1 →','CE $1 →','作戰效能 $1 →','作战效能 $1 →'],
[/^서약의 증표 (\d+)개 = 석영 ([\d,]+) → 유료 석영만 ₩([\d,]+)$/,'誓約の証 $1個 = 石英 $2 → 有償石英のみ ₩$3','Oath Token ×$1 = Quartz $2 → paid Quartz only ₩$3','誓約之證 $1個 = 石英 $2 → 僅付費石英 ₩$3','誓约之证 $1个 = 石英 $2 → 仅付费石英 ₩$3'],
[/^레벨별 상세 \((\d+) → (\d+)\)$/,'レベル別詳細（$1 → $2）','Per-level detail ($1 → $2)','各等級明細（$1 → $2）','各等级明细（$1 → $2）'],
[/^재능돌파 단계표 \(Lv(\d+) · ([\d.]+)★ 기준\)$/,'潜在突破 段階表（Lv$1 · $2★基準）','Potential stage table (Lv$1 · $2★)','潛能突破階段表（Lv$1 · $2★）','潜能突破阶段表（Lv$1 · $2★）'],
[/^최대 (\d+) · 작전능력 반영$/,'最大 $1 · 作戦能力に反映','max $1 · counts toward CE','最大 $1 · 計入作戰效能','最大 $1 · 计入作战效能'],
[/^최대 (\d+) · 작전능력 무관$/,'最大 $1 · 作戦能力に無関係','max $1 · not in CE','最大 $1 · 不計入作戰效能','最大 $1 · 不计入作战效能'],
[/^(.*) · 단계 (\d)$/,'$1 · 段階 $2','$1 · stage $2','$1 · 階段 $2','$1 · 阶段 $2'],
[/^(.+) 트리 — 계정 공통이라 직군별로 한 번만 입력$/,'$1 ツリー — アカウント共通なのでクラスごとに1回だけ入力','$1 tree — account-wide, enter once per class','$1 樹 — 帳號共用，每個職業輸入一次','$1 树 — 账号共用，每个职业输入一次'],
[/^(.+) 배치 사용 · 지금 성급 · 재능돌파에서 열린 칸만 계산$/,'$1 の配置を使用 · 現在の星級 · 潜在突破で開いたマスのみ計算','Uses the $1 layout · only slots open at the current stars · potential count','使用 $1 配置 · 僅計算目前星級 · 潛能突破已開放的格','使用 $1 配置 · 仅计算当前星级 · 潜能突破已开放的格'],
[/^조각 (.+) ·$/,'ピース $1 ·','Pieces $1 ·','碎片 $1 ·','碎片 $1 ·'],
[/^([23])세트 \((\d+)\)$/,'$1セット（$2）','$1-piece sets ($2)','$1件套（$2）','$1件套（$2）'],
[/^미출시 \(클라이언트에만 있는 데이터\) — (\d+)종$/,'未実装（クライアントのみのデータ）— $1種','Unreleased (client-only data) — $1','未實裝（僅客戶端資料）— $1種','未实装（仅客户端数据）— $1种'],
[/^\((\d)칸\)$/,'（$1マス）','($1-slot)','（$1格）','（$1格）'],
[/^미출시 (\d+)개\(세트 23 · 24 · 28 · 29 자리\)는 제외 — 세트 도감 맨 아래 참고$/,'未実装 $1個（セット23 · 24 · 28 · 29）は除外 — セット図鑑の一番下を参照','$1 unreleased (set slots 23 · 24 · 28 · 29) excluded — see the bottom of the Set Codex','排除未實裝 $1個（套裝23 · 24 · 28 · 29）— 見套裝圖鑑最下方','排除未实装 $1个（套装23 · 24 · 28 · 29）— 见套装图鉴最下方'],
[/^칸 수 (.+) \(5★ · 재능돌파 6 기준\) · 이 직군 인형 (\d+)명이 같은 배치를 씀 · 인형마다 성급 · 재능돌파로 열린 칸만 계산$/,'マス数 $1（5★ · 潜在突破6基準）· このクラスの人形 $2体が同じ配置を使用 · 人形ごとに星級 · 潜在突破で開いたマスのみ計算','Slots $1 (5★ · Potential 6) · $2 dolls of this class share this layout · each doll counts only slots open at its stars · potential','格數 $1（5★ · 潛能突破6）· 此職業 $2 個人形共用此配置 · 各人形僅計算依星級 · 潛能突破開放的格','格数 $1（5★ · 潜能突破6）· 此职业 $2 个人形共用此配置 · 各人形仅计算按星级 · 潜能突破开放的格'],
[/^(.+)에 복사했어요 \(칸이 모자라 (\d+)개 빠짐\)$/,'$1 にコピーしました（マス不足で $2個除外）','Copied to $1 ($2 left out — not enough slots)','已複製到 $1（格數不足，少了 $2 個）','已复制到 $1（格数不足，少了 $2 个）'],
[/^(.+)에 복사했어요$/,'$1 にコピーしました','Copied to $1','已複製到 $1','已复制到 $1'],
[/^(.+) 알고리즘은 (.+) 구역에만 넣을 수 있어요$/,'$1 のアルゴリズムは $2 エリアにのみ装着できます','$1 algorithms go only in the $2 area','$1 演算法只能放在 $2 區域','$1 算法只能放在 $2 区域'],
[/^(.+): 조각 -1 ~ -(\d) 을 전부 넣었어요$/,'$1: ピース -1 〜 -$2 はすべて装着済み','$1: pieces -1 to -$2 are all placed','$1：碎片 -1 ~ -$2 已全部放入','$1：碎片 -1 ~ -$2 已全部放入'],
[/^단일 (\d)칸$/,'単体 $1マス','Single $1-slot','單件 $1格','单件 $1格'],
[/^(\d+)\/(\d+)칸$/,'$1/$2マス','$1/$2 slots','$1/$2格','$1/$2格'],
[/^(\d+)명$/,'$1体','$1 dolls','$1個','$1个'],
[/^기준: 최대 성능 탭과 같은 상태\(5★ · Lv70 · 재능돌파 6 · 스킬 MAX · 서약 · 각인 30 · 전자대항 (.+)\) · 주 옵션 · 부 옵션 모두 주황 · (.+) 칸 (.+)$/,'基準: 最大性能タブと同じ状態（5★ · Lv70 · 潜在突破6 · スキルMAX · 誓約 · 刻印30 · 電子対抗 $1）· メイン · サブすべて橙 · $2 マス $3','Basis: same as the Max Build tab (5★ · Lv70 · Potential 6 · Skills MAX · Oath · Arma 30 · Electronic Warfare $1) · all main · sub options Orange · $2 slots $3','基準：與最大性能分頁相同（5★ · Lv70 · 潛能突破6 · 技能MAX · 誓約 · 刻印30 · 電子對抗 $1）· 主要 · 附加皆為橙 · $2 格 $3','基准：与最大性能分页相同（5★ · Lv70 · 潜能突破6 · 技能MAX · 誓约 · 刻印30 · 电子对抗 $1）· 主要 · 附加皆为橙 · $2 格 $3'],
[/^(.+) 배치를 이 빌드로 바꿀까요\? \(같은 직군 인형 (\d+)명이 같은 배치를 씀\)$/,'$1 の配置をこのビルドに変更しますか？（同じクラスの人形 $2体が同じ配置を使用）','Replace the $1 layout with this build? ($2 dolls of this class share it)','要把 $1 配置換成此配置嗎？（同職業 $2 個人形共用）','要把 $1 配置换成此配置吗？（同职业 $2 个人形共用）'],
[/^(.+) 배치에 적용했어요$/,'$1 の配置に適用しました','Applied to the $1 layout','已套用到 $1 配置','已应用到 $1 配置'],
[/^(.+) 배치에 적용$/,'$1 の配置に適用','Apply to $1 layout','套用到 $1 配置','应用到 $1 配置'],
[/^지금 배치 ([\d,]+) 대비 ([+-]?[\d,]+)$/,'現在の配置 $1 比 $2','$2 vs current layout ($1)','相較目前配置 $1：$2','相较当前配置 $1：$2'],
[/^일러스트 위치 — (.+)$/,'イラスト位置 — $1','Art position — $1','立繪位置 — $1','立绘位置 — $1'],
[/^그림 (\S+) · 화면에서 끌어서 옮기기 · 휠로 크기\. 게임 캡처와 겹쳐 보며 맞추면 이 스킨만 저장돼요$/,'画像 $1 · 画面でドラッグして移動 · ホイールでサイズ。ゲームのスクショと重ねて合わせると、このスキンだけ保存されます','Image $1 · drag to move · wheel to resize. Line it up with a game screenshot; saved for this outfit only.','圖片 $1 · 拖曳移動 · 滾輪調整大小。對照遊戲截圖調整，只儲存此時裝','图片 $1 · 拖动移动 · 滚轮调整大小。对照游戏截图调整，只保存此时装'],
[/^맞춘 위치 (\d+)개 복사함 — 보내 주면 기본값으로 넣을게요$/,'調整した位置 $1件をコピー — 送ってくれれば初期値にします','Copied $1 positions — send them and they become defaults','已複製 $1 個位置 — 傳來即設為預設','已复制 $1 个位置 — 发来即设为默认'],
[/^맞춘 값 전부 복사 \((\d+)\)$/,'調整値をすべてコピー（$1）','Copy all adjusted values ($1)','複製全部調整值（$1）','复制全部调整值（$1）'],
[/^이 데이터\((\w+)\)에 없는 인형 (\d+)$/,'このデータ（$1）にない人形 $2','Doll $2 is not in this data ($1)','此資料（$1）沒有人形 $2','此数据（$1）没有人形 $2'],
[/^(.+) 빌드를 불러왔어요 — (.+) 배치를 바꿨어요$/,'$1 のビルドを読み込みました — $2 の配置を変更しました','Loaded the $1 build — $2 layout updated','已載入 $1 配置 — 已變更 $2 配置','已载入 $1 配置 — 已更改 $2 配置'],
[/^(.*) · 현재 육성 상태 · (.+) 알고리즘 배치 · 효율 · 전자대항 설정$/,'$1 · 現在の育成状態 · $2 のアルゴリズム配置 · 効率 · 電子対抗設定','$1 · current growth state · $2 algorithm layout · efficiency · Electronic Warfare','$1 · 目前培養狀態 · $2 演算法配置 · 效率 · 電子對抗設定','$1 · 当前培养状态 · $2 算法配置 · 效率 · 电子对抗设定'],
[/^못 읽었어요: (.+)$/,'読み込めません: $1','Could not read: $1','無法讀取：$1','无法读取：$1'],
[/^주소의 빌드 코드를 못 읽었어요: (.+)$/,'URLのビルドコードを読み込めません: $1','Could not read the build code in the URL: $1','無法讀取網址中的配置代碼：$1','无法读取网址中的配置代码：$1'],
[/^이미지 저장 실패: (.+)$/,'画像の保存に失敗: $1','Image save failed: $1','圖片儲存失敗：$1','图片保存失败：$1'],
[/^(\d+) \(서약\)$/,'$1（誓約）','$1 (Oath)','$1（誓約）','$1（誓约）'],
[/^그림 © (.+)$/,'イラスト © $1','Art © $1','繪 © $1','绘 © $1'],
[/^(.+) · 그림 © (.+)$/s,'$1 · イラスト © $2','$1 · Art © $2','$1 · 繪 © $2','$1 · 绘 © $2'],
[/^\((.+)도\)$/,'（$1 も）','(also $1)','（$1 也有）','（$1 也有）'],
[/^(.+) — 누르거나 판으로 끌어서 넣기$/,'$1 — 押すか盤面へドラッグで装着','$1 — tap or drag onto the board','$1 — 點擊或拖到盤面','$1 — 点击或拖到盘面'],
[/^(.+) \((.+)도\)$/,'$1（$2 も）','$1 (also $2)','$1（$2 也有）','$1（$2 也有）'],
[/^(.+) \((\d+)\)$/,'$1（$2）','$1 ($2)','$1（$2）','$1（$2）'],
];

const EX=new Map();for(const r of D)if(r[I])EX.set(r[0],r[I]);
const HANGUL=/[가-힣]/;
function core(s){
  let r=EX.get(s);if(r!=null)return r;
  for(const p of P){const m=s.match(p[0]);if(!m)continue;const t=p[I];if(!t)return null;
    return t.replace(/\$(\d)/g,(_,i)=>{const g=m[+i]||'';return HANGUL.test(g)?(core(g.trim())??g):g})}
  return null;
}
function tr(s){
  if(!s||!HANGUL.test(s))return null;
  if(s.includes('\n'))return s.split('\n').map(x=>tr(x)??x).join('\n');
  const lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0],c=s.trim();
  const r=core(c);return r==null?null:lead+r+trail;
}
window.L=s=>tr(s)??s;
// 데이터에서 온 한국어 이름 → 그 언어 이름 (직군 · 구역 · 능력치 등, 계산기가 불러온 뒤 넣음)
window.I18N_ADD=map=>{for(const [k,v] of Object.entries(map||{}))if(k&&v&&!EX.has(k))EX.set(k,v)};
const SKIP='textarea,code,pre,script,style';
const ATTRS=['title','aria-label','placeholder','alt'];
function skip(n){const e=n.nodeType===1?n:n.parentElement;return !e||!!e.closest(SKIP)}
function doText(t){if(skip(t))return;const r=tr(t.nodeValue);if(r!=null&&r!==t.nodeValue)t.nodeValue=r}
function doEl(e){for(const a of ATTRS){const v=e.getAttribute&&e.getAttribute(a);if(v&&HANGUL.test(v)){const r=tr(v);if(r!=null)e.setAttribute(a,r)}}}
function walk(root){
  if(root.nodeType===3){doText(root);return}
  if(root.nodeType!==1&&root.nodeType!==9)return;
  if(root.nodeType===1)doEl(root);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  let n;while((n=w.nextNode())){if(n.nodeType===3){if(HANGUL.test(n.nodeValue))doText(n)}else doEl(n)}
}
window.applyI18n=walk;
const mo=new MutationObserver(list=>{for(const m of list){
  if(m.type==='childList')m.addedNodes.forEach(walk);
  else if(m.type==='characterData')doText(m.target);
  else if(m.type==='attributes'&&HANGUL.test(m.target.getAttribute(m.attributeName)||''))doEl(m.target);
}});
function start(){document.documentElement.lang={ja:'ja',en:'en',tw:'zh-Hant',zh:'zh-Hans'}[lang];document.title=window.L(document.title);walk(document.documentElement);mo.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
