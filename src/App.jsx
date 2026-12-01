import { useState, useEffect, useRef, useLayoutEffect } from "react";

const COVERAGE_STORAGE_KEY = "insuranceCoverageValues";
const CHART_SETTINGS_STORAGE_KEY = "insuranceChartSettings";
const COMPANY_STORAGE_KEY = "insuranceCompanyValues";
const CUSTOM_TYPES_STORAGE_KEY = "insuranceCustomTypes";
const COVERAGE_DRAFT_STORAGE_KEY = "insuranceCoverageDraft"; // 保障數值輸入到一半的暫存

const CENTER_MAX_LINES = 3; // 豁免保單顯示在圓餅圖中央，空間只放得下三行

const centerItem = {
  id: "center",
  name: "豁免保單",
  color: "#B0C4A8",
  hoverColor: "#9EB498",
  icon: "🛡️",
  subtitle: "附加條款・保費豁免",
  description: "假如發生條件（如重大傷病、全殘失能等），其他保費可以豁免，不需再繳交保費，保單繼續有效。",
};

const insuranceData = [
  { id: 1, name: "壽險",         color: "#C9A9A4", icon: "🏠", subtitle: "一般身故・家庭責任",             description: "啟動條件：壽命已盡，包含意外以及疾病風險。\n補強的風險：房貸、信貸、扶養費等風險。\n建議保障：年薪 × 10 年，可視需要調整。" },
  { id: 2, name: "意外失能",     color: "#A4B5C9", icon: "⚡", subtitle: "一次性給付・11歲至80歲",          description: "好不了又死不了。\n重要性：失去工作、中斷收入（殘廢生活扶助金）、生活重新適應、單身找對象不容易。" },
  { id: 3, name: "意外日額",     color: "#C9B9A4", icon: "🏥", subtitle: "少額・保額×住院日數",             description: "外力突發／非疾病。\n重要性：請假扣薪、醫藥費損失、驚魂未定。" },
  { id: 11, name: "意外骨折",   label: "骨折",     color: "#D4A4A4", icon: "🦴", subtitle: "依骨折表・部位倍數給付",          description: "依骨折部位與嚴重程度，依骨折表倍數給付。\n重要性：骨科手術耗材自費、復健療程、行動不便造成的照護與收入損失。" },
  { id: 9, name: "意外實支",     color: "#D4B89A", icon: "🧾", subtitle: "意外花費實報實銷・限額內給付",    description: "花多少賠多少（限額內給付收據）。\n重要性：請假扣薪、醫藥費損失、驚魂未定。" },
  { id: 4, name: "住院實支實付", color: "#A4C9B9", icon: "💊", subtitle: "多花多賠・限額內實報實銷",        description: "花多少賠多少（限額內給付收據）。\n重要性：二代健保自費項目增加、民眾荷包失血、只要額度夠醫生放心治療。" },
  { id: 5, name: "住院日額",     color: "#C4C0A0", icon: "📋", subtitle: "多花多賠・病房手術療養",          description: "定額給付住院天數（診斷證明書）。\n重要性：病房費、薪資損失、看護費、交通費營養品、減少家人負擔。" },
  { id: 10, name: "手術險",     label: "手術",     color: "#A8B4D4", icon: "🔪", subtitle: "依手術項目表・倍數給付",          description: "依「手術項目及費用表」按手術等級倍數給付。\n重要性：達文西機械手臂等自費手術差額、手術房材料費、恢復期照護與收入中斷。" },
  { id: 6, name: "癌症",         color: "#B4A4C9", icon: "🎗", subtitle: "可選日額型・彈性給付",            description: "惡性腫瘤。\n重要性：昂貴標靶藥物費、治療過程長、影響工作收入、家人心情與經濟壓力大。",            pdfFile: "/癌症統計表.pdf" },
  { id: 7, name: "重大傷病",     color: "#A4C4A8", icon: "❤️", subtitle: "經確診後一筆給付",               description: "七項重大疾病（病很重、花很多、拖很久、死不了）。\n重要性：復健安養治療時間長、收入中斷、生活費看護費龐大。", pdfFile: "/重大傷病統計表.pdf" },
  { id: 8, name: "長照",         color: "#C4A8B4", icon: "🌿", subtitle: "持續給付・長期條件每年／每月",    description: "長期失能無法自理（吃飯、如廁、移位等六項失能）。\n重要性：長期看護費昂貴、家人照護壓力龐大、生活品質嚴重受影響。" },
];

// 權威說明：來自金管會、各大保險公司及專業保險資訊平台整理
const authorityDescriptions = {
  9: "因意外傷害產生的醫療費用，在保單限額內「花多少、賠多少」，涵蓋急診費、手術費、住院費及門診雜費等，正本單據方可申請。與意外日額險互補：日額險給固定現金，實支險補足實際支出。適合高自費風險族群，尤其有自費藥材或特殊手術需求者，建議優先配置於意外醫療保障中。",
  1: "被保險人身故或完全失能時，給付一筆保險金，讓遺屬有資金維持生活、償還債務或撫養子女。分為定期壽險（特定期間保障，適合家庭主要經濟支柱在子女成長期使用）與終身壽險（終生保障，採平準保費制，年齡增長保費不上漲）。壽險保額建議以「家庭年支出×10年」為基準。",
  2: "因意外事故導致身體機能永久受損，依失能等級1–11級給付保險金（1級最重，理賠100%；11級最輕，理賠5%）。屬於一次性給付，用於支付失能當下的高昂醫療費用及後續生活需求，無等待期。與失能扶助險不同，失能扶助險為持續型月給付，二者功能互補。",
  3: "因意外傷害住院時，按「日額×住院天數」給付，與實際花費無關。骨折即使未住院也可按嚴重程度申請給付。同一次住院最高給付365天，保費便宜且無等待期。適合高風險工作族群及希望住院期間有穩定現金流的人，可用來補貼薪資損失或住院期間額外支出。",
  11: "依保單所附「骨折別給付表」，依骨折部位（四肢、脊椎、顱骨等）與嚴重程度（完全骨折、不完全骨折、龜裂骨折）給付對應倍數的保險金，不需住院也能申請，理賠速度快。骨折復原期常需石膏固定、復健治療，且較長時間無法正常工作，建議搭配意外醫療實支實付，同時涵蓋醫療自費與骨折當下的現金需求。",
  4: "以「實際醫療費用」為理賠基準，在保障範圍及限額內「花多少、賠多少」。理賠項目涵蓋病房費、手術費及醫療雜費，特別適用於自費醫材、靶向藥物等健保不給付項目。新制採正本理賠，額度需足夠。建議優先投保，是目前最能彌補健保缺口的核心醫療險種。",
  5: "定額住院給付，不論實際花費多少，住院即按「日額×天數」給付。例如日額2,000元，即使花費不足仍全額賠付，可用於補貼薪資損失、看護費用或家屬往返交通費。同一次住院最高給付365天，條件簡單、保費低，適合作為實支實付的補充搭配。",
  10: "依保單所附「手術項目及費用表」，依手術等級（如1—10級）乘以基本保額倍數給付，部分保單另有實支實付型設計，可額外給付手術房、麻醉及特殊材料等自費差額。常見自費手術如達文西機械手臂、微創關節置換動輒十萬元以上，建議優先搭配實支實付型醫療險，確保高倍數手術也有對應保障。",
  6: "專門保障確診癌症後的醫療費用，分為初次罹癌一次給付型（確診即賠一筆，使用彈性最高）及療程給付型（按化療、放療、手術等分次理賠）。隨精準醫療普及，自費項目超過七成，標靶與免疫治療動輒50萬元以上，建議保額至少25萬元起，並優先選擇一次給付型保單。",
  7: "以健保重大傷病證明作為理賠依據，涵蓋22大類、逾300種疾病（含癌症、洗腎、器官移植等）。取得健保重大傷病卡後直接申請，無須提供醫療費用收據，一次給付、理賠簡便。理賠金可自由運用於醫療、康復或日常生活支出，是保障範圍最廣的重症保險之一。",
  8: "符合「長期照顧狀態」（六項日常生活自理能力中持續三項以上障礙，或認知功能障礙）時，給付一次金或每月扶助金。台灣65%失能者仰賴家人照顧，平均照護期8–10年，每月花費從2萬起、重度失能可達7萬以上。長照險保護家庭財務，避免照護費用拖垮整體收支。",
  center: "被稱為「保險的保險」：當被保險人發生身故、特定失能等級、重大疾病等豁免條件時，保險公司免除後續各期保費，原保障仍繼續有效。豁免範圍因商品而異，有些僅涵蓋主約、有些含主附約全部，購買前需確認涵蓋範圍。對於無法繼續工作的人，豁免設計可確保在最困難時保障不中斷。",
};

// 子分類定義（id 7=重大傷病, id 4=住院實支實付）
const subTypeData = {
  7: [
    { id: "重大疾病", name: "重大疾病" },
    { id: "特定傷病", name: "特定傷病" },
    { id: "重大傷病_sub", name: "重大傷病" },
  ],
  4: [
    { id: "一般實支", name: "一般醫療住院實支實付" },
    { id: "自負額實支", name: "自負額醫療住院實支實付" },
    { id: "終身實支", name: "終身醫療住院實支實付" },
  ],
};

// 子分類權威說明
const authoritySubDescriptions = {
  "重大疾病": "依金管會標準定義保障7大重大疾病：急性心肌梗塞、冠狀動脈繞道手術、末期腎病變、腦中風後障礙、癌症、癱瘓、重大器官移植。確診並符合定義，即一次給付全額保險金，無需提供費用收據。分甲型（需達重度症狀）與乙型（輕度症狀即可）；保費相對低廉，是重症保障最基礎的底層配置。",
  "特定傷病": "保障範圍比重大疾病更廣，涵蓋至少22種嚴重特定傷病（2019年起更名「嚴重特定傷病險」），含心臟瓣膜手術、嚴重燒燙傷、主動脈手術等重大疾病未涵蓋的項目。各家公司可自行增加保障種類，部分項目支援多次給付。保費介於重大疾病與重大傷病之間，適合追求更全面重症保障者。",
  "重大傷病_sub": "以全民健保重大傷病卡為認定依據，涵蓋22大類逾300種疾病（含癌症、洗腎、器官移植、罕見疾病等）。憑健保重大傷病證明即可申請，無須醫療收據，整筆給付自由運用，保障範圍最廣、認定最客觀。健保重大傷病項目政策只增不減，是三種重症險中涵蓋病種最多的選擇。",
  "一般實支": "標準型實支實付，在保單約定額度內，以實際發生的住院費用「花多少賠多少」。分病房費、手術費、雜費三大項目各有獨立限額，涵蓋自費醫材與健保不給付藥材。2024年新制改為正本理賠，額度需足以涵蓋常見手術自費金額，建議作為醫療險核心配置優先投保。",
  "自負額實支": "每次理賠先由被保險人自行承擔設定的自負額（如5,000至20,000元），超出部分才由保險公司賠付至保額上限。相同保額下保費顯著低於一般型，適合已有其他醫療保障、只需補強大額自費風險的人。可與一般型實支實付搭配，以低保費擴大總保額，提升保障效益。",
  "終身實支": "限期繳費（如20年）、終身保障，繳費期滿後保障不中斷，免除高齡難以續保或保費大幅上漲的風險。適合希望「一次規劃、終身無憂」的族群，特別是提早規劃的年輕族群。需注意部分商品保額固定，須考量長期通貨膨脹對實際醫療費用的影響；新型商品已延伸保障至100歲。",
};

// 子分類一般說明（留白，供用戶自行編輯）
const defaultSubDescriptions = Object.fromEntries(
  Object.values(subTypeData).flat().map((s) => [s.id, ""])
);

// 重大傷病各疾病別有效領證統計表（113年11月）— 資料來源：健保署
const majorIllnessStats = [
  { no:"01", name:"需積極或長期治療之癌症",                                         count:"488,032", people:"466,576" },
  { no:"02", name:"先天性凝血因子異常（血友病）",                                   count:"1,874",   people:"1,867"   },
  { no:"03", name:"嚴重溶血性及再生不良性貧血",                                     count:"1,498",   people:"1,489"   },
  { no:"04", name:"慢性腎衰竭（尿毒症）必須定期透析治療者",                         count:"89,786",  people:"89,777"  },
  { no:"05", name:"需終身治療之全身性自體免疫症候群",                               count:"141,991", people:"140,747" },
  { no:"06", name:"慢性精神病",                                                      count:"191,495", people:"189,057" },
  { no:"07", name:"先天性新陳代謝疾病",                                             count:"18,518",  people:"18,469"  },
  { no:"08", name:"心、肺等之先天性畸型及染色體異常",                               count:"38,581",  people:"37,759"  },
  { no:"09", name:"燒燙傷面積達全身20%以上；或顏面燒燙傷合併五官功能障礙者",       count:"289",     people:"288"     },
  { no:"10", name:"接受器官移植",                                                    count:"19,007",  people:"17,528"  },
  { no:"11", name:"小兒麻痺、腦性麻痺等之神經肌肉骨骼肺臟併發症（中度以上）",     count:"13,052",  people:"13,021"  },
  { no:"12", name:"重大創傷（創傷嚴重程度分數≥16）",                               count:"12,580",  people:"12,580"  },
  { no:"13", name:"因呼吸衰竭需長期使用呼吸器者",                                   count:"11,231",  people:"11,231"  },
  { no:"14", name:"因腸道大量切除或慢性疾病引起嚴重營養不良者（全靜脈營養）",     count:"75",      people:"75"      },
  { no:"15", name:"因潛水或減壓不當引起之嚴重型減壓病或空氣栓塞症",               count:"10",      people:"10"      },
  { no:"16", name:"重症肌無力症",                                                    count:"6,196",   people:"6,194"   },
  { no:"17", name:"先天性免疫不全症",                                               count:"216",     people:"217"     },
  { no:"18", name:"脊髓損傷或病變所引起之神經肌肉皮膚骨骼心肺泌尿胃腸等併發症（中度以上）", count:"7,486", people:"7,436" },
  { no:"19", name:"職業病",                                                          count:"1,375",   people:"1,375"   },
  { no:"21", name:"多發性硬化症",                                                    count:"56",      people:"56"      },
  { no:"22", name:"先天性肌肉萎縮症",                                               count:"362",     people:"362"     },
  { no:"23", name:"外皮之先天畸形",                                                  count:"131",     people:"131"     },
  { no:"24", name:"漢生病",                                                          count:"125",     people:"125"     },
  { no:"25", name:"肝硬化症",                                                        count:"3,541",   people:"3,529"   },
  { no:"26", name:"早產兒所引起之神經肌肉骨骼心臟肺臟等之併發症",                 count:"8",       people:"8"       },
  { no:"27", name:"砷及其化合物之毒性作用（烏腳病）",                               count:"53",      people:"53"      },
  { no:"28", name:"運動神經元疾病（中度以上或須使用呼吸器）",                       count:"94",      people:"94"      },
  { no:"29", name:"庫賈氏病",                                                        count:"22",      people:"22"      },
  { no:"30", name:"罕見疾病",                                                        count:"15,327",  people:"15,310"  },
];

