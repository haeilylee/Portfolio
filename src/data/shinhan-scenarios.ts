/**
 * 신한투자증권 · 세 가지 시나리오 프로토타입 플레이어 데이터
 * 원본: Figma 프로토타입(계엄 2001:725 · 트럼프 2001:7185 · 금리 2001:4492), 쇼케이스 2001:11941, 스토리보드 2001:12861
 *
 * - 화면 이미지는 Figma에서 1.5배로 렌더링해 WebP로 줄인 것이다(public/images/shinhan-investment/scenarios/<노드 번호>.webp).
 * - 좌표는 전부 Figma 프레임 기준(가로 360) px. 탭 좌표는 Figma 핫스팟의 가운데다.
 * - 액팅(acts)은 Figma 프로토타입 연결을 그대로 따른다. 전환 시간·방식도 Figma 값(DISSOLVE·MOVE_IN·SMART_ANIMATE·SCROLL_TO).
 * - 자막(time·label·lines)은 스토리보드 단계별 '상황'을 요약한 것이다. 문구는 여기서 고친다.
 */

export type ScreenMeta = {
  /** 프레임 높이(가로는 360 고정). 780보다 길면 세로로 스크롤된다 */
  h: number;
  /** 스크롤해도 제자리에 있는 영역(Figma "Fix position when scrolling") [x, y, w, h] */
  fixed?: [number, number, number, number][];
};

export type Act =
  /** 기다리기(ms) */
  | ["wait", number]
  /** 탭 표시. 좌표는 지금 화면(오버레이가 열려 있으면 오버레이) 프레임 기준이고, 스크롤 위치는 알아서 뺀다 */
  | ["tap", number, number]
  /** 화면 이동. 전환: dissolve(크로스페이드) · instant(Figma "None"). 이동하면 스크롤은 맨 위로 */
  | ["go", string, ("dissolve" | "instant")?, number?]
  /** 지금 화면을 y까지 스크롤(ms) */
  | ["scroll", number, number?]
  /** 오버레이 열기. up: 아래에서 올라오는 바텀시트(MOVE_IN), fade: 전체 화면 디졸브 */
  | ["overlay", string, "up" | "fade", number?]
  /** 오버레이 닫기 */
  | ["close", number?]
  /** CHANGE_TO(컴포넌트 상태 바꾸기): 바뀐 상태 이미지를 그 자리에 얹는다 [이미지, x, y, w, h] */
  | ["swap", string, number, number, number, number]
  /** SMART_ANIMATE 바텀시트: 목적지 화면의 시트 영역(top부터 아래)이 아래에서 밀려 올라온 뒤 목적지 화면으로 바뀐다 */
  | ["sheet", string, number, number]
  /** 화면 끄기(취침) */
  | ["sleep", number?];

export type Step = {
  /** 자막 윗줄 시간(흐린 글씨) */
  time: string;
  /** 자막 윗줄 시간 옆 라벨 */
  label: string;
  /** 자막 두 줄 */
  lines: [string, string];
  /** 이 단계를 시작할 화면. 있으면 화면이 잠깐 꺼졌다가(시간 경과) 이 화면으로 켜진다. 없으면 앞 단계 화면에서 이어간다 */
  start?: string;
  acts: Act[];
};

export type CardLayer =
  /** 상자에 꽉 차게(cover) 넣는 이미지 */
  | { kind: "img"; src: string; x: number; y: number; w: number; h: number; r?: number }
  /** 상자 안에서 이미지 일부만 보이게 자른 카드(그림자 있음). img는 상자 대비 % (Figma 원본 값) */
  | { kind: "crop"; src: string; x: number; y: number; w: number; h: number; r?: number; img: { l: number; t: number; w: number; h: number } }
  /** 강조 형광 박스 */
  | { kind: "hl"; x: number; y: number; w: number; h: number };

export type Column = {
  key: string;
  /** 하단 바 왼쪽 작은 라벨(예: ➊ 긴급 이슈) */
  badge: string;
  /** 하단 바 왼쪽 큰 제목 */
  title: string;
  titleSize: number;
  titleTracking: number;
  /** 하단 바 사진 */
  photo: string;
  /** 하단 바 설명. **굵게**, 줄바꿈은 \n */
  desc: string;
  /** 하단 바 행 위치(Figma 쇼케이스 기준) */
  rowX: number;
  rowTop: number;
  /** 설명 아래 카드 창(위 여백·높이)과 그 안 레이어 */
  card: { mt: number; h: number; layers: CardLayer[] };
  steps: Step[];
};

export const SCENARIO_IMG_BASE = "/images/shinhan-investment/scenarios";