function getSegmentPath(cx, cy, outerR, innerR, startAngle, endAngle) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const s1 = toRad(startAngle), e1 = toRad(endAngle);
  const x1 = cx + outerR * Math.cos(s1), y1 = cy + outerR * Math.sin(s1);
  const x2 = cx + outerR * Math.cos(e1), y2 = cy + outerR * Math.sin(e1);
  const x3 = cx + innerR * Math.cos(e1), y3 = cy + innerR * Math.sin(e1);
  const x4 = cx + innerR * Math.cos(s1), y4 = cy + innerR * Math.sin(s1);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${outerR} ${outerR} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${large} 0 ${x4} ${y4} Z`;
}

function getLabelPos(cx, cy, r, startAngle, endAngle) {
  const mid = ((startAngle + endAngle) / 2) * (Math.PI / 180);
  return { x: cx + r * Math.cos(mid), y: cy + r * Math.sin(mid) };
}

// SVG icon components
function IconDesktop({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

function IconMobile({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <circle cx="12" cy="18" r="1" fill="currentColor" />
    </svg>
  );
}

export default function InsuranceApp() {
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(false);
  const [descriptions, setDescriptions] = useState({
    ...Object.fromEntries(insuranceData.map((d) => [d.id, d.description])),
    center: centerItem.description,
  });
  const [editText, setEditText] = useState("");
  const [hoveredId, setHoveredId] = useState(null);
  const [centerHovered, setCenterHovered] = useState(false);
  const [viewMode, setViewMode] = useState("desktop"); // "desktop" | "mobile"

  // ---------- 圖形設定：每個項目的顏色與填色比率（保障是否買足的視覺呈現） ----------
  const [colorOverrides, setColorOverrides] = useState({}); // { [id]: "#rrggbb" }
  const [fillRatios, setFillRatios] = useState({});         // { [id]: 0~1 }
  const [showChartSettingsModal, setShowChartSettingsModal] = useState(false);
  const getItemColor = (item) => (item ? colorOverrides[item.id] || item.color : "#C9A9A4");
  const getItemRatio = (id) => (typeof fillRatios[id] === "number" ? fillRatios[id] : 1);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CHART_SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.colors) setColorOverrides(parsed.colors);
        if (parsed.ratios) setFillRatios(parsed.ratios);
      }
    } catch (e) { /* 忽略讀取失敗 */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CHART_SETTINGS_STORAGE_KEY, JSON.stringify({ colors: colorOverrides, ratios: fillRatios }));
    } catch (e) { /* 忽略儲存失敗（如無痕模式） */ }
  }, [colorOverrides, fillRatios]);

  const updateItemColor = (id, color) => setColorOverrides((prev) => ({ ...prev, [id]: color }));
  const updateItemRatio = (id, ratio) => setFillRatios((prev) => ({ ...prev, [id]: ratio }));
  const resetItemChartSettings = (id) => {
    setColorOverrides((prev) => { const n = { ...prev }; delete n[id]; return n; });
    setFillRatios((prev) => { const n = { ...prev }; delete n[id]; return n; });
  };
  const resetAllChartSettings = () => { setColorOverrides({}); setFillRatios({}); };

  // 用手機開啟時自動切換成手機版排版，並鎖住「電腦版」按鈕（顏色變淺、按了沒作用）——
  // 因為一般手機切到電腦版排版會跑版。用「裝置類型（User-Agent）」判斷是不是手機，
  // 而非視窗寬度，避免電腦瀏覽器縮小視窗、或在 Claude 工作台等桌面環境用較窄畫面
  // 預覽時被誤判成手機。
  // 若偵測到目前是「展開中的摺疊手機」（手機裝置＋畫面寬度已經很寬），
  // 則視為畫面夠大可以正常顯示電腦版，自動解鎖「電腦版」按鈕。
  const FOLDABLE_UNFOLD_WIDTH = 600; // px，超過此寬度視為摺疊機已展開的大螢幕
  const [isMobileUA, setIsMobileUA] = useState(false);
  const [windowWidth, setWindowWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1024);

  useEffect(() => {
    const mobileUA =
      typeof navigator !== "undefined" &&
      /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(navigator.userAgent);
    setIsMobileUA(mobileUA);
    if (mobileUA) setViewMode("mobile");
  }, []);

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // 手機裝置、但畫面還沒展開變寬 → 鎖住電腦版按鈕；
  // 手機裝置且畫面已展開超過門檻（判定為摺疊機展開）→ 解鎖
  const lockDesktopButton = isMobileUA && windowWidth < FOLDABLE_UNFOLD_WIDTH;

  const [chartScale, setChartScale] = useState(1.0);
  // 頁面切換："type" 類型說明（圓餅圖在左、說明在右）／"coverage" 保障說明（圓餅圖＋保障數值文字框）
  const [pageMode, setPageMode] = useState("coverage");
  const scaleUp   = () => setChartScale(s => Math.min(1.5, +(s + 0.1).toFixed(1)));
  const scaleDown = () => setChartScale(s => Math.max(0.7, +(s - 0.1).toFixed(1)));

  // 說明區塊：量測外層（彈性欄寬）實際可用寬度，讓文字內容真正吃到多出來的空間
  const detailOuterRef = useRef(null);
  const [detailOuterWidth, setDetailOuterWidth] = useState(0);
  useLayoutEffect(() => {
    const el = detailOuterRef.current;
    if (!el) return;
    const update = () => setDetailOuterWidth(el.offsetWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pageMode, viewMode, windowWidth < 900]); // 說明欄會隨頁面切換／排列方式改變重新出現，需重新量尺寸

  // 量測說明區塊「原始未縮放高度」— 讓外層容器保留正確版面空間
  const detailContentRef = useRef(null);
  const [detailNaturalHeight, setDetailNaturalHeight] = useState(0);
  useLayoutEffect(() => {
    const el = detailContentRef.current;
    if (!el) return;
    const update = () => setDetailNaturalHeight(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pageMode, viewMode, windowWidth < 900]); // 說明欄會隨頁面切換／排列方式改變重新出現，需重新量尺寸

  // ---------- 保障數值標籤：可手動拖拉調整長寬、可拖曳移動位置 ----------
  const BADGE_DRAGBAR_H = 16; // 頂部拖曳把手列高度
  const BADGE_DEFAULT = { w: 120, h: 50 };
  const [badgeSizes, setBadgeSizes] = useState({}); // { [itemId]: { w, h } }
  // 還沒手動調整過大小的文字框：依內容長度估算預設寬高，避免文字被切掉
  const estimateBadgeSize = (id) => {
    try {
      const lines = getDisplayLines(id);
      if (!lines || lines.length === 0) return BADGE_DEFAULT;
      const isCustom = String(id).startsWith("custom_");
      const all = isCustom ? ["📝 " + (customTypes.find((c) => c.id === id)?.name || ""), ...lines] : lines;
      const longest = Math.max(...all.map((l) => l.length));
      const w = Math.min(Math.max(Math.round(longest * 10.8 + 20), 120), 260);
      const charsPerLine = Math.max(1, Math.floor((w - 16) / 10.8));
      const rows = all.reduce((n, l) => n + Math.max(1, Math.ceil(l.length / charsPerLine)), 0);
      const h = Math.min(Math.max(rows * 14 + 12 + BADGE_DRAGBAR_H, BADGE_DEFAULT.h), 616);
      return { w, h };
    } catch (e) {
      return BADGE_DEFAULT;
    }
  };
  const getBadgeSize = (id) => badgeSizes[id] || estimateBadgeSize(id);
  const getBadgeSizeRef = useRef(getBadgeSize);
  getBadgeSizeRef.current = getBadgeSize;
  const badgeRefs = useRef({});
  const badgeObservers = useRef({});
  const badgeRefCallbacks = useRef({}); // 每個 id 只建立一次 ref callback，避免每次 render 都重新 attach/detach
  const getBadgeRefCallback = (id) => {
    if (!badgeRefCallbacks.current[id]) {
      badgeRefCallbacks.current[id] = (el) => {
        if (!el) {
          if (badgeObservers.current[id]) { badgeObservers.current[id].disconnect(); delete badgeObservers.current[id]; }
          delete badgeRefs.current[id];
          return;
        }
        if (badgeRefs.current[id] === el) return;
        badgeRefs.current[id] = el;
        const ro = new ResizeObserver(() => {
          const w = Math.round(el.offsetWidth);
          const h = Math.round(el.offsetHeight) + BADGE_DRAGBAR_H; // 加上拖曳把手列高度，還原整體外框高度
          setBadgeSizes((prev) => {
            const cur = prev[id] || BADGE_DEFAULT;
            if (cur.w === w && cur.h === h) return prev;
            return { ...prev, [id]: { w, h } };
          });
        });
        ro.observe(el);
        badgeObservers.current[id] = ro;
      };
    }
    return badgeRefCallbacks.current[id];
  };

  // 拖曳移動文字框位置
  const svgRef = useRef(null);
  const [badgeOffsets, setBadgeOffsets] = useState({}); // { [itemId]: { dx, dy } }
  const dragStateRef = useRef(null);
  const svgPointFromEvent = (evt) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    const src = evt.touches && evt.touches.length > 0 ? evt.touches[0] : evt;
    pt.x = src.clientX;
    pt.y = src.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const svgP = pt.matrixTransform(ctm.inverse());
    return { x: svgP.x, y: svgP.y };
  };
  // 拖曳邊界：
  // 1) 整個文字框（不只中心點）都不能碰到圓餅圖外圍的灰色圓圈——碰到就沿著「圓心→文字框」方向往外推
  // 2) 離圓心太遠會被拉回，避免座標失控造成網站白畫面；範圍放很大，桌機左右留白都拖得到
  const BADGE_RING_R = 178;    // 外圍灰色圓圈半徑（outerR + 14 = 174）再留一點空隙
  const BADGE_MAX_DIST = 4000;
  // 文字框（中心 x,y、寬 w、高 h）離圓心最近的距離
  const badgeNearestDist = (x, y, w, h) => {
    const ex = Math.max(Math.abs(x - cx) - w / 2, 0);
    const ey = Math.max(Math.abs(y - cy) - h / 2, 0);
    return Math.sqrt(ex * ex + ey * ey);
  };
  // 把文字框中心點推到「整個框都在灰色圓圈外」且不超過最大距離的位置
  const constrainBadgeCenter = (x, y, w, h) => {
    let vx = x - cx, vy = y - cy;
    if (!isFinite(vx) || !isFinite(vy)) { vx = 0; vy = -1; }
    let dist = Math.sqrt(vx * vx + vy * vy);
    if (dist < 1e-6) { vx = 0; vy = -1; dist = 1e-6; }
    const ux = vx / dist, uy = vy / dist;
    if (dist > BADGE_MAX_DIST) dist = BADGE_MAX_DIST;
    let px = cx + ux * dist, py = cy + uy * dist;
    if (badgeNearestDist(px, py, w, h) >= BADGE_RING_R) return { x: px, y: py };
    // 二分搜尋：沿同一方向往外找最近、剛好不碰到圓圈的位置
    let lo = dist, hi = dist + w + h + BADGE_RING_R;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      if (badgeNearestDist(cx + ux * mid, cy + uy * mid, w, h) >= BADGE_RING_R) hi = mid; else lo = mid;
    }
    return { x: cx + ux * hi, y: cy + uy * hi };
  };
  const badgeBaseAnchorsRef = useRef({}); // 畫面上每個文字框的預設錨點（render 時記錄）
  // 右下角把手調整文字框大小：左上角固定不動，往右下拉變大
  const BADGE_MIN_W = 56, BADGE_MAX_W = 480, BADGE_MIN_H = 34, BADGE_MAX_H = 616;
  const handleBadgeResizeStart = (id) => (evt) => {
    evt.preventDefault();
    evt.stopPropagation();
    const startPt = svgPointFromEvent(evt);
    const startSize = getBadgeSize(id);
    const startOffset = badgeOffsets[id] || { dx: 0, dy: 0 };
    dragStateRef.current = { id, resizing: true };
    const onMove = (moveEvt) => {
      if (!dragStateRef.current) return;
      if (moveEvt.cancelable) moveEvt.preventDefault();
      const pt = svgPointFromEvent(moveEvt);
      let w = startSize.w + (pt.x - startPt.x);
      let h = startSize.h + (pt.y - startPt.y);
      if (!isFinite(w) || !isFinite(h)) return;
      w = Math.round(Math.min(Math.max(w, BADGE_MIN_W), BADGE_MAX_W));
      h = Math.round(Math.min(Math.max(h, BADGE_MIN_H), BADGE_MAX_H));
      const dw = w - startSize.w, dh = h - startSize.h;
      setBadgeSizes((prev) => ({ ...prev, [id]: { w, h } }));
      setBadgeOffsets((prev) => ({ ...prev, [id]: { dx: startOffset.dx + dw / 2, dy: startOffset.dy + dh / 2 } }));
    };
    const onUp = () => {
      dragStateRef.current = null;
      setBadgeOffsets((prev) => ({ ...prev })); // 放開後觸發一次重新檢查，碰到灰色圓圈會自動推開
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
      window.removeEventListener("touchcancel", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
    window.addEventListener("touchcancel", onUp);
  };
  const handleBadgeDragStart = (id, baseAnchor) => (evt) => {
    evt.preventDefault();
    evt.stopPropagation();
    const startSvgPt = svgPointFromEvent(evt);
    const startOffset = badgeOffsets[id] || { dx: 0, dy: 0 };
    const size = getBadgeSize(id);
    dragStateRef.current = { id, startSvgPt, startOffset, baseAnchor, size };
    const onMove = (moveEvt) => {
      if (!dragStateRef.current) return;
      moveEvt.preventDefault();
      const curPt = svgPointFromEvent(moveEvt);
      const { startOffset, startSvgPt, baseAnchor, id } = dragStateRef.current;
      const curSize = getBadgeSizeRef.current(id);
      const rawX = baseAnchor.x + startOffset.dx + (curPt.x - startSvgPt.x);
      const rawY = baseAnchor.y + startOffset.dy + (curPt.y - startSvgPt.y);
      const c = constrainBadgeCenter(rawX, rawY, curSize.w, curSize.h);
      const dx = c.x - baseAnchor.x;
      const dy = c.y - baseAnchor.y;
      setBadgeOffsets((prev) => ({ ...prev, [id]: { dx, dy } }));
    };
    const onUp = () => {
      dragStateRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
      window.removeEventListener("touchcancel", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
    window.addEventListener("touchcancel", onUp);
  };
  // 文字框被拉大（右下角調整長寬）或剛出現在預設位置時，若碰到外圍灰色圓圈，自動往外推開
  useEffect(() => {
    if (dragStateRef.current) return;
    const anchors = badgeBaseAnchorsRef.current;
    const updates = {};
    Object.keys(anchors).forEach((id) => {
      const base = anchors[id];
      const off = badgeOffsets[id] || { dx: 0, dy: 0 };
      const size = getBadgeSize(id);
      const x = base.x + off.dx, y = base.y + off.dy;
      const c = constrainBadgeCenter(x, y, size.w, size.h);
      if (Math.abs(c.x - x) > 0.5 || Math.abs(c.y - y) > 0.5) {
        updates[id] = { dx: c.x - base.x, dy: c.y - base.y };
      }
    });
    if (Object.keys(updates).length > 0) {
      setBadgeOffsets((prev) => ({ ...prev, ...updates }));
    }
  });
  const [useAuthority, setUseAuthority] = useState(false);
  const [selectedSubType, setSelectedSubType] = useState(null); // 目前選中的子分類 id
  const [subDescriptions, setSubDescriptions] = useState(defaultSubDescriptions);
  const [subEditing, setSubEditing] = useState(false);
  const [subEditText, setSubEditText] = useState("");

  // ---------- 保障數值 ----------
  // 每個類型可有多個「保險公司群組」，每個群組有自己的多列數值：
  // coverageValues = { [itemId]: [{ id, company: "國泰"（可空白）, rows: ["300萬", ...] }] }
  const [coverageValues, setCoverageValues] = useState({});
  const [showCoverageModal, setShowCoverageModal] = useState(false);
  const [coverageDraft, setCoverageDraft] = useState({}); // 編輯中的草稿，結構同上，允許空字串
  const [collapsedItems, setCollapsedItems] = useState({}); // { [id]: boolean } — 各項目展開/收合狀態
  const [coverageFlash, setCoverageFlash] = useState(null); // "saved" | "loaded" | null
  // 顯示方式："separate" 依保險公司分開列出；"merged" 全部整合成一份清單
  const [coverageViewMode, setCoverageViewMode] = useState("separate");
  // 自訂保障類型（不屬於預設類型的保單）：[{ id: "custom_xxx", name }]
  const [customTypes, setCustomTypes] = useState([]);
  const [customTypesDraft, setCustomTypesDraft] = useState([]);
  const CUSTOM_COLOR = "#B8AFA6";
  const newCustomTypeId = () => `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const normalizeCustomTypes = (arr) =>
    (Array.isArray(arr) ? arr : [])
      .filter((c) => c && typeof c === "object" && typeof c.id === "string" && c.id.startsWith("custom_"))
      .map((c) => ({ id: c.id, name: String(c.name || "").trim() || "自訂保障" }));

  const groupSeqRef = useRef(0);
  const newGroupId = () => `g${Date.now()}_${groupSeqRef.current++}`;

  // 相容舊資料：字串、字串陣列、舊版「保險公司＋金額」都能讀進新的群組結構
  const normalizeCoverageValues = (data, legacyCompanies = null) => {
    const out = {};
    const customIds = Object.keys(data || {}).filter((k) => k.startsWith("custom_"));
    [...insuranceData.map((it) => it.id), "center", ...customIds].forEach((itemId) => {
      const item = { id: itemId };
      const v = data?.[item.id];
      let groups = [];
      if (typeof v === "string" && v.trim() !== "") {
        groups = [{ id: newGroupId(), company: "", rows: [v.trim()] }];
      } else if (Array.isArray(v)) {
        if (v.every((x) => typeof x !== "object" || x === null)) {
          const rows = v.map((x) => String(x ?? "").trim()).filter((x) => x !== "");
          if (rows.length) groups = [{ id: newGroupId(), company: "", rows }];
        } else {
          groups = v
            .filter((g) => g && typeof g === "object")
            .map((g) => ({
              id: g.id || newGroupId(),
              company: String(g.company || "").trim(),
              rows: (Array.isArray(g.rows) ? g.rows : []).map((x) => String(x ?? "").trim()).filter((x) => itemId === "center" || x !== ""),
            }))
            .filter((g) => g.rows.length > 0 || g.company !== "");
        }
      }
      const legacy = legacyCompanies?.[item.id];
      if (Array.isArray(legacy)) {
        legacy.forEach((row) => {
          const name = String(row?.name || "").trim();
          const amount = String(row?.amount || "").trim();
          if (name || amount) groups.push({ id: newGroupId(), company: name, rows: amount ? [`${amount}萬`] : [] });
        });
      }
      if (groups.length > 0) out[item.id] = groups;
    });
    return out;
  };

  // 舊版的「保險公司比較」資料已整合進群組，這個 state 只保留給舊存檔／上一步紀錄相容使用
  const [companyValues, setCompanyValues] = useState({});
  const normalizeCompanyValues = () => ({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COVERAGE_STORAGE_KEY);
      const savedCompanies = localStorage.getItem(COMPANY_STORAGE_KEY);
      const savedCustom = localStorage.getItem(CUSTOM_TYPES_STORAGE_KEY);
      if (savedCustom) setCustomTypes(normalizeCustomTypes(JSON.parse(savedCustom)));
      if (saved || savedCompanies) {
        setCoverageValues(normalizeCoverageValues(
          saved ? JSON.parse(saved) : {},
          savedCompanies ? JSON.parse(savedCompanies) : null,
        ));
      }
    } catch (e) { /* ignore */ }
  }, []);

  // 供圖表文字框／說明面板／PDF 顯示的文字列
  // 豁免保單三行（保留空白行的位置，例如只填第 1、3 行時，圖上也照位置顯示）
  const getCenterRows = () => {
    const rows = (coverageValues.center || []).flatMap((g) => g.rows).slice(0, CENTER_MAX_LINES);
    return rows.some((v) => v !== "") ? rows : [];
  };
  const getDisplayLines = (id) => {
    const groups = coverageValues[id] || [];
    if (id === "center") return getCenterRows().filter((v) => v !== ""); // 豁免保單固定最多三行
    if (coverageViewMode === "merged") {
      return groups.flatMap((g) => g.rows);
    }
    const lines = [];
    groups.forEach((g) => {
      if (g.company) lines.push(`【${g.company}】`);
      lines.push(...g.rows);
    });
    return lines;
  };

  const hasCoverageData = Object.keys(coverageValues).length > 0;

  // ---------- 上一步／下一步：記錄保障數值、保險公司數值、圖形顏色與填色比率的變更歷史 ----------
  const [historyIndex, setHistoryIndex] = useState(0);
  const historyStackRef = useRef([{ coverageValues: {}, companyValues: {}, colorOverrides: {}, fillRatios: {}, customTypes: [] }]);
  const historyIndexRef = useRef(0);
  const isRestoringHistoryRef = useRef(false);

  useEffect(() => {
    if (isRestoringHistoryRef.current) { isRestoringHistoryRef.current = false; return; }
    const snapshot = {
      coverageValues: JSON.parse(JSON.stringify(coverageValues)),
      companyValues: JSON.parse(JSON.stringify(companyValues)),
      colorOverrides: JSON.parse(JSON.stringify(colorOverrides)),
      fillRatios: JSON.parse(JSON.stringify(fillRatios)),
      customTypes: JSON.parse(JSON.stringify(customTypes)),
    };
    // 若曾經「上一步」過，此時再變更會截斷後面的「下一步」紀錄
    const stack = historyStackRef.current.slice(0, historyIndexRef.current + 1);
    stack.push(snapshot);
    historyStackRef.current = stack;
    historyIndexRef.current = stack.length - 1;
    setHistoryIndex(historyIndexRef.current);
  }, [coverageValues, companyValues, colorOverrides, fillRatios, customTypes]);

  const canUndoHistory = historyIndex > 0;
  const canRedoHistory = historyIndex < historyStackRef.current.length - 1;

  const applyHistorySnapshot = (snapshot) => {
    isRestoringHistoryRef.current = true;
    setCoverageValues(snapshot.coverageValues);
    setCompanyValues(snapshot.companyValues);
    setColorOverrides(snapshot.colorOverrides);
    setFillRatios(snapshot.fillRatios);
    setCustomTypes(snapshot.customTypes || []);
  };
  const handleHistoryUndo = () => {
    if (!canUndoHistory) return;
    const newIndex = historyIndexRef.current - 1;
    historyIndexRef.current = newIndex;
    setHistoryIndex(newIndex);
    applyHistorySnapshot(historyStackRef.current[newIndex]);
  };
  const handleHistoryRedo = () => {
    if (!canRedoHistory) return;
    const newIndex = historyIndexRef.current + 1;
    historyIndexRef.current = newIndex;
    setHistoryIndex(newIndex);
    applyHistorySnapshot(historyStackRef.current[newIndex]);
  };

  // ---------- 暫存：輸入中的內容自動存在瀏覽器裡，視窗意外關閉或重新整理網頁都不會遺失 ----------
  const [draftRestored, setDraftRestored] = useState(false);
  const readSavedDraft = () => {
    try {
      const raw = localStorage.getItem(COVERAGE_DRAFT_STORAGE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d.coverageDraft !== "object" || !Array.isArray(d.customTypesDraft)) return null;
      return d;
    } catch (e) { return null; }
  };
  const clearSavedDraft = () => { try { localStorage.removeItem(COVERAGE_DRAFT_STORAGE_KEY); } catch (e) { /* ignore */ } };
  // 每次輸入都立刻存一份（資料量很小，不影響速度），確保任何時候跳掉都來得及保存
  useEffect(() => {
    if (!showCoverageModal) return;
    try {
      localStorage.setItem(COVERAGE_DRAFT_STORAGE_KEY, JSON.stringify({ coverageDraft, customTypesDraft, savedAt: Date.now() }));
    } catch (e) { /* ignore */ }
  }, [coverageDraft, customTypesDraft, showCoverageModal]);

  // 豁免保單：草稿固定為「一組、三行」（沒有保險公司名稱，不能增減行數）
  const fixCenterDraft = (draft) => {
    const rows = ((draft && draft.center) || []).flatMap((g) => g.rows || []).slice(0, CENTER_MAX_LINES);
    while (rows.length < CENTER_MAX_LINES) rows.push("");
    return { ...draft, center: [{ id: "center_rows", company: "", rows }] };
  };
  const openCoverageModal = () => {
    // 有尚未按「完成」的暫存 → 直接還原，接著繼續填
    const saved = readSavedDraft();
    if (saved) {
      setCoverageDraft(fixCenterDraft(saved.coverageDraft));
      setCustomTypesDraft(saved.customTypesDraft);
      setDraftRestored(true);
      setCollapsedItems({});
      setShowCoverageModal(true);
      return;
    }
    setDraftRestored(false);
    buildDraftFromSaved();
    setShowCoverageModal(true);
  };
  // 捨棄暫存，改回上次按「完成」時的資料
  const discardDraft = () => {
    clearSavedDraft();
    setDraftRestored(false);
    buildDraftFromSaved();
  };
  const buildDraftFromSaved = () => {
    const draft = {};
    [...insuranceData, centerItem].forEach((item) => {
      const existing = coverageValues[item.id];
      draft[item.id] = existing && existing.length
        ? existing.map((g) => ({ id: g.id, company: g.company, rows: g.rows.length ? [...g.rows] : [""] }))
        : [{ id: newGroupId(), company: "", rows: [""] }];
    });
    // 自訂類型：沿用已存在的；若一個都沒有，預設先放一個空白的自訂欄位
    const cTypes = customTypes.length ? customTypes.map((c) => ({ ...c })) : [{ id: newCustomTypeId(), name: "" }];
    cTypes.forEach((c) => {
      const existing = coverageValues[c.id];
      draft[c.id] = existing && existing.length
        ? existing.map((g) => ({ id: g.id, company: g.company, rows: g.rows.length ? [...g.rows] : [""] }))
        : [{ id: newGroupId(), company: "", rows: [""] }];
    });
    setCustomTypesDraft(cTypes);
    setCoverageDraft(fixCenterDraft(draft));
    setCollapsedItems({});
  };
  // 關閉視窗不會丟掉輸入內容：草稿保留在暫存，下次打開會自動還原
  const closeCoverageModal = () => setShowCoverageModal(false);
  // 背景點擊關閉：只有「按下」和「放開」都在背景上才算，
  // 避免在輸入框裡選字、拉大輸入框或拖曳排序時，滑鼠移出視窗外放開就把視窗關掉
  const backdropPressRef = useRef(false);

  // 草稿操作的共用 helper：修改某個類型的群組陣列
  const updateDraftGroups = (id, fn) => {
    setCoverageDraft((prev) => {
      const groups = (prev[id] || [{ id: newGroupId(), company: "", rows: [""] }]).map((g) => ({ ...g, rows: [...g.rows] }));
      const next = fn(groups);
      return { ...prev, [id]: next };
    });
  };
  const getDraftGroups = (id) => coverageDraft[id] || [{ id: "_empty", company: "", rows: [""] }];

  const updateCoverageRow = (id, gi, idx, value) =>
    updateDraftGroups(id, (groups) => { if (groups[gi]) groups[gi].rows[idx] = value; return groups; });
  const addCoverageRow = (id, gi) => {
    updateDraftGroups(id, (groups) => { if (groups[gi]) groups[gi].rows.push(""); return groups; });
    setCollapsedItems((prev) => ({ ...prev, [id]: false }));
  };
  const removeCoverageRow = (id, gi, idx) =>
    updateDraftGroups(id, (groups) => {
      const g = groups[gi];
      if (!g) return groups;
      if (g.rows.length <= 1) { g.rows = [""]; return groups; } // 最少保留 1 列（清空內容）
      g.rows.splice(idx, 1);
      return groups;
    });
  const updateGroupCompany = (id, gi, value) =>
    updateDraftGroups(id, (groups) => { if (groups[gi]) groups[gi].company = value; return groups; });
  const addCompanyGroup = (id) => {
    updateDraftGroups(id, (groups) => [...groups, { id: newGroupId(), company: "", rows: [""] }]);
    setCollapsedItems((prev) => ({ ...prev, [id]: false }));
  };
  const removeCompanyGroup = (id, gi) =>
    updateDraftGroups(id, (groups) => {
      if (groups.length <= 1) return [{ id: newGroupId(), company: "", rows: [""] }];
      groups.splice(gi, 1);
      return groups;
    });
  const addCustomType = () => {
    const id = newCustomTypeId();
    setCustomTypesDraft((prev) => [...prev, { id, name: "" }]);
    setCoverageDraft((prev) => ({ ...prev, [id]: [{ id: newGroupId(), company: "", rows: [""] }] }));
  };
  const updateCustomTypeName = (id, name) =>
    setCustomTypesDraft((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
  const removeCustomType = (id) => {
    setCustomTypesDraft((prev) => prev.filter((c) => c.id !== id));
    setCoverageDraft((prev) => { const next = { ...prev }; delete next[id]; return next; });
  };
  const toggleCollapse = (id) => setCollapsedItems((prev) => ({ ...prev, [id]: !prev[id] }));

  // 一鍵分行：把每一列裡貼上的多行文字（換行符號）拆成獨立的列（各保險公司分別處理）
  const splitRowsToLines = (id) => {
    updateDraftGroups(id, (groups) => groups.map((g) => {
      const expanded = g.rows.flatMap((r) => r.split(/\r\n|\r|\n/).map((s) => s.trim()).filter((s) => s !== ""));
      return { ...g, rows: expanded.length > 0 ? expanded : [""] };
    }));
    setCollapsedItems((prev) => ({ ...prev, [id]: false }));
  };

  // ---------- 按住左側把手上下拖曳，調整列的順序（也可以拖到同類型的其他保險公司） ----------
  const [rowDrag, setRowDrag] = useState(null); // { itemId, gi, idx }
  const rowDragRef = useRef(null);
  const handleRowDragStart = (itemId, gi, idx) => (evt) => {
    evt.preventDefault();
    evt.stopPropagation();
    rowDragRef.current = { itemId, gi, idx };
    setRowDrag({ itemId, gi, idx });
    const onMove = (moveEvt) => {
      const cur = rowDragRef.current;
      if (!cur) return;
      if (moveEvt.cancelable) moveEvt.preventDefault();
      const src = moveEvt.touches && moveEvt.touches.length ? moveEvt.touches[0] : moveEvt;
      const el = document.elementFromPoint(src.clientX, src.clientY);
      const rowEl = el && el.closest ? el.closest("[data-cov-row]") : null;
      if (!rowEl || rowEl.dataset.item !== String(cur.itemId)) return;
      const tGi = Number(rowEl.dataset.gi);
      const tIdx = Number(rowEl.dataset.idx);
      if (tGi === cur.gi && tIdx === cur.idx) return;
      updateDraftGroups(cur.itemId, (groups) => {
        const from = groups[cur.gi];
        const to = groups[tGi];
        if (!from || !to) return groups;
        const [moved] = from.rows.splice(cur.idx, 1);
        to.rows.splice(Math.min(tIdx, to.rows.length), 0, moved);
        if (from.rows.length === 0) from.rows.push("");
        return groups;
      });
      const next = { itemId: cur.itemId, gi: tGi, idx: tIdx };
      rowDragRef.current = next;
      setRowDrag(next);
    };
    const onUp = () => {
      rowDragRef.current = null;
      setRowDrag(null);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
      window.removeEventListener("touchcancel", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
    window.addEventListener("touchcancel", onUp);
  };

  // ---------- 按住保險公司標題左側把手，上下拖曳調整「保險公司」的順序 ----------
  const [groupDrag, setGroupDrag] = useState(null); // { itemId, gi }
  const groupDragRef = useRef(null);
  const handleGroupDragStart = (itemId, gi) => (evt) => {
    evt.preventDefault();
    evt.stopPropagation();
    groupDragRef.current = { itemId, gi };
    setGroupDrag({ itemId, gi });
    const onMove = (moveEvt) => {
      const cur = groupDragRef.current;
      if (!cur) return;
      if (moveEvt.cancelable) moveEvt.preventDefault();
      const src = moveEvt.touches && moveEvt.touches.length ? moveEvt.touches[0] : moveEvt;
      const el = document.elementFromPoint(src.clientX, src.clientY);
      const gEl = el && el.closest ? el.closest("[data-cov-group]") : null;
      if (!gEl || gEl.dataset.item !== String(cur.itemId)) return;
      const tGi = Number(gEl.dataset.gi);
      if (tGi === cur.gi) return;
      updateDraftGroups(cur.itemId, (groups) => {
        if (!groups[cur.gi] || !groups[tGi]) return groups;
        const [moved] = groups.splice(cur.gi, 1);
        groups.splice(tGi, 0, moved);
        return groups;
      });
      const next = { itemId: cur.itemId, gi: tGi };
      groupDragRef.current = next;
      setGroupDrag(next);
    };
    const onUp = () => {
      groupDragRef.current = null;
      setGroupDrag(null);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
      window.removeEventListener("touchcancel", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
    window.addEventListener("touchcancel", onUp);
  };

  const handleCoverageDone = () => {
    const cleaned = {};
    Object.keys(coverageDraft).forEach((id) => {
      const groups = (coverageDraft[id] || [])
        .map((g) => ({
          id: g.id,
          company: (g.company || "").trim(),
          rows: id === "center"
            ? (() => { const r = g.rows.map((v) => v.trim()); while (r.length && r[r.length - 1] === "") r.pop(); return r; })()
            : g.rows.map((v) => v.trim()).filter((v) => v !== ""),
        }))
        .filter((g) => g.rows.length > 0 || g.company !== "");
      if (groups.length > 0) cleaned[id] = groups;
    });
    // 自訂類型：有名稱或有數值才保留；沒填名稱但有數值時給預設名稱
    const keptCustom = customTypesDraft
      .map((c) => ({ id: c.id, name: (c.name || "").trim() }))
      .filter((c) => c.name !== "" || cleaned[c.id])
      .map((c) => ({ ...c, name: c.name || "自訂保障" }));
    const keptIds = new Set(keptCustom.map((c) => c.id));
    Object.keys(cleaned).forEach((id) => { if (id.startsWith("custom_") && !keptIds.has(id)) delete cleaned[id]; });
    setCustomTypes(keptCustom);
    setCoverageValues(cleaned);
    setCompanyValues({});
    clearSavedDraft();
    setDraftRestored(false);
    setShowCoverageModal(false);
  };
  const handleCoverageClear = () => {
    const draft = {};
    [...insuranceData, centerItem].forEach((item) => { draft[item.id] = [{ id: newGroupId(), company: "", rows: [""] }]; });
    draft.center = [{ id: "center_rows", company: "", rows: Array(CENTER_MAX_LINES).fill("") }];
    const freshCustom = { id: newCustomTypeId(), name: "" };
    draft[freshCustom.id] = [{ id: newGroupId(), company: "", rows: [""] }];
    setCustomTypesDraft([freshCustom]);
    setCustomTypes([]);
    setCoverageDraft(draft);
    setCoverageValues({});
    setCompanyValues({});
    setCollapsedItems({});
  };
  const flashMsg = (msg) => { setCoverageFlash(msg); setTimeout(() => setCoverageFlash(null), 1200); };
  // ---------- 存檔／讀取：存成 .json 檔，可自己選資料夾與檔名 ----------
  // 支援「選擇存檔位置」視窗的瀏覽器（Chrome、Edge 桌機版）會跳出資料夾選擇；
  // 其他瀏覽器（Safari、Firefox、手機）則改用下載方式，存到瀏覽器的下載位置
  const buildSaveData = () => ({
    app: "insurance-pie",
    version: 1,
    savedAt: new Date().toISOString(),
    coverageValues, coverageViewMode, customTypes, colorOverrides, fillRatios, badgeOffsets, badgeSizes,
  });
  const defaultSaveFileName = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `保障圖表_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}.json`;
  };
  const handleCoverageSave = async () => {
    const data = buildSaveData();
    const json = JSON.stringify(data, null, 2);
    // 同時保留一份在瀏覽器內，作為備份
    try {
      localStorage.setItem(COVERAGE_STORAGE_KEY, JSON.stringify(coverageValues));
      localStorage.removeItem(COMPANY_STORAGE_KEY); // 舊版保司資料已整合進保障數值
      localStorage.setItem(CUSTOM_TYPES_STORAGE_KEY, JSON.stringify(customTypes));
    } catch (e) { /* ignore */ }
    try {
      if (window.showSaveFilePicker) {
        const handle = await window.showSaveFilePicker({
          suggestedName: defaultSaveFileName(),
          types: [{ description: "保障圖表存檔", accept: { "application/json": [".json"] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(json);
        await writable.close();
      } else {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = defaultSaveFileName();
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      flashMsg("saved");
    } catch (e) {
      if (e && e.name === "AbortError") return; // 使用者按取消
      alert("存檔失敗，請再試一次");
    }
  };

  const applyLoadedData = (data) => {
    if (!data || typeof data !== "object") throw new Error("bad file");
    setCustomTypes(normalizeCustomTypes(data.customTypes));
    setCoverageValues(normalizeCoverageValues(data.coverageValues || {}, data.companyValues || null));
    setCompanyValues({});
    if (data.coverageViewMode === "merged" || data.coverageViewMode === "separate") setCoverageViewMode(data.coverageViewMode);
    if (data.colorOverrides) setColorOverrides(data.colorOverrides);
    if (data.fillRatios) setFillRatios(data.fillRatios);
    if (data.badgeOffsets) setBadgeOffsets(data.badgeOffsets);
    if (data.badgeSizes) setBadgeSizes(data.badgeSizes);
    flashMsg("loaded");
  };
  const loadFileInputRef = useRef(null);
  const handleLoadFileChosen = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = ""; // 讓同一個檔案可以重複選
    if (!file) return;
    try {
      applyLoadedData(JSON.parse(await file.text()));
    } catch (err) {
      alert("讀取失敗：這個檔案不是保障圖表的存檔");
    }
  };
  const handleCoverageLoad = async () => {
    if (window.showOpenFilePicker) {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [{ description: "保障圖表存檔", accept: { "application/json": [".json"] } }],
          multiple: false,
        });
        const file = await handle.getFile();
        applyLoadedData(JSON.parse(await file.text()));
      } catch (err) {
        if (err && err.name === "AbortError") return;
        alert("讀取失敗：這個檔案不是保障圖表的存檔");
      }
    } else if (loadFileInputRef.current) {
      loadFileInputRef.current.click();
    }
  };

  // 輸出 PDF — 使用瀏覽器列印（另存為 PDF），確保中文字體正常顯示
  const handleExportPDF = () => window.print();

  // Active descriptions: authority mode or user-edited descriptions
  const activeDescriptions = useAuthority ? authorityDescriptions : descriptions;

  const isMobile = viewMode === "mobile";

  // Chart geometry — same viewBox always (400×400), CSS scales the SVG element
  const cx = 200, cy = 200;
  const outerR = 160, innerR = 70;
  const gap = 2;
  const n = insuranceData.length;

  const handleSelect = (item) => {
    if (selected?.id === item.id) {
      setSelected(null); setEditing(false); setSelectedSubType(null); setSubEditing(false);
    } else {
      setSelected(item); setEditing(false); setSubEditing(false);
      // 若有子分類，預設選第一個
      const subs = subTypeData[item.id];
      setSelectedSubType(subs ? subs[0].id : null);
    }
  };
  const handleEdit = () => { setEditText(descriptions[selected.id]); setEditing(true); };
  const handleSave = () => { setDescriptions((prev) => ({ ...prev, [selected.id]: editText })); setEditing(false); };

  // 子分類說明文字（考慮權威模式）
  const getSubDesc = (subId) => useAuthority ? (authoritySubDescriptions[subId] ?? "") : (subDescriptions[subId] ?? "");
  const saveSubDesc = (subId, text) => setSubDescriptions((prev) => ({ ...prev, [subId]: text }));

  // ---------- SVG Chart ----------
  // idSuffix 讓同一份圖表可以在畫面與列印版各渲染一份，避免 SVG id 衝突
  // forcedWidthPx 讓列印版固定尺寸，不受畫面縮放/手機版影響
  // 保障數值文字框（圓餅圖各類型與自訂類型共用）：左上把手可拖曳移動、右下角可拖拉調整長寬
  // edgePos 有值時會畫一條牽引線連回圓餅圖區塊；title 有值時在第一行顯示粗體標題（自訂類型名稱）
  const renderCoverageBadge = ({ id, idSuffix, color, baseAnchor, edgePos = null, values, title = null }) => {
    const isPrintVer = idSuffix !== "";
    if (!isPrintVer) badgeBaseAnchorsRef.current[id] = baseAnchor;
    const offset = badgeOffsets[id] || { dx: 0, dy: 0 };
    const anchorPos = { x: baseAnchor.x + offset.dx, y: baseAnchor.y + offset.dy };
    const size = getBadgeSize(id);
    // key 隨內容變化 — 重新輸入/編輯時強制重新掛載，避免 foreignObject 殘影
    return (
      <g key={`badge-${id}-${title || ""}-${values.join("§")}`}>
        {edgePos && (
          <>
            <line x1={edgePos.x} y1={edgePos.y} x2={anchorPos.x} y2={anchorPos.y} stroke={color} strokeWidth="1.2" style={{ pointerEvents: "none" }} />
            <circle cx={edgePos.x} cy={edgePos.y} r="2.4" fill={color} style={{ pointerEvents: "none" }} />
          </>
        )}
        <rect
          x={anchorPos.x - size.w / 2} y={anchorPos.y - size.h / 2}
          width={size.w} height={size.h} rx="8"
          fill="rgba(255,255,255,0.97)" stroke={color} strokeWidth="1.2"
          style={{ pointerEvents: "none" }}
        />
        <foreignObject
          x={anchorPos.x - size.w / 2} y={anchorPos.y - size.h / 2}
          width={size.w} height={size.h}
          style={{ overflow: "visible" }}
        >
          <div
            xmlns="http://www.w3.org/1999/xhtml"
            style={{
              width: `${size.w}px`, height: `${size.h}px`,
              minWidth: "56px",
              boxSizing: "border-box",
              display: "flex", flexDirection: "column",
            }}
          >
            {!isPrintVer && (
              <div
                onMouseDown={handleBadgeDragStart(id, baseAnchor)}
                onTouchStart={handleBadgeDragStart(id, baseAnchor)}
                title="按住拖曳移動文字框"
                style={{
                  flexShrink: 0,
                  width: "100%", height: `${BADGE_DRAGBAR_H}px`,
                  cursor: "grab",
                  pointerEvents: "auto",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "3px",
                  background: "rgba(0,0,0,0.06)",
                  borderTopLeftRadius: "7px", borderTopRightRadius: "7px",
                  touchAction: "none",
                }}
              >
                {[0, 1, 2, 3].map((k) => (
                  <span key={k} style={{ display: "block", width: "3px", height: "3px", borderRadius: "50%", background: color }} />
                ))}
              </div>
            )}
            <div
              style={{
                flexShrink: 0, flexGrow: 0,
                width: "100%",
                height: isPrintVer ? "auto" : `${Math.max(18, size.h - BADGE_DRAGBAR_H)}px`,
                minWidth: "56px", minHeight: "18px",
                maxWidth: "480px", maxHeight: "600px",
                boxSizing: "border-box", padding: "5px 8px",
                overflow: isPrintVer ? "visible" : "hidden",
                fontSize: "10.5px", fontWeight: 700, color: "#4a3020",
                fontFamily: "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif",
                lineHeight: "14px", textAlign: "left",
                wordBreak: "break-word", whiteSpace: "normal",
                background: "transparent",
              }}
            >
              {title && (
                <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#2e2520", marginBottom: "2px" }}>📝 {title}</div>
              )}
              {values.map((v, idx) => (
                <div key={idx}>{v}</div>
              ))}
            </div>
          </div>
        </foreignObject>
        {/* 右下角調整大小把手 — 用 SVG 畫，Safari／iPhone／iPad 也能用（CSS resize 在觸控裝置無效） */}
        {!isPrintVer && (() => {
          const bx = anchorPos.x + size.w / 2, by = anchorPos.y + size.h / 2;
          return (
            <g
              onMouseDown={handleBadgeResizeStart(id)}
              onTouchStart={handleBadgeResizeStart(id)}
              style={{ cursor: "nwse-resize", touchAction: "none" }}
            >
              <title>拖拉調整文字框大小</title>
              <rect x={bx - 16} y={by - 16} width={16} height={16} fill="transparent" />
              <path d={`M ${bx - 11} ${by - 3} L ${bx - 3} ${by - 11} M ${bx - 7} ${by - 3} L ${bx - 3} ${by - 7}`}
                stroke={color} strokeWidth="1.4" strokeLinecap="round" fill="none" />
            </g>
          );
        })()}
      </g>
    );
  };

  // 自訂類型的文字框預設位置：圓餅圖正下方，多個時左右並排
  const getCustomBadgeAnchor = (index, total) => ({
    x: cx + (index - (total - 1) / 2) * 140,
    y: cy + outerR + 95,
  });

  // 列印用：計算圓餅圖＋所有文字框實際佔用的範圍，當作列印版的 viewBox，讓內容放大填滿整張紙
  const getPrintViewBox = () => {
    const ringR = outerR + 16;
    let minX = cx - ringR, maxX = cx + ringR, minY = cy - ringR, maxY = cy + ringR;
    const ids = [
      ...insuranceData.map((it) => it.id),
      ...customTypes.map((c) => c.id),
    ].filter((id) => getDisplayLines(id).length > 0);
    ids.forEach((id) => {
      const base = badgeBaseAnchorsRef.current[id];
      if (!base) return;
      const off = badgeOffsets[id] || { dx: 0, dy: 0 };
      const size = getBadgeSize(id);
      // 列印時文字框高度會依內容自動長高，用「行數 × 行高」估算，取較大者
      const lines = getDisplayLines(id).length + (id.toString().startsWith("custom_") ? 1 : 0);
      const h = Math.max(size.h, lines * 14 + 12);
      const x = base.x + off.dx, y = base.y + off.dy;
      minX = Math.min(minX, x - size.w / 2);
      maxX = Math.max(maxX, x + size.w / 2);
      minY = Math.min(minY, y - size.h / 2);
      maxY = Math.max(maxY, y - size.h / 2 + h);
    });
    const pad = 10;
    minX -= pad; minY -= pad; maxX += pad; maxY += pad;
    if (![minX, minY, maxX, maxY].every(isFinite)) return "-100 -100 600 600";
    return `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
  };

  const renderChart = (idSuffix = "", forcedWidthPx = null) => (
    <svg
      ref={idSuffix === "" ? svgRef : undefined}
      viewBox={idSuffix === "-print" ? getPrintViewBox() : (pageMode === "type" ? "12 12 376 376" : "-100 -100 600 600")}
      className={idSuffix === "-print" ? "print-chart" : undefined}
      style={{
        // 手機版寬度公式：viewBox 加大後，圓餅圖本身只佔 SVG 畫布約 58%，
        // 這裡把 vw 係數同步放大（92→138），讓圓餅圖實際顯示大小恢復成加大 viewBox 之前的閱讀尺寸；
        // 同時乘上 chartScale，讓手機版的放大/縮小按鈕也能生效
        width: forcedWidthPx === "fill"
          ? "100%"
          : forcedWidthPx
          ? `${forcedWidthPx}px`
          : pageMode === "type"
          // 類型說明頁：不顯示文字框，viewBox 只框住圓餅圖，寬度改小、與右側說明並排
          ? (isMobile
              ? `min(${Math.round(86 * chartScale)}vw, ${Math.round(360 * chartScale)}px)`
              : `${Math.round(420 * chartScale)}px`)
          : (isMobile
              ? `min(${Math.round(138 * chartScale)}vw, ${Math.round(570 * chartScale)}px)`
              : `${Math.round(780 * chartScale)}px`),
        height: "auto",
        flexShrink: 0,
        display: "block",
        overflow: "visible",
        position: "relative",
        zIndex: idSuffix === "" ? 50 : "auto",
      }}
    >
      <defs>
        <filter id={`shadow${idSuffix}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="5" floodColor="rgba(0,0,0,0.1)" />
        </filter>
        <clipPath id={`centerClip${idSuffix}`}>
          <circle cx={cx} cy={cy} r={innerR - 5} />
        </clipPath>
      </defs>

      {/* Outer glow rings */}
      <circle cx={cx} cy={cy} r={outerR + 14} fill="rgba(0,0,0,0.03)" />
      <circle cx={cx} cy={cy} r={outerR + 9}  fill="rgba(255,255,255,0.45)" />

      {/* Segments */}
      {insuranceData.map((item, i) => {
        const totalAngle = 360 / n;
        const startAngle = i * totalAngle - 90 + gap / 2;
        const endAngle   = (i + 1) * totalAngle - 90 - gap / 2;
        const isSelected = selected?.id === item.id;
        const isHovered  = hoveredId === item.id;
        const midRad = ((startAngle + endAngle) / 2) * (Math.PI / 180);
        const tx = isSelected ? Math.cos(midRad) * 7 : 0;
        const ty = isSelected ? Math.sin(midRad) * 7 : 0;
        const labelPos = getLabelPos(cx, cy, (outerR + innerR) / 2 + 6, startAngle, endAngle);
        const displayLabel = item.label || item.name;
        const longName = displayLabel.length > 3;
        const isFourChar = displayLabel.length === 4;
        const splitAt = isFourChar ? 2 : 3;

        // 圖形設定：自訂顏色 + 填色比率（保障不足時，只填一部分顏色，其餘留白）
        const segColor = getItemColor(item);
        const ratio = getItemRatio(item.id);
        const boundaryR = innerR + ratio * (outerR - innerR);
        const dimOpacity = selected && selected.id !== item.id ? 0.55 : 1;
        const toRad = (deg) => (deg * Math.PI) / 180;
        const bx1 = cx + boundaryR * Math.cos(toRad(startAngle)), by1 = cy + boundaryR * Math.sin(toRad(startAngle));
        const bx2 = cx + boundaryR * Math.cos(toRad(endAngle)), by2 = cy + boundaryR * Math.sin(toRad(endAngle));
        const boundaryLarge = endAngle - startAngle > 180 ? 1 : 0;
        const boundaryPath = `M ${bx1} ${by1} A ${boundaryR} ${boundaryR} 0 ${boundaryLarge} 1 ${bx2} ${by2}`;

        return (
          <g
            key={item.id}
            transform={`translate(${tx},${ty})`}
            style={{ cursor: "pointer", transition: "transform 0.2s ease" }}
            onClick={() => handleSelect(item)}
            onMouseEnter={() => setHoveredId(item.id)}
            onMouseLeave={() => setHoveredId(null)}
          >
            {/* 未達成部分：留白，顯示保障買不足 */}
            {ratio < 1 && (
              <path
                d={getSegmentPath(cx, cy, outerR, boundaryR, startAngle, endAngle)}
                fill="#faf6f0"
                opacity={dimOpacity}
                style={{ transition: "opacity 0.2s" }}
              />
            )}
            {/* 已達成部分：依填色比率上色 */}
            {ratio > 0 && (
              <path
                d={getSegmentPath(cx, cy, boundaryR, innerR, startAngle, endAngle)}
                fill={segColor}
                opacity={dimOpacity}
                style={{ transition: "opacity 0.2s" }}
              />
            )}
            {/* 比率分界虛線 */}
            {ratio > 0 && ratio < 1 && (
              <path
                d={boundaryPath}
                fill="none" stroke={segColor} strokeWidth="1.5" strokeDasharray="3,3"
                opacity={dimOpacity * 0.9}
                style={{ pointerEvents: "none" }}
              />
            )}
            {/* 整體外框線，維持區塊分隔視覺 */}
            <path
              d={getSegmentPath(cx, cy, outerR, innerR, startAngle, endAngle)}
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              style={{ pointerEvents: "none" }}
            />
            {/* 1.5× font sizes: 11→17, 13→20 */}
            <text
              x={labelPos.x} y={labelPos.y}
              textAnchor="middle" dominantBaseline="middle"
              fill={isSelected ? "#2e2520" : "#4a3830"}
              fontSize={longName ? "16.5" : "20"}
              fontWeight={isSelected ? "700" : "600"}
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              {longName ? (
                <>
                  <tspan x={labelPos.x} dy="-10">{displayLabel.slice(0, splitAt)}</tspan>
                  <tspan x={labelPos.x} dy="21">{displayLabel.slice(splitAt)}</tspan>
                </>
              ) : (
                displayLabel
              )}
            </text>

            {/* 保障數值標籤 — 牽引線連回所屬區塊；左上角可拖曳移動位置，右下角可拖拉調整長寬 */}
            {(idSuffix !== "" || pageMode === "coverage") && getDisplayLines(item.id).length > 0 && renderCoverageBadge({
              id: item.id,
              idSuffix,
              color: segColor,
              baseAnchor: getLabelPos(cx, cy, outerR + 50, startAngle, endAngle),
              edgePos: getLabelPos(cx, cy, outerR + 2, startAngle, endAngle),
              values: getDisplayLines(item.id),
            })}
          </g>
        );
      })}

      {/* Center circle background */}
      <circle cx={cx} cy={cy} r={innerR - 4} fill="white" filter={`url(#shadow${idSuffix})`} />
      <circle cx={cx} cy={cy} r={innerR - 4} fill="white" stroke="#e8ddd8" strokeWidth="1.5" />

      {/* Lower half colored (豁免保單) — clipped */}
      <g clipPath={`url(#centerClip${idSuffix})`}>
        <path
          d={`M ${cx - (innerR - 4)} ${cy} A ${innerR - 4} ${innerR - 4} 0 0 0 ${cx + (innerR - 4)} ${cy} Z`}
          fill={selected?.id === "center" ? "#9EB498" : centerHovered ? "#c4dab8" : "#ddecd6"}
          style={{ cursor: "pointer", transition: "fill 0.2s" }}
          onClick={() => handleSelect(centerItem)}
          onMouseEnter={() => setCenterHovered(true)}
          onMouseLeave={() => setCenterHovered(false)}
        />
      </g>

      {/* Divider */}
      <line x1={cx-(innerR-4)} y1={cy} x2={cx+(innerR-4)} y2={cy} stroke="#c8d8c0" strokeWidth="1.2" />

      {/* Upper: 保險・類型總覽 */}
      <text x={cx} y={cy - 40} textAnchor="middle" dominantBaseline="middle"
        fontSize="30" fill="#6a5a50" fontWeight="700" style={{ pointerEvents: "none" }}>
        保險
      </text>
      <text x={cx} y={cy - 13} textAnchor="middle" dominantBaseline="middle"
        fontSize="14" fill="#9a8a80" style={{ pointerEvents: "none" }}>
        類型總覽
      </text>

      {/* Lower: 豁免保單 — 標題往上提，下方空間留給豁免保單的保障數值 */}
      <text
        x={cx} y={cy + 14}
        textAnchor="middle" dominantBaseline="middle"
        fontSize="17"
        fill={selected?.id === "center" ? "#2d4028" : "#4a6844"}
        fontWeight={selected?.id === "center" ? "700" : "600"}
        style={{ pointerEvents: "none", userSelect: "none" }}
      >
        豁免保單
      </text>
      {/* 豁免保單的保障數值 — 顯示在中央下半圓內，依圓弧寬度自動截斷，超出的行數以「…等 N 項」表示 */}
      {(idSuffix !== "" || pageMode === "coverage") && (() => {
        const lines = getCenterRows();
        if (lines.length === 0) return null;
        const r = innerR - 8;
        const fs = 9;
        const rowYs = [cy + 29, cy + 39.5, cy + 50];
        const maxChars = (y) => {
          const half = Math.sqrt(Math.max(r * r - (y - cy + fs / 2) * (y - cy + fs / 2), 0));
          return Math.max(3, Math.floor((half * 2 - 8) / (fs * 1.02)));
        };
        const clip = (t, n) => (t.length > n ? t.slice(0, Math.max(1, n - 1)) + "…" : t);
        const shown = [];
        rowYs.forEach((y, i) => {
          if (i >= lines.length) return;
          const isLastSlot = i === rowYs.length - 1;
          const remaining = lines.length - i;
          const text = isLastSlot && remaining > 1 ? `…等 ${remaining} 項` : lines[i];
          shown.push({ y, text: clip(text, maxChars(y)) });
        });
        return (
          <g style={{ pointerEvents: "none" }}>
            <title>{lines.filter(Boolean).join("\n")}</title>
            {shown.map((l, i) => (
              <text key={i} x={cx} y={l.y} textAnchor="middle" dominantBaseline="middle"
                fontSize={fs} fontWeight="700" fill="#3a5634"
                style={{ userSelect: "none" }}>
                {l.text}
              </text>
            ))}
          </g>
        );
      })()}
      <rect x={cx-50} y={cy+4} width={100} height={58} fill="transparent"
        style={{ cursor: "pointer" }}
        onClick={() => handleSelect(centerItem)}
        onMouseEnter={() => setCenterHovered(true)}
        onMouseLeave={() => setCenterHovered(false)}
      />

      {/* 自訂保障類型的文字框 — 和其他類型一樣可拖曳移動、調整大小（沒有對應的圓餅圖區塊，所以不畫牽引線） */}
      {(() => {
        if (idSuffix === "" && pageMode !== "coverage") return null;
        const shown = customTypes.filter((c) => getDisplayLines(c.id).length > 0);
        return shown.map((c, k) => renderCoverageBadge({
          id: c.id,
          idSuffix,
          color: CUSTOM_COLOR,
          baseAnchor: getCustomBadgeAnchor(k, shown.length),
          values: getDisplayLines(c.id),
          title: c.name,
        }));
      })()}
    </svg>
  );

  const chart = renderChart("");
  const chartForPrint = renderChart("-print", "fill");

  // ---------- Detail Panel ----------
  // 統一版面：圖表在上、說明在下，說明區永遠吃滿該欄可用寬度；內容參考寬度＝實際可用寬度／縮放比例
  const detailRefWidth = detailOuterWidth ? Math.round(detailOuterWidth / chartScale) : 400;
  const selectedColor = getItemColor(selected); // 反映「圖形設定」自訂顏色
  const detailPanel = (
    <div
      ref={detailOuterRef}
      style={{
        width: "100%",
        boxSizing: "border-box",
        height: detailNaturalHeight ? `${Math.round(detailNaturalHeight * chartScale)}px` : "auto",
      }}
    >
    <div
      ref={detailContentRef}
      style={{
        width: `${detailRefWidth}px`,
        transform: `scale(${chartScale})`,
        transformOrigin: "top left",
      }}
    >
      {selected ? (
        <div style={{
          background: "white",
          borderRadius: "16px",
          padding: "24px",
          boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
          border: `2px solid ${selectedColor}`,
          animation: "fadeIn 0.25s ease",
        }}>
          {/* Header row */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{
                width: "44px", height: "44px", borderRadius: "12px",
                background: selectedColor,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px",
              }}>{selected.icon}</div>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.25rem", color: "#3a2f28", fontWeight: 700 }}>{selected.name}</h2>
                <p style={{ margin: 0, fontSize: "0.78rem", color: "#9a8a80" }}>{selected.subtitle}</p>
              </div>
            </div>
            {selected.pdfFile && (
              <button
                onClick={() => window.open(selected.pdfFile, "_blank")}
                title="查看統計表（原始PDF）"
                style={{
                  width: "36px", height: "36px", borderRadius: "9px", flexShrink: 0,
                  background: selectedColor, border: "none", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "opacity 0.18s",
                }}
                onMouseEnter={e => e.currentTarget.style.opacity = "0.75"}
                onMouseLeave={e => e.currentTarget.style.opacity = "1"}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3a2f28" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <line x1="3" y1="9" x2="21" y2="9"/>
                  <line x1="3" y1="15" x2="21" y2="15"/>
                  <line x1="9" y1="9" x2="9" y2="21"/>
                </svg>
              </button>
            )}
          </div>
          <div style={{ height: "3px", borderRadius: "2px", background: `linear-gradient(to right, ${selectedColor}, transparent)`, marginBottom: "18px" }} />

          {/* ── 有子分類的項目 ── */}
          {subTypeData[selected.id] ? (() => {
            const subs = subTypeData[selected.id];
            const activeSub = subs.find((s) => s.id === selectedSubType) ?? subs[0];
            const subDesc = getSubDesc(activeSub.id);
            return (
              <div>
                {useAuthority && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px", padding: "6px 10px", background: "#f0f7ec", borderRadius: "8px", border: "1px solid #c8dcc0" }}>
                    <span style={{ fontSize: "14px" }}>💪</span>
                    <span style={{ fontSize: "0.75rem", color: "#4a6844", fontWeight: 600 }}>權威說明模式</span>
                  </div>
                )}
                {/* Sub-type tabs */}
                <div style={{ display: "flex", gap: "6px", marginBottom: "16px", flexWrap: "wrap" }}>
                  {subs.map((s) => {
                    const isActive = s.id === (selectedSubType ?? subs[0].id);
                    return (
                      <button
                        key={s.id}
                        onClick={() => { setSelectedSubType(s.id); setSubEditing(false); }}
                        style={{
                          padding: "6px 12px", borderRadius: "20px",
                          border: `1.5px solid ${selectedColor}`,
                          background: isActive ? selectedColor : "transparent",
                          color: isActive ? "#2a2018" : "#7a6a60",
                          fontSize: "0.82rem", fontWeight: isActive ? 700 : 400,
                          cursor: "pointer", fontFamily: "inherit", transition: "all 0.18s",
                        }}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
                {/* Sub-type description */}
                {subEditing ? (
                  <div>
                    <textarea
                      value={subEditText}
                      onChange={(e) => setSubEditText(e.target.value)}
                      rows={5}
                      style={{
                        width: "100%", padding: "12px",
                        border: `1.5px solid ${selectedColor}`, borderRadius: "10px",
                        fontSize: "0.9rem", color: "#4a3f38", lineHeight: "1.7",
                        resize: "vertical", outline: "none", fontFamily: "inherit",
                        background: "#fafaf8", boxSizing: "border-box",
                      }}
                    />
                    <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                      <button onClick={() => { saveSubDesc(activeSub.id, subEditText); setSubEditing(false); }} style={{ flex: 1, padding: "10px", background: selectedColor, color: "#3a2f28", border: "none", borderRadius: "8px", fontSize: "0.9rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>✓ 儲存</button>
                      <button onClick={() => setSubEditing(false)} style={{ padding: "10px 16px", background: "#f0ede8", color: "#6a5a50", border: "none", borderRadius: "8px", fontSize: "0.9rem", cursor: "pointer", fontFamily: "inherit" }}>取消</button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {subDesc ? (
                      <p style={{ fontSize: "0.92rem", color: "#5a4a40", lineHeight: "1.8", margin: "0 0 16px", whiteSpace: "pre-wrap" }}>{subDesc}</p>
                    ) : (
                      <div style={{ padding: "20px", background: "#fafaf8", borderRadius: "10px", border: "1.5px dashed #d8d0c8", marginBottom: "16px", textAlign: "center" }}>
                        <p style={{ margin: 0, color: "#b0a098", fontSize: "0.88rem" }}>尚無說明，點擊下方按鈕新增</p>
                      </div>
                    )}
                    {!useAuthority && (
                      <button onClick={() => { setSubEditText(subDesc); setSubEditing(true); }} style={{ padding: "9px 18px", background: "transparent", color: "#8a7a72", border: "1.5px solid #d0c8c0", borderRadius: "8px", fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: "6px" }}>
                        ✏️ 編輯說明
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })() : (
          /* ── 一般項目（無子分類）── */
          editing ? (
            <div>
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={5}
                style={{
                  width: "100%", padding: "12px",
                  border: `1.5px solid ${selectedColor}`, borderRadius: "10px",
                  fontSize: "0.9rem", color: "#4a3f38", lineHeight: "1.7",
                  resize: "vertical", outline: "none", fontFamily: "inherit",
                  background: "#fafaf8", boxSizing: "border-box",
                }}
              />
              <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <button onClick={handleSave} style={{ flex: 1, padding: "10px", background: selectedColor, color: "#3a2f28", border: "none", borderRadius: "8px", fontSize: "0.9rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>✓ 儲存</button>
                <button onClick={() => setEditing(false)} style={{ padding: "10px 16px", background: "#f0ede8", color: "#6a5a50", border: "none", borderRadius: "8px", fontSize: "0.9rem", cursor: "pointer", fontFamily: "inherit" }}>取消</button>
              </div>
            </div>
          ) : (
            <div>
              {useAuthority && (
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "10px", padding: "6px 10px", background: "#f0f7ec", borderRadius: "8px", border: "1px solid #c8dcc0" }}>
                  <span style={{ fontSize: "14px" }}>💪</span>
                  <span style={{ fontSize: "0.75rem", color: "#4a6844", fontWeight: 600 }}>權威說明模式</span>
                </div>
              )}
              <p style={{ fontSize: "0.92rem", color: "#5a4a40", lineHeight: "1.8", margin: "0 0 18px", whiteSpace: "pre-wrap" }}>
                {activeDescriptions[selected.id]}
              </p>
              {!useAuthority && (
                <button onClick={handleEdit} style={{ padding: "9px 18px", background: "transparent", color: "#8a7a72", border: "1.5px solid #d0c8c0", borderRadius: "8px", fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: "6px" }}>
                  ✏️ 編輯說明
                </button>
              )}
            </div>
          ))}

          {/* 保障數值列表 */}
          {getDisplayLines(selected.id).length > 0 && (
            <div style={{ marginTop: "16px", paddingTop: "14px", borderTop: "1px dashed #e5ddd4" }}>
              <p style={{ margin: "0 0 8px", fontSize: "0.72rem", color: "#9a8a80", fontWeight: 600, letterSpacing: "0.05em" }}>保障數值</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {getDisplayLines(selected.id).map((v, idx) => (
                  <span key={idx} style={{
                    padding: "4px 10px", borderRadius: "20px",
                    background: `${selectedColor}33`, border: `1.5px solid ${selectedColor}`,
                    fontSize: "0.78rem", color: "#4a3020", fontWeight: 600,
                  }}>{v}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div style={{ background: "rgba(255,255,255,0.5)", borderRadius: "16px", padding: isMobile ? "28px 20px" : "40px 28px", textAlign: "center", border: "2px dashed #d8cfc8" }}>
          <div style={{ fontSize: "44px", marginBottom: "12px" }}>☝️</div>
          <p style={{ color: "#9a8a80", fontSize: "0.93rem", margin: 0, lineHeight: "1.7" }}>
            點擊{isMobile ? "上方" : "左側"}圓餅圖<br />中的保險類型<br />查看詳細說明
          </p>
        </div>
      )}

      {/* Legend */}
      <div style={{ marginTop: "20px" }}>
        <p style={{ fontSize: "0.75rem", color: "#9a8a80", marginBottom: "8px", fontWeight: 600, letterSpacing: "0.05em" }}>所有類型</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>
          {[...insuranceData, centerItem].map((item) => {
            const legendColor = getItemColor(item);
            return (
            <div key={item.id} onClick={() => handleSelect(item)} style={{
              display: "flex", alignItems: "center", gap: "5px",
              padding: "4px 9px", borderRadius: "20px",
              background: selected?.id === item.id ? legendColor : "rgba(255,255,255,0.8)",
              border: `1.5px solid ${legendColor}`,
              cursor: "pointer", fontSize: "0.8rem", color: "#4a3f38",
              fontWeight: selected?.id === item.id ? 700 : 400, transition: "all 0.2s",
            }}>
              <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: legendColor, border: "1px solid rgba(0,0,0,0.1)", flexShrink: 0 }} />
              {item.name}
            </div>
            );
          })}
        </div>
      </div>
    </div>
    </div>
  );

  // ---------- Header 按鈕群組 ----------
  const leftButtonGroup = (
    <div style={{
      display: "flex",
      flexDirection: isMobile ? "column" : "row",
      gap: isMobile ? "6px" : "8px",
      alignItems: isMobile ? "stretch" : "center",
    }}>
      <button
        onClick={() => setUseAuthority((v) => !v)}
        title={useAuthority ? "切換回自訂說明" : "載入權威重點整理"}
        style={{
          display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center",
          gap: "6px", padding: isMobile ? "6px 10px" : "8px 13px", borderRadius: "20px",
          border: useAuthority ? "1.5px solid #3a5634" : "1.5px solid #b0a090",
          background: useAuthority ? "#4a6844" : "rgba(255,255,255,0.85)",
          color: useAuthority ? "white" : "#5a4a3a",
          cursor: "pointer", transition: "all 0.22s",
          fontSize: "17px", lineHeight: 1,
          boxShadow: useAuthority ? "0 2px 10px rgba(74,104,68,0.25)" : "0 1px 4px rgba(0,0,0,0.08)",
        }}
      >
        <span style={{ fontSize: "17px" }}>💪</span>
        <span style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
          {useAuthority ? "權威 ON" : "權威說明"}
        </span>
      </button>

      <button
        onClick={openCoverageModal}
        title="輸入各類型保障數值"
        style={{
          display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center",
          gap: "6px", padding: isMobile ? "6px 10px" : "8px 13px", borderRadius: "20px",
          border: hasCoverageData ? "1.5px solid #8a6a2a" : "1.5px solid #b0a090",
          background: hasCoverageData ? "#c99a3a" : "rgba(255,255,255,0.85)",
          color: hasCoverageData ? "white" : "#5a4a3a",
          cursor: "pointer", transition: "all 0.22s",
          fontSize: "17px", lineHeight: 1,
          boxShadow: hasCoverageData ? "0 2px 10px rgba(201,154,58,0.28)" : "0 1px 4px rgba(0,0,0,0.08)",
        }}
      >
        <span style={{ fontSize: "17px" }}>💰</span>
        <span style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
          保障數值
        </span>
      </button>

      <button
        onClick={() => setShowChartSettingsModal(true)}
        title="調整圖形顏色與填色比率"
        style={{
          display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center",
          gap: "6px", padding: isMobile ? "6px 10px" : "8px 13px", borderRadius: "20px",
          border: "1.5px solid #b0a090",
          background: "rgba(255,255,255,0.85)",
          color: "#5a4a3a",
          cursor: "pointer", transition: "all 0.22s",
          fontSize: "17px", lineHeight: 1,
          boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
        }}
      >
        <span style={{ fontSize: "17px" }}>🎨</span>
        <span style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
          圖形設定
        </span>
      </button>
    </div>
  );

  // 四個按鈕功能（列印、存檔/讀取、尺寸調整、電腦/手機切換）統一用 2 個一排的網格排列，
  // 電腦版與手機版共用同一份排版；同時考慮未來摺疊手機展開後畫面變大，仍可自由切換顯示模式
  // 電腦版，或寬度 ≥ 768px 的平板（即使是手機版排版）：右側按鈕排成一排
  const rightButtonsOneRow = !isMobile || windowWidth >= 768;
  const rightButtonGroup = (
    // 窄手機：2 欄網格（節省寬度）；電腦／平板：全部排成一排（清出下方留白給圓餅圖）
    <div style={!rightButtonsOneRow
      ? { display: "grid", gridTemplateColumns: "repeat(2, 44px)", gap: "8px" }
      : { display: "flex", flexDirection: "row", alignItems: "center", gap: "8px", flexShrink: 0 }}>
      <input
        ref={loadFileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleLoadFileChosen}
        style={{ display: "none" }}
      />

      {/* 輸出 PDF */}
      <button
        onClick={handleExportPDF}
        title="輸出保障數值 PDF"
        style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          width: "44px", height: "44px", borderRadius: "10px", border: "none",
          background: "#ede8e2", color: "#7a6a60",
          cursor: "pointer", transition: "all 0.2s", flexShrink: 0,
        }}
        onMouseEnter={e => { e.currentTarget.style.background = "#e2dbd2"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "#ede8e2"; }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
      </button>

      {/* 保障數值 本機存檔／讀取 */}
      <div style={{
        width: "44px", height: "44px", borderRadius: "10px",
        background: "#ede8e2", overflow: "hidden",
        display: "flex", flexDirection: "column", flexShrink: 0,
      }}>
        <button
          onClick={handleCoverageSave}
          title="存檔（選擇存放位置）"
          style={{
            flex: 1, width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            background: coverageFlash === "saved" ? "rgba(74,104,68,0.18)" : "transparent",
            border: "none", borderBottom: "1px solid rgba(0,0,0,0.09)",
            cursor: "pointer", color: coverageFlash === "saved" ? "#3a5634" : "#4a3f38",
            transition: "background 0.15s, color 0.15s",
          }}
          onMouseEnter={e => { if (!coverageFlash) e.currentTarget.style.background = "rgba(0,0,0,0.06)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = coverageFlash === "saved" ? "rgba(74,104,68,0.18)" : "transparent"; }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
            <polyline points="17 21 17 13 7 13 7 21" />
            <polyline points="7 3 7 8 15 8" />
          </svg>
        </button>
        <button
          onClick={handleCoverageLoad}
          title="讀取存檔（選擇檔案）"
          style={{
            flex: 1, width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            background: coverageFlash === "loaded" ? "rgba(74,104,68,0.18)" : "transparent",
            border: "none",
            cursor: "pointer", color: coverageFlash === "loaded" ? "#3a5634" : "#4a3f38",
            transition: "background 0.15s, color 0.15s",
          }}
          onMouseEnter={e => { if (!coverageFlash) e.currentTarget.style.background = "rgba(0,0,0,0.06)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = coverageFlash === "loaded" ? "rgba(74,104,68,0.18)" : "transparent"; }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      </div>

      {/* 上一步／下一步（復原／重做） */}
      <div style={{
        gridColumn: !rightButtonsOneRow ? "1 / span 2" : "auto",
        width: !rightButtonsOneRow ? "100%" : "88px", height: !rightButtonsOneRow ? "40px" : "44px", borderRadius: "10px",
        background: "#ede8e2", overflow: "hidden",
        display: "flex", flexDirection: "row", flexShrink: 0,
      }}>
        <button
          onClick={handleHistoryUndo}
          disabled={!canUndoHistory}
          title="上一步"
          style={{
            flex: 1, height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            background: "transparent", border: "none",
            borderRight: "1px solid rgba(0,0,0,0.09)",
            cursor: canUndoHistory ? "pointer" : "not-allowed",
            color: canUndoHistory ? "#4a3f38" : "#c0b0a0",
            transition: "background 0.15s",
          }}
          onMouseEnter={e => { if (canUndoHistory) e.currentTarget.style.background = "rgba(0,0,0,0.06)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
          </svg>
        </button>
        <button
          onClick={handleHistoryRedo}
          disabled={!canRedoHistory}
          title="下一步"
          style={{
            flex: 1, height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            background: "transparent", border: "none",
            cursor: canRedoHistory ? "pointer" : "not-allowed",
            color: canRedoHistory ? "#4a3f38" : "#c0b0a0",
            transition: "background 0.15s",
          }}
          onMouseEnter={e => { if (canRedoHistory) e.currentTarget.style.background = "rgba(0,0,0,0.06)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 14 5-5-5-5" />
            <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
          </svg>
        </button>
      </div>

      {/* 圖表尺寸調整 */}
      <div style={{
        width: "44px", height: "44px", borderRadius: "10px",
        background: "#ede8e2", overflow: "hidden",
        display: "flex", flexDirection: "column", flexShrink: 0,
      }}>
        <button
          onClick={scaleUp}
          title="放大"
          disabled={chartScale >= 1.5}
          style={{
            flex: 1, width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            background: "transparent", border: "none",
            borderBottom: "1px solid rgba(0,0,0,0.09)",
            cursor: chartScale < 1.5 ? "pointer" : "not-allowed",
            color: chartScale < 1.5 ? "#4a3f38" : "#c0b0a0",
            transition: "background 0.15s",
          }}
          onMouseEnter={e => { if (chartScale < 1.5) e.currentTarget.style.background = "rgba(0,0,0,0.06)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
        <button
          onClick={scaleDown}
          title="縮小"
          disabled={chartScale <= 0.7}
          style={{
            flex: 1, width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            background: "transparent", border: "none",
            cursor: chartScale > 0.7 ? "pointer" : "not-allowed",
            color: chartScale > 0.7 ? "#4a3f38" : "#c0b0a0",
            transition: "background 0.15s",
          }}
          onMouseEnter={e => { if (chartScale > 0.7) e.currentTarget.style.background = "rgba(0,0,0,0.06)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>

      {/* 電腦／手機 顯示切換 — 手機上「電腦版」預設鎖住（顏色較淺、按了沒作用）；
          偵測到摺疊機展開成大螢幕時自動解鎖，恢復正常按鈕 */}
      <div style={{
        width: "44px", height: "44px", borderRadius: "10px",
        overflow: "hidden", display: "flex", flexDirection: "column", flexShrink: 0,
      }}>
        <button
          onClick={() => { if (!lockDesktopButton) setViewMode("desktop"); }}
          disabled={lockDesktopButton}
          title={lockDesktopButton ? "手機畫面較小，暫不支援電腦版（摺疊機展開後會自動解鎖）" : "電腦版"}
          style={{
            flex: 1, width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            border: "none", borderBottom: "1px solid rgba(0,0,0,0.12)",
            background: lockDesktopButton ? "#e5e0d8" : (viewMode === "desktop" ? "#4a3f38" : "#ede8e2"),
            color: lockDesktopButton ? "#b8ada0" : (viewMode === "desktop" ? "white" : "#7a6a60"),
            cursor: lockDesktopButton ? "not-allowed" : "pointer",
            transition: "all 0.2s",
          }}
        >
          <IconDesktop size={15} />
        </button>
        <button
          onClick={() => setViewMode("mobile")}
          title="手機版"
          style={{
            flex: 1, width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            border: "none",
            background: viewMode === "mobile" ? "#4a3f38" : "#ede8e2",
            color: viewMode === "mobile" ? "white" : "#7a6a60",
            cursor: "pointer", transition: "all 0.2s",
          }}
        >
          <IconMobile size={15} />
        </button>
      </div>
    </div>
  );

  // ---------- 頁面切換按鈕（標題下方，左右各一） ----------
  // 視窗寬度不夠放「圓餅圖＋說明欄」左右並排時（約 900px 以下），改為上下排列
  const typeStacked = isMobile || windowWidth < Math.round(900 * chartScale);
  const pageTabs = (
    <div style={{ display: "flex", justifyContent: "center", gap: "10px" }}>
      {[
        { key: "type", label: "類型說明", icon: "📖" },
        { key: "coverage", label: "保障說明", icon: "🛡️" },
      ].map((t) => {
        const active = pageMode === t.key;
        return (
          <button
            key={t.key}
            onClick={() => setPageMode(t.key)}
            style={{
              display: "flex", alignItems: "center", gap: "6px",
              padding: isMobile ? "7px 16px" : "8px 22px",
              borderRadius: "22px",
              border: active ? "2px solid #4a3f38" : "2px solid #d8cfc6",
              background: active ? "#4a3f38" : "rgba(255,255,255,0.85)",
              color: active ? "white" : "#5a4a40",
              fontSize: isMobile ? "0.82rem" : "0.88rem", fontWeight: 700,
              cursor: "pointer", fontFamily: "inherit",
              boxShadow: active ? "0 3px 10px rgba(74,63,56,0.25)" : "none",
              transition: "all 0.18s",
            }}
          >
            <span>{t.icon}</span>{t.label}
          </button>
        );
      })}
    </div>
  );

  // ---------- Render ----------
  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #faf7f3 0%, #f4ede4 50%, #ede6dd 100%)",
      fontFamily: "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif",
      display: "flex", flexDirection: "column", alignItems: "center",
      position: "relative", overflow: "hidden",
    }}>

      {/* ── 背景裝飾層 ── */}
      {/* 光暈球：右上角玫瑰色 */}
      <div style={{ position:"fixed", top:"-180px", right:"-180px", width:"520px", height:"520px",
        borderRadius:"50%", background:"radial-gradient(circle, rgba(201,169,164,0.18) 0%, transparent 70%)",
        pointerEvents:"none", zIndex:0 }} />
      {/* 光暈球：左下角鼠尾草綠 */}
      <div style={{ position:"fixed", bottom:"-200px", left:"-160px", width:"560px", height:"560px",
        borderRadius:"50%", background:"radial-gradient(circle, rgba(164,196,168,0.16) 0%, transparent 70%)",
        pointerEvents:"none", zIndex:0 }} />
      {/* 光暈球：左上角淡藍 */}
      <div style={{ position:"fixed", top:"40%", left:"-220px", width:"440px", height:"440px",
        borderRadius:"50%", background:"radial-gradient(circle, rgba(164,181,201,0.12) 0%, transparent 70%)",
        pointerEvents:"none", zIndex:0 }} />
      {/* 光暈球：右下角薰衣草 */}
      <div style={{ position:"fixed", bottom:"5%", right:"-180px", width:"420px", height:"420px",
        borderRadius:"50%", background:"radial-gradient(circle, rgba(180,164,201,0.11) 0%, transparent 70%)",
        pointerEvents:"none", zIndex:0 }} />
      {/* 點陣圖案 SVG */}
      <svg style={{ position:"fixed", inset:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:0, opacity:0.35 }}
        xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1.2" fill="#c8b8a8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dots)" />
      </svg>
      {/* 右側細線裝飾弧 */}
      <svg style={{ position:"fixed", top:"10%", right:0, width:"180px", height:"420px", pointerEvents:"none", zIndex:0, opacity:0.18 }}
        viewBox="0 0 180 420" xmlns="http://www.w3.org/2000/svg">
        <path d="M 180 0 Q 20 210 180 420" fill="none" stroke="#a09080" strokeWidth="1"/>
        <path d="M 180 40 Q 50 210 180 380" fill="none" stroke="#a09080" strokeWidth="0.6"/>
        <path d="M 180 80 Q 80 210 180 340" fill="none" stroke="#a09080" strokeWidth="0.4"/>
      </svg>
      {/* 左側細線裝飾弧 */}
      <svg style={{ position:"fixed", top:"10%", left:0, width:"180px", height:"420px", pointerEvents:"none", zIndex:0, opacity:0.18 }}
        viewBox="0 0 180 420" xmlns="http://www.w3.org/2000/svg">
        <path d="M 0 0 Q 160 210 0 420" fill="none" stroke="#a09080" strokeWidth="1"/>
        <path d="M 0 40 Q 130 210 0 380" fill="none" stroke="#a09080" strokeWidth="0.6"/>
        <path d="M 0 80 Q 100 210 0 340" fill="none" stroke="#a09080" strokeWidth="0.4"/>
      </svg>

      {/* Header */}
      <div style={{
        width: "100%", boxSizing: "border-box",
        background: "rgba(255,255,255,0.72)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(180,160,140,0.15)",
        boxShadow: "0 1px 24px rgba(160,130,100,0.07)",
        padding: isMobile ? "10px 12px" : "16px 24px",
        display: "flex", flexDirection: "column",
        gap: isMobile ? "10px" : "14px",
        position: "relative", zIndex: 10,
      }}>
        {isMobile ? (
          // 手機版：標題兩字一排、直式堆疊，直接放在左右按鈕群組中間，
          // 不用另外空出一整行，畫面空間更省
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", gap: "8px" }}>
            {leftButtonGroup}
            <h1 style={{
              margin: 0, flexShrink: 0, textAlign: "center",
              fontSize: "0.95rem", fontWeight: 700, color: "#4a3f38",
              letterSpacing: "0.05em", lineHeight: "1.3",
            }}>
              保險<br />類型<br />總覽
            </h1>
            {rightButtonGroup}
          </div>
        ) : null}
        {isMobile && pageTabs}
        {isMobile ? null : (
          <>
            {/* 標題獨立一行放最上面，避免被下方按鈕群組擠壓重疊 */}
            <div style={{ textAlign: "center" }}>
              <h1 style={{ margin: 0, fontSize: "1.45rem", fontWeight: 700, color: "#4a3f38", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>
                保險類型總覽
              </h1>
              <p style={{ margin: "3px 0 0", fontSize: "0.82rem", color: "#8a7a72" }}>點擊各區塊查看說明</p>
              <div style={{ marginTop: "10px" }}>{pageTabs}</div>
            </div>

            {/* 按鈕群組：標題下方一列，左右分靠 */}
            <div style={{ display: "flex", flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", width: "100%", gap: "8px" }}>
              {leftButtonGroup}
              {rightButtonGroup}
            </div>
          </>
        )}
      </div>

      {/* Main content — 圖表在上、說明在下，電腦版與手機版排版一致，
          讓保障數值文字框可以在圖表左右自由擺放，不會被說明區擋住 ── */}
      {pageMode === "type" ? (
        // 類型說明頁：圓餅圖在左、說明欄在右（手機版或視窗太窄時，改成上下排列，避免說明欄被擠成一條）
        <div style={{
          display: "flex", flexDirection: typeStacked ? "column" : "row",
          alignItems: typeStacked ? "center" : "flex-start",
          gap: isMobile ? "24px" : `${Math.round(32 * chartScale)}px`,
          padding: isMobile ? "24px 16px" : `36px ${Math.round(28 * chartScale)}px`,
          width: "100%",
          maxWidth: isMobile ? `${Math.round(600 * chartScale)}px` : `${Math.round(1180 * chartScale)}px`,
          boxSizing: "border-box", margin: "0 auto",
        }}>
          <div style={{ flexShrink: 0, position: typeStacked ? "static" : "sticky", top: "16px" }}>{chart}</div>
          <div style={{ flex: typeStacked ? "none" : 1, minWidth: 0, width: typeStacked ? "100%" : "auto" }}>{detailPanel}</div>
        </div>
      ) : (
        // 保障說明頁：圓餅圖＋保障數值文字框，下方不放說明欄，空間留給文字框
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          padding: isMobile ? "28px 16px" : `36px ${Math.round(28 * chartScale)}px`,
          width: "100%",
          maxWidth: isMobile ? `${Math.round(600 * chartScale)}px` : `${Math.round(920 * chartScale)}px`,
          boxSizing: "border-box", margin: "0 auto",
        }}>
          {chart}
        </div>
      )}

      {/* ── 保障數值設定 Modal ── */}
      {showCoverageModal && (
        <div
          onMouseDown={(e) => { backdropPressRef.current = e.target === e.currentTarget; }}
          onTouchStart={(e) => { backdropPressRef.current = e.target === e.currentTarget; }}
          onClick={(e) => {
            if (backdropPressRef.current && e.target === e.currentTarget && !rowDragRef.current && !groupDragRef.current) {
              closeCoverageModal();
            }
            backdropPressRef.current = false;
          }}
          style={{
            position: "fixed", inset: 0, zIndex: 200,
            background: "rgba(40,32,26,0.55)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "24px", boxSizing: "border-box",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white", borderRadius: "18px",
              width: "100%", maxWidth: "460px", maxHeight: "82vh",
              display: "flex", flexDirection: "column",
              boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            {/* Modal header */}
            <div style={{
              padding: "18px 22px", borderBottom: "1px solid #ece4dc",
              display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "19px" }}>💰</span>
                <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#3a2f28" }}>保障數值設定</h3>
              </div>
              <button
                onClick={closeCoverageModal}
                title="關閉"
                style={{
                  width: "30px", height: "30px", borderRadius: "8px", border: "none",
                  background: "#f0ede8", color: "#8a7a72", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Modal body — scrollable list */}
            <div style={{ padding: "16px 22px", overflowY: "auto", flex: 1 }}>
              {draftRestored && (
                <div style={{
                  display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap",
                  margin: "0 0 12px", padding: "9px 12px", borderRadius: "10px",
                  background: "#eef4ea", border: "1px solid #c8dcc0",
                  fontSize: "0.78rem", color: "#3a5634", fontWeight: 600,
                }}>
                  <span style={{ flex: 1, minWidth: "160px" }}>💾 已還原上次尚未按「完成」的輸入內容</span>
                  <button
                    onClick={discardDraft}
                    style={{
                      padding: "4px 10px", borderRadius: "8px", border: "1px solid #c8b8a8",
                      background: "white", color: "#8a5a40", fontSize: "0.72rem", fontWeight: 600,
                      cursor: "pointer", fontFamily: "inherit",
                    }}
                  >
                    捨棄暫存
                  </button>
                </div>
              )}
              <p style={{ margin: "0 0 12px", fontSize: "0.78rem", color: "#9a8a80" }}>
                輸入內容會自動暫存，視窗不小心關掉或重新整理網頁都不會遺失，按「完成」才會套用到圖表。
                每個類型可依保險公司分組，各自新增多列數值（例如「300萬」或「日額2,000」）。按住每列左邊的 ⋮⋮ 把手可上下拖曳調整順序，也能拖到同類型的其他保險公司。已分好行的文字可直接貼上再按「一鍵分行」。
              </p>

              {/* 顯示方式：分開（依保險公司列出）／整合（合併成一份清單） */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#6a5a50" }}>圖表顯示方式：</span>
                <div style={{ display: "flex", background: "#f0ede8", borderRadius: "20px", padding: "3px" }}>
                  {[
                    { key: "separate", label: "依保險公司分開" },
                    { key: "merged", label: "整合檢視" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setCoverageViewMode(opt.key)}
                      style={{
                        padding: "5px 12px", borderRadius: "16px", border: "none",
                        background: coverageViewMode === opt.key ? "#4a3f38" : "transparent",
                        color: coverageViewMode === opt.key ? "white" : "#6a5a50",
                        fontSize: "0.74rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {[
                ...insuranceData,
                centerItem, // 豁免保單 — 顯示在圓餅圖中央「豁免保單」標題下方
                ...customTypesDraft.map((c) => ({ id: c.id, name: c.name, icon: "📝", color: CUSTOM_COLOR, isCustom: true })),
              ].map((item) => {
                const groups = getDraftGroups(item.id);
                const filledCount = groups.reduce((n, g) => n + g.rows.filter((v) => v.trim() !== "").length, 0);
                const isCollapsed = !!collapsedItems[item.id];
                const modalColor = getItemColor(item);
                return (
                  <div key={item.id} style={{ marginBottom: "12px", border: "1px solid #ece4dc", borderRadius: "12px", overflow: "hidden" }}>
                    {/* Item header — click to expand/collapse */}
                    <div
                      onClick={() => toggleCollapse(item.id)}
                      style={{
                        display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px",
                        cursor: "pointer", background: "#faf8f5", userSelect: "none",
                      }}
                    >
                      <div style={{
                        width: "30px", height: "30px", borderRadius: "8px", flexShrink: 0,
                        background: modalColor, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px",
                      }}>{item.icon}</div>
                      {item.isCustom ? (
                        <input
                          type="text"
                          value={item.name}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateCustomTypeName(item.id, e.target.value)}
                          placeholder="自訂保障類型名稱（例如：長期看護、牙科）"
                          style={{
                            flex: 1, minWidth: 0, padding: "6px 10px", borderRadius: "8px",
                            border: "1.5px solid #d8cfc6", outline: "none", background: "white",
                            fontSize: "0.83rem", fontWeight: 600, color: "#3a2f28", fontFamily: "inherit", boxSizing: "border-box",
                          }}
                        />
                      ) : (
                        <span style={{ flex: 1, fontSize: "0.85rem", fontWeight: 600, color: "#4a3f38" }}>{item.name}</span>
                      )}
                      {item.isCustom && (
                        <button
                          onClick={(e) => { e.stopPropagation(); removeCustomType(item.id); }}
                          title="刪除這個自訂類型"
                          style={{
                            padding: "4px 8px", borderRadius: "8px", flexShrink: 0, border: "none",
                            background: "#f5e2de", color: "#a04030", cursor: "pointer",
                            fontSize: "0.7rem", fontWeight: 600, fontFamily: "inherit",
                          }}
                        >
                          刪除
                        </button>
                      )}
                      <span style={{ fontSize: "0.7rem", color: "#9a8a80", flexShrink: 0 }}>
                        {filledCount > 0
                          ? `已輸入 ${filledCount} 筆${groups.length > 1 ? `／${groups.length} 間保司` : ""}`
                          : "尚未輸入"}
                      </span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8a7a72" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                        style={{ transform: isCollapsed ? "rotate(-90deg)" : "rotate(0deg)", transition: "transform 0.18s", flexShrink: 0 }}>
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>

                    {/* 豁免保單：固定三行輸入，對應圓餅圖中央的三行顯示空間 */}
                    {!isCollapsed && item.id === "center" && (
                      <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: "8px" }}>
                        {(groups[0]?.rows || ["", "", ""]).slice(0, CENTER_MAX_LINES).map((val, idx) => (
                          <div key={idx} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{
                              width: "22px", height: "22px", borderRadius: "50%", flexShrink: 0,
                              background: modalColor, color: "#3a5634", fontSize: "0.72rem", fontWeight: 700,
                              display: "flex", alignItems: "center", justifyContent: "center",
                            }}>{idx + 1}</span>
                            <input
                              type="text"
                              value={val}
                              onChange={(e) => updateCoverageRow(item.id, 0, idx, e.target.value)}
                              style={{
                                flex: 1, minWidth: 0, padding: "8px 12px", borderRadius: "8px",
                                border: `1.5px solid ${modalColor}`, outline: "none",
                                fontSize: "0.85rem", color: "#3a2f28", fontFamily: "inherit", boxSizing: "border-box",
                              }}
                            />
                          </div>
                        ))}
                        <p style={{ margin: 0, fontSize: "0.7rem", color: "#9a8a80" }}>
                          顯示在圓餅圖中央，固定三行；每行盡量簡短（越下面的行空間越窄）。
                        </p>
                      </div>
                    )}

                    {/* 保險公司群組 — hidden when collapsed */}
                    {!isCollapsed && item.id !== "center" && (
                      <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: "10px" }}>
                        {groups.map((group, gi) => {
                          const isGroupDragging = groupDrag && groupDrag.itemId === item.id && groupDrag.gi === gi;
                          return (
                          <div
                            key={group.id}
                            data-cov-group="1"
                            data-item={item.id}
                            data-gi={gi}
                            style={{
                              border: `1px dashed ${modalColor}`, borderRadius: "10px", padding: "8px",
                              display: "flex", flexDirection: "column", gap: "6px",
                              background: isGroupDragging ? "#f3eee8" : "#fffdfb",
                              boxShadow: isGroupDragging ? "0 4px 14px rgba(0,0,0,0.15)" : "none",
                              transition: "background 0.12s",
                            }}
                          >
                            {/* 保險公司名稱 — 左側把手可上下拖曳整間保險公司 */}
                            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                              {groups.length > 1 && (
                                <div
                                  onMouseDown={handleGroupDragStart(item.id, gi)}
                                  onTouchStart={handleGroupDragStart(item.id, gi)}
                                  title="按住上下拖曳，調整保險公司順序"
                                  style={{
                                    width: "22px", height: "30px", flexShrink: 0, borderRadius: "6px",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    background: "rgba(0,0,0,0.05)",
                                    cursor: isGroupDragging ? "grabbing" : "grab", color: "#8a7a6a",
                                    touchAction: "none", userSelect: "none",
                                  }}
                                >
                                  <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
                                    <circle cx="3" cy="3" r="1.5" /><circle cx="9" cy="3" r="1.5" />
                                    <circle cx="3" cy="8" r="1.5" /><circle cx="9" cy="8" r="1.5" />
                                    <circle cx="3" cy="13" r="1.5" /><circle cx="9" cy="13" r="1.5" />
                                  </svg>
                                </div>
                              )}
                              <span style={{ fontSize: "0.72rem", color: "#9a8a80", fontWeight: 600, flexShrink: 0 }}>🏢</span>
                              <input
                                type="text"
                                value={group.company}
                                onChange={(e) => updateGroupCompany(item.id, gi, e.target.value)}
                                placeholder="保險公司名稱（可不填）"
                                style={{
                                  flex: 1, minWidth: 0, padding: "6px 10px", borderRadius: "8px",
                                  border: "1px solid #e0d6cc", outline: "none", background: "white",
                                  fontSize: "0.8rem", fontWeight: 600, color: "#3a2f28", fontFamily: "inherit", boxSizing: "border-box",
                                }}
                              />
                              {groups.length > 1 && (
                                <button
                                  onClick={() => removeCompanyGroup(item.id, gi)}
                                  title="移除這間保險公司（含底下所有數值）"
                                  style={{
                                    padding: "5px 9px", borderRadius: "8px", flexShrink: 0, border: "none",
                                    background: "#f5e2de", color: "#a04030", cursor: "pointer",
                                    fontSize: "0.7rem", fontWeight: 600, fontFamily: "inherit",
                                  }}
                                >
                                  移除保司
                                </button>
                              )}
                            </div>

                            {/* 數值列：左邊拖曳把手、右邊移除 */}
                            {group.rows.map((val, idx) => {
                              const isDragging = rowDrag && rowDrag.itemId === item.id && rowDrag.gi === gi && rowDrag.idx === idx;
                              return (
                                <div
                                  key={idx}
                                  data-cov-row="1"
                                  data-item={item.id}
                                  data-gi={gi}
                                  data-idx={idx}
                                  style={{
                                    display: "flex", gap: "6px", alignItems: "flex-start",
                                    borderRadius: "8px",
                                    background: isDragging ? "rgba(74,63,56,0.08)" : "transparent",
                                    boxShadow: isDragging ? "0 2px 10px rgba(0,0,0,0.12)" : "none",
                                    transition: "background 0.12s",
                                  }}
                                >
                                  <div
                                    onMouseDown={handleRowDragStart(item.id, gi, idx)}
                                    onTouchStart={handleRowDragStart(item.id, gi, idx)}
                                    title="按住上下拖曳，調整順序"
                                    style={{
                                      width: "22px", height: "34px", flexShrink: 0,
                                      display: "flex", alignItems: "center", justifyContent: "center",
                                      cursor: isDragging ? "grabbing" : "grab", color: "#b0a090",
                                      touchAction: "none", userSelect: "none",
                                    }}
                                  >
                                    <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
                                      <circle cx="3" cy="3" r="1.5" /><circle cx="9" cy="3" r="1.5" />
                                      <circle cx="3" cy="8" r="1.5" /><circle cx="9" cy="8" r="1.5" />
                                      <circle cx="3" cy="13" r="1.5" /><circle cx="9" cy="13" r="1.5" />
                                    </svg>
                                  </div>
                                  <textarea
                                    rows={1}
                                    value={val}
                                    onChange={(e) => updateCoverageRow(item.id, gi, idx, e.target.value)}
                                    placeholder={`保障數值 ${idx + 1}（可直接貼上多行文字）`}
                                    style={{
                                      flex: 1, minWidth: 0, padding: "8px 12px", borderRadius: "8px",
                                      border: `1.5px solid ${modalColor}`, outline: "none",
                                      fontSize: "0.85rem", color: "#3a2f28", fontFamily: "inherit",
                                      boxSizing: "border-box", resize: "vertical",
                                      maxHeight: "110px", overflowY: "auto", lineHeight: "1.5",
                                    }}
                                  />
                                  <button
                                    onClick={() => removeCoverageRow(item.id, gi, idx)}
                                    title="移除這一列"
                                    style={{
                                      width: "30px", height: "30px", borderRadius: "8px", flexShrink: 0, border: "none",
                                      background: "#f5e2de", color: "#a04030", cursor: "pointer",
                                      display: "flex", alignItems: "center", justifyContent: "center",
                                    }}
                                  >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                      <line x1="5" y1="12" x2="19" y2="12" />
                                    </svg>
                                  </button>
                                </div>
                              );
                            })}
                            <button
                              onClick={() => addCoverageRow(item.id, gi)}
                              style={{
                                alignSelf: "flex-start", marginLeft: "28px",
                                display: "flex", alignItems: "center", gap: "5px",
                                padding: "5px 11px", borderRadius: "20px", border: `1.5px dashed ${modalColor}`,
                                background: "transparent", color: "#5a4a3a", fontSize: "0.74rem", fontWeight: 600,
                                cursor: "pointer", fontFamily: "inherit",
                              }}
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                              </svg>
                              新增一列
                            </button>
                          </div>
                          );
                        })}

                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          <button
                            onClick={() => addCompanyGroup(item.id)}
                            style={{
                              display: "flex", alignItems: "center", gap: "5px",
                              padding: "6px 12px", borderRadius: "20px", border: "1.5px dashed #8a9ab0",
                              background: "transparent", color: "#4a5a70", fontSize: "0.76rem", fontWeight: 600,
                              cursor: "pointer", fontFamily: "inherit",
                            }}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                            新增保險公司
                          </button>
                          <button
                            onClick={() => splitRowsToLines(item.id)}
                            title="把貼上的多行文字自動拆成獨立的列"
                            style={{
                              display: "flex", alignItems: "center", gap: "5px",
                              padding: "6px 12px", borderRadius: "20px", border: "1.5px solid #8a9ab0",
                              background: "transparent", color: "#4a5a70", fontSize: "0.76rem", fontWeight: 600,
                              cursor: "pointer", fontFamily: "inherit",
                            }}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="3" y1="6" x2="15" y2="6" />
                              <line x1="3" y1="12" x2="11" y2="12" />
                              <line x1="3" y1="18" x2="13" y2="18" />
                            </svg>
                            一鍵分行
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}


              {/* 新增自訂保障類型 */}
              <button
                onClick={addCustomType}
                style={{
                  width: "100%", padding: "10px", borderRadius: "12px",
                  border: "1.5px dashed #b8afa6", background: "#faf8f5",
                  color: "#5a4a3a", fontSize: "0.8rem", fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                新增自訂保障類型
              </button>
            </div>

            {/* Modal footer */}
            <div style={{
              padding: "14px 22px", borderTop: "1px solid #ece4dc",
              display: "flex", gap: "10px", flexShrink: 0,
            }}>
              <button
                onClick={handleCoverageClear}
                style={{
                  padding: "10px 18px", borderRadius: "10px", border: "1.5px solid #d0c0b0",
                  background: "transparent", color: "#8a6a50", fontSize: "0.9rem", fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                清除
              </button>
              <button
                onClick={handleCoverageDone}
                style={{
                  flex: 1, padding: "10px 18px", borderRadius: "10px", border: "none",
                  background: "#4a3f38", color: "white", fontSize: "0.9rem", fontWeight: 700,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 圖形設定 Modal：調整每個項目的顏色與填色比率（保障買不足時可視覺化呈現） ── */}
      {showChartSettingsModal && (
        <div
          onClick={() => setShowChartSettingsModal(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 200,
            background: "rgba(40,32,26,0.55)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "24px", boxSizing: "border-box",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white", borderRadius: "18px",
              width: "100%", maxWidth: "480px", maxHeight: "82vh",
              display: "flex", flexDirection: "column",
              boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            {/* Modal header */}
            <div style={{
              padding: "18px 22px", borderBottom: "1px solid #ece4dc",
              display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "19px" }}>🎨</span>
                <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#3a2f28" }}>圖形設定</h3>
              </div>
              <button
                onClick={() => setShowChartSettingsModal(false)}
                title="關閉"
                style={{
                  width: "30px", height: "30px", borderRadius: "8px", border: "none",
                  background: "#f0ede8", color: "#8a7a72", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Modal body — scrollable list */}
            <div style={{ padding: "16px 22px", overflowY: "auto", flex: 1 }}>
              <p style={{ margin: "0 0 14px", fontSize: "0.78rem", color: "#9a8a80" }}>
                可自訂每個項目的顏色，並設定「填色比率」呈現保障是否買足——比如客戶保額只有一般水準的 10%，該區塊就只會填色 10%，其餘 90% 留白，一眼看出保障缺口。
              </p>
              {insuranceData.map((item) => {
                const itemColor = getItemColor(item);
                const ratioPct = Math.round(getItemRatio(item.id) * 100);
                const hasOverride = colorOverrides[item.id] || typeof fillRatios[item.id] === "number";
                return (
                  <div key={item.id} style={{ marginBottom: "14px", border: "1px solid #ece4dc", borderRadius: "12px", padding: "12px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                      <div style={{
                        width: "30px", height: "30px", borderRadius: "8px", flexShrink: 0,
                        background: itemColor, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px",
                      }}>{item.icon}</div>
                      <span style={{ flex: 1, fontSize: "0.85rem", fontWeight: 600, color: "#4a3f38" }}>{item.name}</span>
                      {hasOverride && (
                        <button
                          onClick={() => resetItemChartSettings(item.id)}
                          title="重設此項目為預設顏色與 100% 填色"
                          style={{
                            fontSize: "0.7rem", color: "#9a8a80", background: "transparent",
                            border: "1px solid #d8d0c8", borderRadius: "20px", padding: "3px 10px",
                            cursor: "pointer", fontFamily: "inherit", flexShrink: 0,
                          }}
                        >
                          重設
                        </button>
                      )}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                      <label style={{ fontSize: "0.76rem", color: "#8a7a72", width: "52px", flexShrink: 0 }}>顏色</label>
                      <input
                        type="color"
                        value={itemColor}
                        onChange={(e) => updateItemColor(item.id, e.target.value)}
                        style={{
                          width: "38px", height: "30px", padding: 0, border: "1.5px solid #ece4dc",
                          borderRadius: "6px", cursor: "pointer", background: "none", flexShrink: 0,
                        }}
                      />
                      <span style={{ fontSize: "0.74rem", color: "#9a8a80", fontFamily: "monospace" }}>{itemColor}</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <label style={{ fontSize: "0.76rem", color: "#8a7a72", width: "52px", flexShrink: 0 }}>填色比率</label>
                      <input
                        type="range"
                        min="0" max="100" step="1"
                        value={ratioPct}
                        onChange={(e) => updateItemRatio(item.id, Number(e.target.value) / 100)}
                        style={{ flex: 1, accentColor: itemColor, cursor: "pointer" }}
                      />
                      <input
                        type="number"
                        min="0" max="100" step="1"
                        value={ratioPct}
                        onChange={(e) => {
                          const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                          updateItemRatio(item.id, v / 100);
                        }}
                        style={{
                          width: "54px", padding: "5px 6px", borderRadius: "6px",
                          border: "1.5px solid #ece4dc", fontSize: "0.8rem", color: "#3a2f28",
                          fontFamily: "inherit", textAlign: "right", flexShrink: 0,
                        }}
                      />
                      <span style={{ fontSize: "0.78rem", color: "#8a7a72", flexShrink: 0 }}>%</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal footer */}
            <div style={{
              padding: "14px 22px", borderTop: "1px solid #ece4dc",
              display: "flex", gap: "10px", flexShrink: 0,
            }}>
              <button
                onClick={resetAllChartSettings}
                style={{
                  padding: "10px 18px", borderRadius: "10px", border: "1.5px solid #d0c0b0",
                  background: "transparent", color: "#8a6a50", fontSize: "0.9rem", fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                全部重設
              </button>
              <button
                onClick={() => setShowChartSettingsModal(false)}
                style={{
                  flex: 1, padding: "10px 18px", borderRadius: "10px", border: "none",
                  background: "#4a3f38", color: "white", fontSize: "0.9rem", fontWeight: 700,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 輸出 PDF 用列印版面 — 畫面上隱藏，僅在「列印／另存為 PDF」時顯示 */}
      <div className="print-summary">
        {/* 標題、日期、未設定項目放同一行，把版面留給圓餅圖 */}
        <div style={{ display: "flex", alignItems: "baseline", gap: "14px", flexWrap: "wrap", margin: "0 0 4px" }}>
          <h1 style={{ fontSize: "18px", margin: 0, color: "#2a2018", fontFamily: "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif" }}>
            保險保障數值總覽
          </h1>
          <span style={{ fontSize: "11px", color: "#6a5a50" }}>
            製表日期：{new Date().toLocaleDateString("zh-TW")}
          </span>
          {insuranceData.some((item) => getDisplayLines(item.id).length === 0) && (
            <span style={{ fontSize: "11px", color: "#a04030", fontWeight: 600, marginLeft: "auto" }}>
              尚未設定保障數值：
              {insuranceData
                .filter((item) => getDisplayLines(item.id).length === 0)
                .map((item) => item.name)
                .join("、")}
            </span>
          )}
        </div>

        {/* 圓餅圖＋文字框 — 列印時放大填滿整頁 */}
        <div className="print-chart-wrap" style={{ display: "flex", justifyContent: "center", margin: "0 0 18px" }}>
          {chartForPrint}
        </div>

        <div className="print-after-chart" />
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: "8px 10px", borderBottom: "2px solid #4a3f38", width: "30%" }}>保險類型</th>
              <th style={{ textAlign: "left", padding: "8px 10px", borderBottom: "2px solid #4a3f38" }}>保障數值</th>
            </tr>
          </thead>
          <tbody>
            {insuranceData.map((item) => {
              const values = getDisplayLines(item.id);
              return (
                <tr key={item.id}>
                  <td style={{ padding: "8px 10px", borderBottom: "1px solid #ddd3c8", fontWeight: 600 }}>{item.name}</td>
                  <td style={{ padding: "8px 10px", borderBottom: "1px solid #ddd3c8" }}>
                    {values.length > 0 ? values.join("、") : "-"}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td style={{ padding: "8px 10px", borderBottom: "1px solid #ddd3c8", fontWeight: 600 }}>{centerItem.name}</td>
              <td style={{ padding: "8px 10px", borderBottom: "1px solid #ddd3c8" }}>
                {getDisplayLines("center").length > 0 ? getDisplayLines("center").join("、") : "-"}
              </td>
            </tr>
            {customTypes.filter((c) => getDisplayLines(c.id).length > 0).map((c) => (
              <tr key={c.id}>
                <td style={{ padding: "8px 10px", borderBottom: "1px solid #ddd3c8", fontWeight: 600 }}>{c.name}（自訂）</td>
                <td style={{ padding: "8px 10px", borderBottom: "1px solid #ddd3c8" }}>{getDisplayLines(c.id).join("、")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .print-summary { display: none; }
        @media print {
          body * { visibility: hidden; }
          .print-summary, .print-summary * { visibility: visible; }
          @page { size: A4 landscape; margin: 8mm; }
          .print-summary {
            display: block !important;
            position: absolute; top: 0; left: 0; width: 100%;
            padding: 0; box-sizing: border-box;
            -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          /* 圓餅圖＋文字框放大到整頁：寬度填滿，高度不超過一頁（扣掉標題列） */
          .print-summary .print-chart {
            width: 100% !important; height: 180mm !important; max-height: 180mm;
            break-inside: avoid; page-break-inside: avoid;
          }
          .print-summary .print-chart-wrap { margin: 0 !important; }
          .print-summary .print-after-chart { break-before: page; page-break-before: always; }
          .print-summary table { break-inside: avoid; page-break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}