export const SCREENS: Record<string, ScreenMeta> = {
  // ── 계엄
  "726": { h: 2714 }, // 홈(계엄령)
  "1249": { h: 2038 }, // 인사이트
  "2399": { h: 780 }, // 뉴스 기사(외신 반응)
  "2408": { h: 780 }, // 원달러 환율
  "1259": { h: 779 }, // 바텀시트 시작(시트가 화면 밖)
  "1829": { h: 779 }, // 바텀시트(계엄령 이슈로 인한 하락)
  "1256": { h: 780 }, // 커뮤니티 홈
  "1250": { h: 780 }, // 잠금화면 알림
  "2411": { h: 1918 }, // 모닝 브리핑
  "2405": { h: 780 }, // 뉴스 기사(체포영장)
  "2402": { h: 780 }, // 금 투자 영상
  // ── 미국 대선
  "8638": { h: 2037, fixed: [[0, 0, 360, 46]] }, // D-30 인사이트(상태바 고정)
  "8625": { h: 779 }, // 대선 기사(AI 요약)
  "7186": { h: 2692 }, // D-20 홈
  "7625": { h: 779 }, // TV 토론 영상
  "7472": { h: 2037 }, // D-20 인사이트
  "7631": { h: 779 }, // 로보스탁
  "7634": { h: 2037 }, // D-10 인사이트
  "8467": { h: 780 }, // POLL&TALK
  "4278": { h: 20 }, // 라디오 선택 상태
  "7750": { h: 667 }, // 토론하기(오버레이)
  "8620": { h: 779 }, // 검색(추천 검색어)
  "7767": { h: 2068 }, // D-day 홈
  "8461": { h: 779 }, // 개표 기사
  "8116": { h: 2694 }, // 당선 후 홈
  "8506": { h: 2037 }, // 당선 후 인사이트
  "8611": { h: 779 }, // 트럼프발 위험에 대비
  "8608": { h: 779 }, // 정기 투자
  // ── 금리
  "4493": { h: 2497 }, // 01:00 홈
  "5005": { h: 780 }, // 잠금화면 알림(Global Daily)
  "5014": { h: 780 }, // 런처
  "5016": { h: 780 }, // 리포트 상세
  "5036": { h: 2395 }, // 홈
  "4917": { h: 2037 }, // 인사이트
  "4898": { h: 780 }, // 뉴스
  "4908": { h: 780 }, // 투자 콘텐츠
  "4846": { h: 570 }, // 하락 이유 바텀시트(오버레이)
  "4914": { h: 780 }, // 알림 신청(오버레이)
};

export const COLUMNS: Column[] = [
  {
    key: "martial-law",
    badge: "➊ 긴급 이슈",
    title: "비상 계엄",
    titleSize: 23.111,
    titleTracking: -0.4622,
    photo: "photo-1",
    desc: "환율 **폭등 상황을\n환테크 기회로 전환**하는 유저들",
    rowX: 19.5,
    rowTop: 981,
    card: {
      mt: 45,
      h: 71,
      layers: [
        { kind: "img", src: "card-1-bg", x: 29, y: 10, w: 181, h: 150, r: 6 },
        { kind: "crop", src: "card-1-hl", x: 25, y: 33, w: 196, h: 23.059, r: 6, img: { l: -43, t: -70.35, w: 184.31, h: 975.95 } },
        { kind: "hl", x: 151.82, y: 35.5, w: 66.871, h: 18.447 },
      ],
    },
    steps: [
      {
        time: "22:30",
        label: "계엄 속보 확인",
        lines: ["TV로 계엄 속보를 접하고,", "앱에서 실시간 뉴스 확인"],
        start: "726",
        acts: [
          ["wait", 1300],
          ["tap", 123, 121], // 인사이트 탭
          ["go", "1249", "dissolve", 300],
          ["wait", 1200],
          ["tap", 170, 265], // 실시간 뉴스
          ["go", "2399", "dissolve", 300],
          ["wait", 2600],
        ],
      },
      {
        time: "23:00",
        label: "환율 폭등, 증시 급락",
        lines: ["급등한 환율에 당황해,", "커뮤니티에서 매매 현황 확인"],
        start: "726",
        acts: [
          ["wait", 1100],
          ["tap", 254, 285], // 원/달러 카드
          ["go", "2408", "dissolve", 300],
          ["wait", 2000],
          ["tap", 336, 60], // 닫기
          ["go", "726", "dissolve", 300],
          ["wait", 500],
          ["scroll", 1138, 1700], // 실시간 랭킹
          ["wait", 500],
          ["tap", 180, 1413], // 삼성전자 이슈 한 줄
          ["go", "1259", "dissolve", 250],
          ["sheet", "1829", 218, 520],
          ["wait", 2200],
          ["tap", 180, 733], // 커뮤니티에서 확인하기
          ["go", "1256", "dissolve", 450],
          ["wait", 2400],
        ],
      },
      {
        time: "08:00",
        label: "기상 및 출근",
        lines: ["출근길, 모닝 브리핑 알림으로", "밤사이 뉴스와 증시 확인"],
        start: "1250",
        acts: [
          ["wait", 1500],
          ["tap", 198, 274], // 모닝 브리핑 알림
          ["go", "2411", "dissolve", 300],
          ["wait", 900],
          ["scroll", 560, 1500],
          ["wait", 600],
          ["tap", 126, 975], // 주요뉴스 기사
          ["go", "2405", "dissolve", 300],
          ["wait", 2600],
        ],
      },
      {
        time: "09:00",
        label: "국내장 시작",
        lines: ["급락한 증시를 확인하고,", "안전자산 금 투자 정보 탐색"],
        start: "726",
        acts: [
          ["wait", 1300],
          ["tap", 123, 121], // 인사이트 탭
          ["go", "1249", "dissolve", 300],
          ["wait", 600],
          ["scroll", 470, 1400],
          ["wait", 600],
          ["tap", 180, 883], // 금 투자 콘텐츠
          ["go", "2402", "dissolve", 300],
          ["wait", 2800],
        ],
      },
    ],
  },
  {
    key: "us-election",
    badge: "➋ 시즈널 이벤트",
    title: "미국 대선",
    titleSize: 23.111,
    titleTracking: -0.4622,
    photo: "photo-2",
    desc: "**대선 일정을 트래킹**하며, \n**해리스/트럼프 관련주**를 매매",
    rowX: 19.5,
    rowTop: 981,
    card: {
      mt: 48,
      h: 72,
      layers: [
        { kind: "img", src: "card-2-bg", x: 39, y: -21, w: 161, h: 99, r: 6 },
        { kind: "crop", src: "card-2-hl", x: 17, y: 20, w: 211, h: 19, r: 6, img: { l: -2.88, t: -122.13, w: 194.76, h: 426.21 } },
        { kind: "hl", x: 20, y: 23, w: 119, h: 14 },
      ],
    },
    steps: [
      {
        time: "D-30",
        label: "후보 정책 발표",
        lines: ["미국 대선 소식을 접하고,", "후보별 경제 정책 비교"],
        start: "8638",
        acts: [
          ["wait", 1300],
          ["tap", 170, 265], // 실시간 뉴스
          ["go", "8625", "dissolve", 300],
          ["wait", 2300],
          ["tap", 330, 65], // 닫기
          ["go", "8638", "dissolve", 300],
          ["wait", 600],
          ["tap", 180, 671], // 미국 대선 인사이트 바로가기(SCROLL_TO)
          ["scroll", 705, 700],
          ["wait", 2600],
        ],
      },
      {
        time: "D-20",
        label: "TV 토론",
        lines: ["트럼프 vs 해리스 TV 토론과", "AI·전문가 분석 확인"],
        start: "7186",
        acts: [
          ["wait", 1300],
          ["tap", 180, 453], // TV 토론 생중계 배너
          ["go", "7625", "dissolve", 400],
          ["wait", 2400],
          ["tap", 45, 40], // 뒤로
          ["go", "7186", "dissolve", 400],
          ["wait", 500],
          ["tap", 121, 121], // 인사이트 탭
          ["go", "7472", "instant"],
          ["wait", 600],
          ["scroll", 560, 1400],
          ["wait", 500],
          ["tap", 180, 857], // 로보스탁(AI 분석)
          ["go", "7631", "dissolve", 300],
          ["wait", 2400],
        ],
      },
      {
        time: "D-10",
        label: "여론조사 발표",
        lines: ["지지율 변화를 보며", "당선 예측 투표·토론 참여"],
        start: "7634",
        acts: [
          ["wait", 1300],
          ["tap", 180, 365], // POLL&TALK
          ["go", "8467", "dissolve", 300],
          ["wait", 1000],
          ["tap", 106, 234], // 트럼프에 투표
          ["swap", "4278", 96, 224, 20, 20],
          ["wait", 1000],
          ["tap", 329, 630], // 토론하기
          ["overlay", "7750", "up", 625],
          ["wait", 2200],
          ["tap", 331, 26], // 닫기
          ["close", 350],
          ["wait", 400],
          ["tap", 26, 68], // 뒤로
          ["go", "7634", "dissolve", 300],
          ["wait", 500],
          ["tap", 330, 72], // 검색
          ["go", "8620", "dissolve", 300],
          ["wait", 2200],
        ],
      },
      {
        time: "D-day",
        label: "투표 및 개표",
        lines: ["실시간 개표율을 확인하며", "보유 종목 이슈 체크"],
        start: "7767",
        acts: [
          ["wait", 1500],
          ["tap", 180, 453], // 개표율 배너
          ["go", "8461", "dissolve", 300],
          ["wait", 2400],
          ["tap", 45, 40], // 뒤로
          ["go", "7767", "dissolve", 300],
          ["wait", 500],
          ["scroll", 520, 1500], // 나의 주식 · 테슬라 이슈
          ["wait", 2200],
        ],
      },
      {
        time: "D+1",
        label: "당선 이후",
        lines: ["트럼프 2.0 시대에 맞춰", "중장기 투자 전략 세우기"],
        start: "8116",
        acts: [
          ["wait", 1500],
          ["tap", 121, 121], // 인사이트 탭
          ["go", "8506", "dissolve", 625],
          ["wait", 500],
          ["scroll", 450, 1300],
          ["wait", 500],
          ["tap", 180, 883], // 트럼프발 위험에 대비
          ["go", "8611", "dissolve", 625],
          ["wait", 2200],
          ["tap", 334, 70], // 닫기
          ["go", "8506", "dissolve", 625],
          ["wait", 400],
          ["scroll", 640, 1500],
          ["wait", 400],
          ["tap", 180, 1084], // 트럼프 관련주 정기투자
          ["go", "8608", "dissolve", 300],
          ["wait", 2400],
        ],
      },
    ],
  },
  {
    key: "fomc",
    badge: "➌ 사이클",
    title: "금리 발표 (FOMC)",
    titleSize: 20,
    titleTracking: -0.4,
    photo: "photo-3",
    desc: "커뮤니티 내 **자체 투표를 진행하며\n금리 인하에 대한 기대감** 고조",
    rowX: 18,
    rowTop: 976,
    card: {
      mt: 48,
      h: 72,
      layers: [
        { kind: "img", src: "card-3", x: 42, y: -9, w: 139, h: 96, r: 6 },
        { kind: "crop", src: "card-3", x: 33, y: 15, w: 179, h: 96, r: 6, img: { l: -7.32, t: -119.98, w: 203.11, h: 263.38 } },
        { kind: "hl", x: 42, y: 28, w: 85, h: 16 },
      ],
    },
    steps: [
      {
        time: "01:00",
        label: "취침",
        lines: ["금리 발표 이슈를 모르고,", "잔고 내역 확인 및 취침"],
        start: "4493",
        acts: [
          ["wait", 1700],
          ["scroll", 300, 1500], // 나의 주식(잔고)
          ["wait", 2000],
          ["sleep", 900],
          ["wait", 900],
        ],
      },
      {
        time: "06:00",
        label: "미국장 마감",
        lines: ["잠든 사이 발표된 금리 소식,", "기상 후 알림으로 확인"],
        start: "5005",
        acts: [
          ["wait", 1600],
          ["tap", 182, 469], // Global Daily 알림
          ["go", "5014", "dissolve", 300],
          ["wait", 800],
          ["go", "5016", "instant"],
          ["wait", 2600],
          ["tap", 180, 73], // 상단 → 홈
          ["go", "5036", "dissolve", 300],
          ["wait", 700],
        ],
      },
      {
        time: "08:00",
        label: "뉴스 확인",
        lines: ["출근길 뉴스를 보다가", "금리 발표 소식을 뒤늦게 확인"],
        acts: [
          ["wait", 500],
          ["tap", 121, 121], // 인사이트 탭
          ["go", "4917", "instant"],
          ["wait", 1000],
          ["tap", 170, 265], // 실시간 뉴스
          ["go", "4898", "instant"],
          ["wait", 2400],
          ["tap", 330, 67], // 닫기
          ["go", "4917", "instant"],
          ["wait", 400],
          ["scroll", 520, 1400],
          ["wait", 400],
          ["tap", 180, 947], // 금리 투자 콘텐츠
          ["go", "4908", "instant"],
          ["wait", 2400],
        ],
      },
      {
        time: "09:00",
        label: "국내장 확인",
        lines: ["급락한 잔고에 놀라,", "하락 이유 요약부터 확인"],
        start: "5036",
        acts: [
          ["wait", 1000],
          ["scroll", 260, 1200],
          ["wait", 600],
          ["tap", 180, 715], // 삼성전자 이슈 한 줄
          ["overlay", "4846", "up", 300],
          ["wait", 2800],
          ["tap", 328, 32], // 닫기
          ["close", 300],
          ["wait", 700],
        ],
      },
      {
        time: "22:30",
        label: "미국장 시작",
        lines: ["다음 금리 발표는 놓치지 않게", "관련 알림 신청"],
        start: "5036",
        acts: [
          ["wait", 900],
          ["scroll", 480, 1300],
          ["wait", 600],
          ["tap", 180, 918], // 알림 신청 배너
          ["overlay", "4914", "fade", 300],
          ["wait", 2800],
        ],
      },
    ],
  },
];
