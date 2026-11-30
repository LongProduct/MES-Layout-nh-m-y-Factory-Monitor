import {
  BagExecutionStatus,
  BagItem,
  Building,
  ChildBag,
  ConfigStatus,
  ExecutionMode,
  Floor,
  FloorLayout,
  Machine,
  ManufacturingOrder,
  PhysicalBench,
  PhysicalElement,
  PhysicalZone,
  ProductionLine,
  ProductionLineType,
  ProductionUnit,
  ProductionUnitType,
  Seat,
  Site,
  UnitPhysicalLayout,
  Workcenter,
  Worker,
} from '../types/mes';

/** Deterministic seeded PRNG (Mulberry32) */
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export const SEAT_NODE_SIZE = 44;

// ============================================================================
// 1. SITES (Exact: 3)
// ============================================================================
export const SITES: Site[] = [
  {
    id: 'site-svg-hcm',
    code: 'SITE_SVG_HCM',
    name: 'Nhà máy Chính SEVAGO Tân Phú',
    location: 'KCN Tân Bình, Q. Tân Phú, TP. Hồ Chí Minh',
    configStatus: 'ACTIVE',
  },
  {
    id: 'site-svg-bd',
    code: 'SITE_SVG_BD',
    name: 'Khu Công nghệ Trang sức SEVAGO VSIP',
    location: 'KCN VSIP II-A, Bắc Tân Uyên, Bình Dương',
    configStatus: 'ACTIVE',
  },
  {
    id: 'site-svg-hn',
    code: 'SITE_SVG_HN',
    name: 'Trung tâm Chế tác SEVAGO Long Biên',
    location: 'KCN Sài Đồng B, Long Biên, Hà Nội',
    configStatus: 'ACTIVE',
  },
];

// ============================================================================
// 2. UNIT SPECS (Exact: 12 Units, 36 Lines, 120 WCs, 600 Seats)
// Unit 1 (unit-ktct) uses exact CAD blueprint from attached floorplan (82 seats)
// ============================================================================
interface UnitSpec {
  id: string;
  code: string;
  name: string;
  type: ProductionUnitType;
  siteId: string;
  color: string;
  managers: string[];
  description: string;
  lineCount: number;
  inLineWcCount: number;
  standaloneWcCount: number;
  seatCount: number;
  lineNames: string[];
}

const UNIT_SPECS: UnitSpec[] = [
  // SITE 1: HCM -> 6 Units, 17 Lines, 61 WCs, 300 Seats
  {
    id: 'unit-ktct',
    code: 'PUnit_KTCT_01',
    name: 'Xưởng Kỹ Thuật Chế Tác (CAD LINE 1 & LINE 2)',
    type: 'PRODUCTION',
    siteId: 'site-svg-hcm',
    color: '#2563EB',
    managers: ['Nguyễn Hoàng Long', 'Trần Thị Mỹ Duyên'],
    description: 'Mặt bằng chuẩn bản vẽ LINE 1 & LINE 2 gồm các dãy bàn Laser, Setting, Filling, Polish, PUK, MM, STAMP và khu vực CST.',
    lineCount: 2,
    inLineWcCount: 7,
    standaloneWcCount: 2,
    seatCount: 82,
    lineNames: ['LINE 1', 'LINE 2'],
  },
  {
    id: 'unit-sx',
    code: 'PUnit_SX_02',
    name: 'Xưởng Sản Xuất',
    type: 'PRODUCTION',
    siteId: 'site-svg-hcm',
    color: '#1D4ED8',
    managers: ['Lê Minh Khôi', 'Phạm Quốc Hưng'],
    description: 'Xưởng sản xuất hàng loạt nhẫn cưới, dây chuyền Ý, lắc tay vàng 18K/24K.',
    lineCount: 5,
    inLineWcCount: 16,
    standaloneWcCount: 4,
    seatCount: 100,
    lineNames: [
      'Chuyền Nhẫn Cưới & Solitaire',
      'Chuyền Dây Chuyền Ý 18K',
      'Chuyền Lắc Tay & Vòng Kiềng',
      'Chuyền Bông Tai Thời Trang',
      'Chuyền Mặt Dây Chuyền Phong Thủy',
    ],
  },
  {
    id: 'unit-htj',
    code: 'PUnit_HTJ_03',
    name: 'Xưởng HTJ',
    type: 'PRODUCTION',
    siteId: 'site-svg-hcm',
    color: '#0891B2',
    managers: ['Võ Thành Trung'],
    description: 'Gia công trang sức công nghệ cao HTJ kết hợp CNC siêu chính xác và hàn laser.',
    lineCount: 4,
    inLineWcCount: 9,
    standaloneWcCount: 2,
    seatCount: 48,
    lineNames: [
      'Chuyền CNC Kim Hoàn 5 Trục',
      'Chuyền Hàn Laser Tự Động',
      'Chuyền Đánh Bóng Siêu Âm',
      'Chuyền Khắc Lòng Nhẫn Laser',
    ],
  },
  {
    id: 'unit-duc',
    code: 'PUnit_DUC_04',
    name: 'Xưởng Đúc',
    type: 'PRODUCTION',
    siteId: 'site-svg-hcm',
    color: '#D97706',
    managers: ['Huỳnh Tấn Đạt', 'Đỗ Văn Hậu'],
    description: 'Đúc chân không vàng 18K/24K, bạch kim PT950 và bạc Ý 925.',
    lineCount: 3,
    inLineWcCount: 7,
    standaloneWcCount: 2,
    seatCount: 36,
    lineNames: ['Chuyền Lắp Cây Thông Sáp', 'Chuyền Nung Thạch Cao & Đúc', 'Chuyền Cắt Ti & Tẩy Axit'],
  },
  {
    id: 'unit-qc',
    code: 'PUnit_QC_05',
    name: 'Phòng QC',
    type: 'QC',
    siteId: 'site-svg-hcm',
    color: '#0D9488',
    managers: ['Bùi Thị Thanh Xuân'],
    description: 'Kiểm định tuổi vàng XRF, soi lỗi bề mặt kính hiển vi và cân trọng lượng chuẩn.',
    lineCount: 2,
    inLineWcCount: 4,
    standaloneWcCount: 3,
    seatCount: 20,
    lineNames: ['Tổ Quang Phổ XRF & Trọng Lượng', 'Tổ Kiểm Định Ngoại Quan & Đá'],
  },
  {
    id: 'unit-kho',
    code: 'PUnit_KHO_06',
    name: 'Kho thành phẩm',
    type: 'STORAGE',
    siteId: 'site-svg-hcm',
    color: '#475569',
    managers: ['Ngô Thị Kim Oanh'],
    description: 'Đóng gói tem niêm phong, phân loại xuất showroom và lưu trữ két an toàn.',
    lineCount: 1,
    inLineWcCount: 2,
    standaloneWcCount: 3,
    seatCount: 14,
    lineNames: ['Tổ Niêm Phong & Đóng Gói Xuất Xưởng (Dự phòng)'],
  },

  // SITE 2: Bình Dương -> 4 Units, 14 Lines, 39 WCs, 190 Seats
  {
    id: 'unit-xu',
    code: 'PUnit_XU_07',
    name: 'Xưởng Xử',
    type: 'PRODUCTION',
    siteId: 'site-svg-bd',
    color: '#0284C7',
    managers: ['Trương Quang Vinh'],
    description: 'Xử lý bề mặt, tẩy rửa siêu âm, đánh bóng quay ly tâm và phun cát mờ.',
    lineCount: 4,
    inLineWcCount: 10,
    standaloneWcCount: 3,
    seatCount: 65,
    lineNames: [
      'Chuyền Mài Thô & Cắt Bavia',
      'Chuyền Đánh Bóng Quay Từ Tính',
      'Chuyền Xử Lý Bề Mặt Phun Cát',
      'Chuyền Làm Sạch Siêu Âm',
    ],
  },
  {
    id: 'unit-pk',
    code: 'PUnit_PK_08',
    name: 'Xưởng Phân Kim',
    type: 'SUPPORT',
    siteId: 'site-svg-bd',
    color: '#B45309',
    managers: ['Cao Minh Nhật'],
    description: 'Thu hồi vảy vàng, phân kim điện phân tinh khiết 999.9 và phối hợp kim chuẩn.',
    lineCount: 4,
    inLineWcCount: 8,
    standaloneWcCount: 2,
    seatCount: 45,
    lineNames: [
      'Chuyền Thu Hồi Bụi & Vảy Vàng',
      'Chuyền Phân Kim Tinh Luyện 999.9',
      'Chuyền Pha Chế Hội Hợp Kim',
      'Tổ Kiểm Định Độ Tinh Khiết',
    ],
  },
  {
    id: 'unit-dt',
    code: 'PUnit_DT_09',
    name: 'Xưởng Đào Tạo',
    type: 'SUPPORT',
    siteId: 'site-svg-bd',
    color: '#7C3AED',
    managers: ['Phan Thị Thu Thảo'],
    description: 'Đào tạo tay nghề thợ kim hoàn bậc 1-3, thực hành gắn đá và đánh bóng cơ bản.',
    lineCount: 3,
    inLineWcCount: 6,
    standaloneWcCount: 2,
    seatCount: 40,
    lineNames: ['Tổ Thực Hành Nguội Cơ Bản', 'Tổ Thực Hành Gắn Đá CZ', 'Tổ Dự Phòng Khóa Mới (Draft)'],
  },
  {
    id: 'unit-xm',
    code: 'PUnit_XM_10',
    name: 'Xưởng Xi Mạ & Hoàn Thiện',
    type: 'PRODUCTION',
    siteId: 'site-svg-bd',
    color: '#4F46E5',
    managers: ['Đặng Văn Cường'],
    description: 'Xi mạ Rhodium trắng, mạ vàng hồng 18K và phủ chống oxy hóa E-coating.',
    lineCount: 3,
    inLineWcCount: 6,
    standaloneWcCount: 2,
    seatCount: 40,
    lineNames: ['Chuyền Xi Mạ Rhodium Bạch Kim', 'Chuyền Xi Mạ Vàng Hồng 18K', 'Chuyền Phủ E-Coating & Sấy'],
  },

  // SITE 3: Hà Nội -> 2 Units, 5 Lines, 20 WCs, 110 Seats
  {
    id: 'unit-gd',
    code: 'PUnit_GD_11',
    name: 'Xưởng Gắn Đá Cao Cấp',
    type: 'PRODUCTION',
    siteId: 'site-svg-hn',
    color: '#0F766E',
    managers: ['Nguyễn Văn Bảo', 'Lý Gia Huy'],
    description: 'Gắn đá kim cương thiên nhiên, đá quý dưới kính hiển vi Leica độ phóng đại 40x.',
    lineCount: 3,
    inLineWcCount: 11,
    standaloneWcCount: 2,
    seatCount: 72,
    lineNames: ['Chuyền Gắn Chấu Kim Cương (Prong)', 'Chuyền Gắn Đá Tấm Micro-Pavé', 'Chuyền Gắn Ngọc Trai & Đá Màu'],
  },
  {
    id: 'unit-tm3d',
    code: 'PUnit_TM3D_12',
    name: 'Xưởng Tạo Mẫu 3D & Sáp',
    type: 'PRODUCTION',
    siteId: 'site-svg-hn',
    color: '#3B82F6',
    managers: ['Hồ Anh Khoa'],
    description: 'In 3D sáp độ phân giải cao, bơm sáp khuôn cao su và sửa sáp thủ công.',
    lineCount: 2,
    inLineWcCount: 6,
    standaloneWcCount: 1,
    seatCount: 38,
    lineNames: ['Chuyền In Sáp 3D Solidscape', 'Chuyền Bơm Sáp & Chỉnh Sửa Tay'],
  },
];

// ============================================================================
// Jewelry Catalog Constants
// ============================================================================
const JEWELRY_OPERATIONS: {
  name: string;
  shortBench: string;
  mode: ExecutionMode;
  machineGroup: string;
  machinePrefix: string;
}[] = [
  { name: 'Setting · Gắn đá & Chấu', shortBench: 'Setting', mode: 'HUMAN_ONLY', machineGroup: 'Bàn gắn đá kính hiển vi', machinePrefix: 'SCOPE' },
  { name: 'Filling · Giũa & Nguội tinh', shortBench: 'Filling', mode: 'HUMAN_ONLY', machineGroup: 'Bàn nguội kim hoàn', machinePrefix: 'BENCH' },
  { name: 'Polish · Đánh bóng hoàn thiện', shortBench: 'Polish', mode: 'HUMAN_MACHINE', machineGroup: 'Máy đánh bóng kim hoàn', machinePrefix: 'M-POL' },
  { name: 'Laser · Hàn & Khắc Laser', shortBench: 'Laser', mode: 'HUMAN_MACHINE', machineGroup: 'Máy hàn Laser Rofin', machinePrefix: 'M-LSR' },
  { name: 'PUK · Hàn vi điểm PUK', shortBench: 'PUK', mode: 'HUMAN_MACHINE', machineGroup: 'Máy hàn PUK Lampert', machinePrefix: 'M-PUK' },
  { name: 'MM · Gia công MM & Tạo dáng', shortBench: 'MM', mode: 'HUMAN_MACHINE', machineGroup: 'Máy phay MM kim hoàn', machinePrefix: 'M-MM' },
  { name: 'STAMP · Đóng dấu tuổi & Logo', shortBench: 'STAMP', mode: 'HUMAN_ONLY', machineGroup: 'Bàn đóng dấu kiểm định', machinePrefix: 'STMP' },
  { name: 'Đúc chân không & Cắt ti', shortBench: 'Đúc', mode: 'HUMAN_MACHINE', machineGroup: 'Máy đúc chân không Yasui', machinePrefix: 'M-CAST' },
  { name: 'In Sáp 3D & Tạo khuôn', shortBench: 'Sáp 3D', mode: 'HUMAN_MACHINE', machineGroup: 'Máy in sáp 3D Solidscape', machinePrefix: 'M-3DW' },
  { name: 'Xi mạ điện phân Rhodium', shortBench: 'Xi mạ', mode: 'HUMAN_MACHINE', machineGroup: 'Bể xi mạ điện phân', machinePrefix: 'M-PLAT' },
  { name: 'Kiểm định Quang phổ XRF & QC', shortBench: 'QC XRF', mode: 'HUMAN_ONLY', machineGroup: 'Bàn KCS trang sức', machinePrefix: 'QC' },
  { name: 'Đóng gói & Niêm phong', shortBench: 'Đóng gói', mode: 'HUMAN_ONLY', machineGroup: 'Bàn đóng gói thành phẩm', machinePrefix: 'PACK' },
];

const LAST_NAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý'];
const MIDDLE_NAMES = ['Văn', 'Thị', 'Minh', 'Quốc', 'Thanh', 'Ngọc', 'Hoàng', 'Anh', 'Thu', 'Hữu', 'Gia', 'Kim', 'Đức', 'Phương'];
const FIRST_NAMES = ['An', 'Bình', 'Cường', 'Duyên', 'Đạt', 'Giang', 'Hà', 'Hải', 'Hậu', 'Hiếu', 'Hòa', 'Hùng', 'Huy', 'Khang', 'Khoa', 'Khôi', 'Lan', 'Linh', 'Long', 'Mai', 'Minh', 'Nam', 'Ngọc', 'Nhật', 'Nhung', 'Oanh', 'Phát', 'Phúc', 'Quân', 'Quang', 'Sơn', 'Tâm', 'Thảo', 'Thắng', 'Trang', 'Trí', 'Trung', 'Tú', 'Tuấn', 'Uyên', 'Vinh', 'Xuân'];

const PRODUCT_CATEGORIES: ManufacturingOrder['productCategory'][] = [
  'Nhẫn',
  'Dây chuyền',
  'Bông tai',
  'Lắc tay',
  'Mặt dây chuyền',
];

const PRODUCT_NAMES_BY_CAT: Record<ManufacturingOrder['productCategory'], string[]> = {
  'Nhẫn': [
    'Nhẫn Kim Cương Solitaire 18K',
    'Nhẫn Cưới Trơn Khắc Laser PT950',
    'Nhẫn Halo Đá Sapphire Xanh',
    'Nhẫn Nam Bản Vuông Vàng 24K',
    'Nhẫn Eternity Tấm Micro-Pavé',
  ],
  'Dây chuyền': [
    'Dây Chuyền Ý Xoắn 18K 45cm',
    'Dây Chuyền Vàng Trắng Mắt Xích',
    'Dây Chuyền Bạc 925 Mạ Rhodium',
    'Dây Chuyền Choker Đính Ngọc Trai',
  ],
  'Bông tai': [
    'Bông Tai Halo Kim Cương Nhân Tạo',
    'Bông Tai Khoen Tròn Vàng Hồng 18K',
    'Bông Tai Ngọc Trai Akoya Cổ Điển',
    'Bông Tai Dáng Dài Đá Emerald',
  ],
  'Lắc tay': [
    'Lắc Tay Tennis Kim Cương 18K',
    'Lắc Tay Bi Vàng Hồng Ý',
    'Vòng Kiềng Trơn Chạm Khắc CNC',
    'Lắc Chân Mảnh Vàng 14K Đính Charm',
  ],
  'Mặt dây chuyền': [
    'Mặt Dây Chuyền Tỳ Hưu Vàng 24K',
    'Mặt Dây Chuyền Trái Tim Pavé 18K',
    'Mặt Dây Chuyền Chữ Thập Bạch Kim',
    'Mặt Dây Chuyền Giọt Nước Citrine',
  ],
};

const MATERIALS = ['Vàng 18K (750)', 'Vàng 24K (999.9)', 'Vàng Trắng 18K', 'Vàng Hồng 14K', 'Bạch Kim PT950', 'Bạc Ý 925'];

// ============================================================================
// 3. CAD-FAITHFUL FLOORPLAN BUILDER FOR UNIT 1 (LINE 1 & LINE 2)
// Matches attached CAD drawing (Screenshot_2025-09-04_at_10.28.07_1_2028a9c5.png)
// ============================================================================
interface TempSeatMeta {
  seat: Seat;
  wc: Workcenter;
  lineId: string | null;
}

function buildCadUnit1(
  lines: ProductionLine[],
  workcenters: Workcenter[],
  seats: Seat[],
  allSeatMetas: TempSeatMeta[],
  startSeatSeq: number,
  startWcSeq: number,
  startLineSeq: number
): {
  unit: ProductionUnit;
  physicalLayout: UnitPhysicalLayout;
  nextSeatSeq: number;
  nextWcSeq: number;
  nextLineSeq: number;
} {
  const spec = UNIT_SPECS[0];
  const unitId = spec.id;
  const elements: PhysicalElement[] = [];
  const benches: PhysicalBench[] = [];

  // Exterior & Boundary Walls
  elements.push(
    // North main wall
    { id: 'cad-wall-n', type: 'WALL', x: 100, y: 84, w: 2450, h: 8 },
    // West main wall
    { id: 'cad-wall-w', type: 'WALL', x: 100, y: 84, w: 8, h: 896 },
    // South main wall
    { id: 'cad-wall-s', type: 'WALL', x: 100, y: 972, w: 2230, h: 8 },
    // Exterior Restrooms & Sinks along top corridor (North)
    { id: 'cad-sink-ext-l', type: 'SINK', x: 16, y: 24, w: 82, h: 46, label: 'Bồn rửa tay' },
    { id: 'cad-wc-ext-1', type: 'RESTROOM', x: 112, y: 24, w: 140, h: 52, label: 'Khu vệ sinh' },
    { id: 'cad-wc-ext-2', type: 'RESTROOM', x: 256, y: 24, w: 140, h: 52, label: 'Khu vệ sinh' },
    { id: 'cad-wc-ext-3', type: 'RESTROOM', x: 1700, y: 24, w: 280, h: 52, label: 'Khu vệ sinh' },
    { id: 'cad-sink-ext-r1', type: 'SINK', x: 2120, y: 24, w: 100, h: 46, label: 'Bồn rửa tay' },
    { id: 'cad-sink-ext-r2', type: 'SINK', x: 2224, y: 24, w: 100, h: 46, label: 'Bồn rửa tay' },
    // Roller Doors (Cửa cuốn)
    { id: 'cad-roller-l', type: 'ROLLER_DOOR', x: 156, y: 82, w: 120, h: 14, label: 'Cửa cuốn' },
    { id: 'cad-roller-r', type: 'ROLLER_DOOR', x: 2320, y: 82, w: 150, h: 14, label: 'Cửa cuốn' },
    // Amano terminals along top wall
    { id: 'cad-amano-1', type: 'AMANO', x: 540, y: 44, w: 72, h: 32, label: 'Amano' },
    { id: 'cad-amano-2', type: 'AMANO', x: 780, y: 28, w: 94, h: 48, label: 'Amano' },
    { id: 'cad-amano-3', type: 'AMANO', x: 1014, y: 44, w: 70, h: 32, label: 'Amano' },
    { id: 'cad-amano-4', type: 'AMANO', x: 1528, y: 44, w: 70, h: 32, label: 'Amano' },
    // Left aisle sinks, upward flow arrow, side rack
    { id: 'cad-sink-left', type: 'SINK', x: 118, y: 170, w: 54, h: 240, label: 'Bồn rửa tay', orientation: 'VERTICAL' },
    { id: 'cad-arrow-left', type: 'ARROW_UP', x: 204, y: 210, w: 28, h: 116 },
    { id: 'cad-rack-left', type: 'RACK', x: 118, y: 550, w: 46, h: 146, label: 'Tủ đồ' },
    // Top-right double sink, right rack, upward arrow
    { id: 'cad-sink-tr1', type: 'SINK', x: 1960, y: 116, w: 96, h: 72, label: 'Bồn rửa tay' },
    { id: 'cad-sink-tr2', type: 'SINK', x: 2058, y: 116, w: 96, h: 72, label: 'Bồn rửa tay' },
    { id: 'cad-rack-right', type: 'RACK', x: 2040, y: 260, w: 46, h: 152, label: 'Kệ trung chuyển' },
    { id: 'cad-arrow-right', type: 'ARROW_UP', x: 2248, y: 200, w: 28, h: 116 },
    // Bottom sorting tables & door
    { id: 'cad-sort-1', type: 'SORTING_TABLE', x: 340, y: 904, w: 176, h: 52, label: 'Bàn lựa hàng SA/B4' },
    { id: 'cad-door-s', type: 'DOOR', x: 680, y: 966, w: 116, h: 14, label: 'Cửa' },
    { id: 'cad-sort-2', type: 'SORTING_TABLE', x: 940, y: 904, w: 176, h: 52, label: 'Bàn lựa hàng SA/B4' },
    // Transfer tables & Supervisor desks
    { id: 'cad-trans-l1', type: 'TRANSFER_TABLE', x: 584, y: 694, w: 52, h: 130, label: 'Bàn trung chuyển' },
    { id: 'cad-trans-l2', type: 'TRANSFER_TABLE', x: 1518, y: 694, w: 52, h: 130, label: 'Bàn trung chuyển' },
    { id: 'cad-sup-l1', type: 'SUPERVISOR_DESK', x: 992, y: 664, w: 136, h: 48, label: 'Bàn tổ trưởng' },
    { id: 'cad-sup-l2', type: 'SUPERVISOR_DESK', x: 1732, y: 786, w: 136, h: 48, label: 'Bàn tổ trưởng' },
    // CST Room on far right
    { id: 'cad-room-cst', type: 'ROOM', x: 2330, y: 264, w: 220, h: 716, label: 'CST' },
    { id: 'cad-door-cst', type: 'DOOR', x: 2324, y: 840, w: 12, h: 72, label: 'Cửa' },
    { id: 'cad-cst-desk-1', type: 'RACK', x: 2380, y: 280, w: 140, h: 44, label: 'Tủ CST' },
    { id: 'cad-cst-desk-2', type: 'RACK', x: 2346, y: 400, w: 40, h: 180 },
    { id: 'cad-cst-desk-3', type: 'RACK', x: 2346, y: 610, w: 40, h: 180 },
    // Structural Concrete Pillars (per CAD drawing)
    { id: 'cad-pil-1', type: 'PILLAR', x: 96, y: 76, w: 22, h: 22 },
    { id: 'cad-pil-2', type: 'PILLAR', x: 1186, y: 76, w: 22, h: 22 },
    { id: 'cad-pil-3', type: 'PILLAR', x: 1680, y: 76, w: 22, h: 22 },
    { id: 'cad-pil-4', type: 'PILLAR', x: 2090, y: 76, w: 22, h: 22 },
    { id: 'cad-pil-5', type: 'PILLAR', x: 96, y: 780, w: 22, h: 22 },
    { id: 'cad-pil-6', type: 'PILLAR', x: 696, y: 840, w: 22, h: 22 },
    { id: 'cad-pil-7', type: 'PILLAR', x: 1310, y: 840, w: 22, h: 22 },
    { id: 'cad-pil-8', type: 'PILLAR', x: 2120, y: 820, w: 22, h: 22 },
    // CAD Dimension lines (highlighted in Physical Layout mode)
    { id: 'cad-dim-l1', type: 'DIMENSION', x: 244, y: 56, w: 936, h: 16, dimensionText: '11400', orientation: 'HORIZONTAL' },
    { id: 'cad-dim-l2', type: 'DIMENSION', x: 1212, y: 56, w: 700, h: 16, dimensionText: '11400', orientation: 'HORIZONTAL' },
    { id: 'cad-dim-las1', type: 'DIMENSION', x: 290, y: 114, w: 16, h: 360, dimensionText: '4800', orientation: 'VERTICAL' },
    { id: 'cad-dim-puk1', type: 'DIMENSION', x: 242, y: 478, w: 16, h: 204, dimensionText: '2250', orientation: 'VERTICAL' },
    { id: 'cad-dim-set1', type: 'DIMENSION', x: 512, y: 114, w: 16, h: 556, dimensionText: '6300', orientation: 'VERTICAL' },
    { id: 'cad-dim-fil1', type: 'DIMENSION', x: 750, y: 114, w: 16, h: 530, dimensionText: '6100', orientation: 'VERTICAL' },
    { id: 'cad-dim-pol1', type: 'DIMENSION', x: 988, y: 114, w: 16, h: 396, dimensionText: '4500', orientation: 'VERTICAL' },
    { id: 'cad-dim-las2', type: 'DIMENSION', x: 1718, y: 114, w: 16, h: 360, dimensionText: '4800', orientation: 'VERTICAL' },
    { id: 'cad-dim-sink', type: 'DIMENSION', x: 1960, y: 196, w: 194, h: 16, dimensionText: '2800', orientation: 'HORIZONTAL' },
    { id: 'cad-dim-cst-w', type: 'DIMENSION', x: 2330, y: 238, w: 220, h: 16, dimensionText: '2400', orientation: 'HORIZONTAL' },
    { id: 'cad-dim-cst-h', type: 'DIMENSION', x: 2306, y: 264, w: 16, h: 716, dimensionText: '11388', orientation: 'VERTICAL' },
  );

  // Helper to create a Workcenter + Benches + exact Physical Seat coordinates
  let sSeq = startSeatSeq;
  let wSeq = startWcSeq;
  let lSeq = startLineSeq;

  const line1Id = 'line-ktct-1';
  const line2Id = 'line-ktct-2';

  const line1: ProductionLine = {
    id: line1Id,
    code: `WG_LINE_${String(lSeq++).padStart(2, '0')}`,
    name: 'LINE 1',
    type: 'LINE',
    unitId,
    siteId: spec.siteId,
    configStatus: 'ACTIVE',
    color: '#2563EB',
    orgUnits: ['Tổ Laser & PUK L1', 'Tổ Setting & MM L1', 'Tổ Filling L1', 'Tổ Polish L1'],
    managers: ['Nguyễn Hoàng Long'],
    x: 244,
    y: 96,
    w: 936,
    h: 774,
  };

  const line2: ProductionLine = {
    id: line2Id,
    code: `WG_LINE_${String(lSeq++).padStart(2, '0')}`,
    name: 'LINE 2',
    type: 'LINE',
    unitId,
    siteId: spec.siteId,
    configStatus: 'ACTIVE',
    color: '#0891B2',
    orgUnits: ['Tổ Filling L2', 'Tổ Setting & MM L2', 'Tổ Laser & PUK L2'],
    managers: ['Trần Thị Mỹ Duyên'],
    x: 1212,
    y: 96,
    w: 700,
    h: 774,
  };

  lines.push(line1, line2);

  function addCadWorkcenter(cfg: {
    code: string;
    name: string;
    parentType: 'LINE' | 'UNIT';
    parentId: string;
    mode: ExecutionMode;
    opName: string;
    x: number;
    y: number;
    w: number;
    h: number;
    wcBenches: Omit<PhysicalBench, 'wcId'>[];
    absSeatCoords: { x: number; y: number; label?: string }[];
  }) {
    const wcId = `wc-${wSeq++}`;
    const wc: Workcenter = {
      id: wcId,
      code: cfg.code,
      name: cfg.name,
      parentType: cfg.parentType,
      parentId: cfg.parentId,
      unitId,
      siteId: spec.siteId,
      executionMode: cfg.mode,
      configStatus: 'ACTIVE',
      x: cfg.x,
      y: cfg.y,
      w: cfg.w,
      h: cfg.h,
      columns: 2,
      operationName: cfg.opName,
    };
    workcenters.push(wc);

    for (const b of cfg.wcBenches) {
      benches.push({ ...b, wcId });
    }

    cfg.absSeatCoords.forEach((pt, idx) => {
      const seat: Seat = {
        id: `seat-${sSeq}`,
        code: `${cfg.code}_S${String(idx + 1).padStart(2, '0')}`,
        name: pt.label ?? `${cfg.name} · Vị trí ${idx + 1}`,
        description: `Vị trí vật lý ${idx + 1} tại ${cfg.name} (${spec.name}).`,
        wcId,
        unitId,
        siteId: spec.siteId,
        configStatus: 'ACTIVE',
        executionMode: cfg.mode,
        x: pt.x - cfg.x,
        y: pt.y - cfg.y,
        row: idx,
        col: pt.x > cfg.x + cfg.w / 2 ? 1 : 0,
        workerId: null,
        overlayWorkerId: null,
        machineId: null,
        bags: [],
        audit: {
          createdAt: '2026-06-15 08:30',
          createdBy: 'admin.sevago@sevago.vn',
          updatedAt: '2026-11-29 09:00',
          updatedBy: 'hoanglong.nguyen@sevago.vn',
        },
      };
      seats.push(seat);
      allSeatMetas.push({
        seat,
        wc,
        lineId: cfg.parentType === 'LINE' ? cfg.parentId : null,
      });
      sSeq++;
    });
  }

  // ---- LINE 1 Workcenters (45 Seats) ----
  // 1) L1 Laser (4 right) + PUK (3 left + 3 right) = 10 seats
  addCadWorkcenter({
    code: 'WC_L1_LASER_PUK',
    name: 'Laser & PUK (LINE 1)',
    parentType: 'LINE',
    parentId: line1Id,
    mode: 'HUMAN_MACHINE',
    opName: 'Laser · Hàn & Khắc Laser',
    x: 250,
    y: 108,
    w: 208,
    h: 590,
    wcBenches: [
      { id: 'b-l1-laser', label: 'Laser', x: 310, y: 114, w: 56, h: 360, rows: 4, cols: 1 },
      { id: 'b-l1-puk', label: 'PUK', x: 310, y: 478, w: 88, h: 204, rows: 3, cols: 2 },
    ],
    absSeatCoords: [
      // 4 right of Laser
      { x: 374, y: 138, label: 'Laser L1 · Máy 01' },
      { x: 374, y: 228, label: 'Laser L1 · Máy 02' },
      { x: 374, y: 318, label: 'Laser L1 · Máy 03' },
      { x: 374, y: 408, label: 'Laser L1 · Máy 04' },
      // 3 left of PUK
      { x: 258, y: 492, label: 'PUK L1 · Trái 01' },
      { x: 258, y: 560, label: 'PUK L1 · Trái 02' },
      { x: 258, y: 628, label: 'PUK L1 · Trái 03' },
      // 3 right of PUK
      { x: 406, y: 492, label: 'PUK L1 · Phải 01' },
      { x: 406, y: 560, label: 'PUK L1 · Phải 02' },
      { x: 406, y: 628, label: 'PUK L1 · Phải 03' },
    ],
  });

  // 2) L1 Setting (5 left + 5 right) + MM (2 left) = 12 seats
  addCadWorkcenter({
    code: 'WC_L1_SETTING_MM',
    name: 'Setting & MM (LINE 1)',
    parentType: 'LINE',
    parentId: line1Id,
    mode: 'HUMAN_ONLY',
    opName: 'Setting · Gắn đá & Chấu',
    x: 470,
    y: 108,
    w: 226,
    h: 726,
    wcBenches: [
      { id: 'b-l1-set', label: 'Setting', x: 530, y: 114, w: 106, h: 556, rows: 5, cols: 2 },
      { id: 'b-l1-mm', label: 'MM', x: 530, y: 694, w: 52, h: 130, rows: 2, cols: 1 },
    ],
    absSeatCoords: [
      // 5 left Setting
      { x: 478, y: 148 },
      { x: 478, y: 258 },
      { x: 478, y: 368 },
      { x: 478, y: 478 },
      { x: 478, y: 588 },
      // 5 right Setting
      { x: 644, y: 148 },
      { x: 644, y: 258 },
      { x: 644, y: 368 },
      { x: 644, y: 478 },
      { x: 644, y: 588 },
      // 2 left MM
      { x: 478, y: 706, label: 'MM L1 · Bàn 01' },
      { x: 478, y: 772, label: 'MM L1 · Bàn 02' },
    ],
  });

  // 3) L1 Filling (5 left + 5 right) + Fil (1 left + 1 right) = 12 seats
  addCadWorkcenter({
    code: 'WC_L1_FILLING',
    name: 'Filling & Fil (LINE 1)',
    parentType: 'LINE',
    parentId: line1Id,
    mode: 'HUMAN_ONLY',
    opName: 'Filling · Giũa & Nguội tinh',
    x: 708,
    y: 108,
    w: 226,
    h: 700,
    wcBenches: [
      { id: 'b-l1-fill', label: 'Filling', x: 768, y: 114, w: 106, h: 530, rows: 5, cols: 2 },
      { id: 'b-l1-fil', label: 'Fil', x: 768, y: 668, w: 106, h: 118, rows: 1, cols: 2 },
    ],
    absSeatCoords: [
      // 5 left Filling
      { x: 716, y: 144 },
      { x: 716, y: 250 },
      { x: 716, y: 356 },
      { x: 716, y: 462 },
      { x: 716, y: 568 },
      // 5 right Filling
      { x: 882, y: 144 },
      { x: 882, y: 250 },
      { x: 882, y: 356 },
      { x: 882, y: 462 },
      { x: 882, y: 568 },
      // 1 left + 1 right Fil
      { x: 716, y: 704, label: 'Fil L1 · Trái' },
      { x: 882, y: 704, label: 'Fil L1 · Phải' },
    ],
  });

  // 4) L1 Polish (4 left + 4 right) + Laser (1 left + 1 right) + Supervisor (1 bottom) = 11 seats
  addCadWorkcenter({
    code: 'WC_L1_POLISH',
    name: 'Polish, Laser & Tổ trưởng (LINE 1)',
    parentType: 'LINE',
    parentId: line1Id,
    mode: 'HUMAN_MACHINE',
    opName: 'Polish · Đánh bóng hoàn thiện',
    x: 946,
    y: 108,
    w: 226,
    h: 676,
    wcBenches: [
      { id: 'b-l1-pol', label: 'Polish', x: 1006, y: 114, w: 106, h: 396, rows: 4, cols: 2 },
      { id: 'b-l1-lasb', label: 'Laser', x: 1006, y: 514, w: 106, h: 116, rows: 1, cols: 2 },
    ],
    absSeatCoords: [
      // 4 left Polish
      { x: 954, y: 142 },
      { x: 954, y: 240 },
      { x: 954, y: 338 },
      { x: 954, y: 436 },
      // 4 right Polish
      { x: 1120, y: 142 },
      { x: 1120, y: 240 },
      { x: 1120, y: 338 },
      { x: 1120, y: 436 },
      // 1 left + 1 right Laser bottom
      { x: 954, y: 550, label: 'Laser Đôi L1 · Trái' },
      { x: 1120, y: 550, label: 'Laser Đôi L1 · Phải' },
      // 1 Supervisor below Bàn tổ trưởng
      { x: 1038, y: 722, label: 'Tổ trưởng LINE 1' },
    ],
  });

  // ---- LINE 2 Workcenters (35 Seats) ----
  // 5) L2 Filling (5 left + 5 right) + Fil (1 left + 1 right) = 12 seats
  addCadWorkcenter({
    code: 'WC_L2_FILLING',
    name: 'Filling & Fil (LINE 2)',
    parentType: 'LINE',
    parentId: line2Id,
    mode: 'HUMAN_ONLY',
    opName: 'Filling · Giũa & Nguội tinh',
    x: 1220,
    y: 108,
    w: 226,
    h: 700,
    wcBenches: [
      { id: 'b-l2-fill', label: 'Filling', x: 1280, y: 114, w: 106, h: 530, rows: 5, cols: 2 },
      { id: 'b-l2-fil', label: 'Fil', x: 1280, y: 668, w: 106, h: 118, rows: 1, cols: 2 },
    ],
    absSeatCoords: [
      { x: 1228, y: 144 },
      { x: 1228, y: 250 },
      { x: 1228, y: 356 },
      { x: 1228, y: 462 },
      { x: 1228, y: 568 },
      { x: 1394, y: 144 },
      { x: 1394, y: 250 },
      { x: 1394, y: 356 },
      { x: 1394, y: 462 },
      { x: 1394, y: 568 },
      { x: 1228, y: 704, label: 'Fil L2 · Trái' },
      { x: 1394, y: 704, label: 'Fil L2 · Phải' },
    ],
  });

  // 6) L2 Setting (5 left + 5 right) + MM (2 right) = 12 seats
  addCadWorkcenter({
    code: 'WC_L2_SETTING_MM',
    name: 'Setting & MM (LINE 2)',
    parentType: 'LINE',
    parentId: line2Id,
    mode: 'HUMAN_ONLY',
    opName: 'Setting · Gắn đá & Chấu',
    x: 1458,
    y: 108,
    w: 226,
    h: 726,
    wcBenches: [
      { id: 'b-l2-set', label: 'Setting', x: 1518, y: 114, w: 106, h: 556, rows: 5, cols: 2 },
      { id: 'b-l2-mm', label: 'MM', x: 1572, y: 694, w: 52, h: 130, rows: 2, cols: 1 },
    ],
    absSeatCoords: [
      { x: 1466, y: 148 },
      { x: 1466, y: 258 },
      { x: 1466, y: 368 },
      { x: 1466, y: 478 },
      { x: 1466, y: 588 },
      { x: 1632, y: 148 },
      { x: 1632, y: 258 },
      { x: 1632, y: 368 },
      { x: 1632, y: 478 },
      { x: 1632, y: 588 },
      { x: 1632, y: 706, label: 'MM L2 · Bàn 01' },
      { x: 1632, y: 772, label: 'MM L2 · Bàn 02' },
    ],
  });

  // 7) L2 Laser (4 left) + PUK (3 left + 3 right) + Supervisor (1 bottom) = 11 seats
  addCadWorkcenter({
    code: 'WC_L2_LASER_PUK',
    name: 'Laser, PUK & Tổ trưởng (LINE 2)',
    parentType: 'LINE',
    parentId: line2Id,
    mode: 'HUMAN_MACHINE',
    opName: 'Laser · Hàn & Khắc Laser',
    x: 1696,
    y: 108,
    w: 208,
    h: 794,
    wcBenches: [
      { id: 'b-l2-laser', label: 'Laser', x: 1788, y: 114, w: 56, h: 360, rows: 4, cols: 1 },
      { id: 'b-l2-puk', label: 'PUK', x: 1756, y: 478, w: 88, h: 204, rows: 3, cols: 2 },
    ],
    absSeatCoords: [
      { x: 1736, y: 138, label: 'Laser L2 · Máy 01' },
      { x: 1736, y: 228, label: 'Laser L2 · Máy 02' },
      { x: 1736, y: 318, label: 'Laser L2 · Máy 03' },
      { x: 1736, y: 408, label: 'Laser L2 · Máy 04' },
      { x: 1704, y: 492, label: 'PUK L2 · Trái 01' },
      { x: 1704, y: 560, label: 'PUK L2 · Trái 02' },
      { x: 1704, y: 628, label: 'PUK L2 · Trái 03' },
      { x: 1852, y: 492, label: 'PUK L2 · Phải 01' },
      { x: 1852, y: 560, label: 'PUK L2 · Phải 02' },
      { x: 1852, y: 628, label: 'PUK L2 · Phải 03' },
      { x: 1778, y: 844, label: 'Tổ trưởng LINE 2' },
    ],
  });

  // ---- Standalone Workcenters (Ngoài Line: STAMP Left & STAMP Right) ----
  addCadWorkcenter({
    code: 'WC_UNIT_STAMP_L',
    name: 'STAMP Tây (Ngoài Line)',
    parentType: 'UNIT',
    parentId: unitId,
    mode: 'HUMAN_ONLY',
    opName: 'STAMP · Đóng dấu tuổi & Logo',
    x: 126,
    y: 744,
    w: 110,
    h: 142,
    wcBenches: [
      { id: 'b-stamp-l', label: 'STAMP', x: 136, y: 808, w: 86, h: 72, rows: 1, cols: 1 },
    ],
    absSeatCoords: [{ x: 158, y: 756, label: 'STAMP Tây · Vị trí 01' }],
  });

  addCadWorkcenter({
    code: 'WC_UNIT_STAMP_R',
    name: 'STAMP Đông (Ngoài Line)',
    parentType: 'UNIT',
    parentId: unitId,
    mode: 'HUMAN_ONLY',
    opName: 'STAMP · Đóng dấu tuổi & Logo',
    x: 2002,
    y: 710,
    w: 112,
    h: 146,
    wcBenches: [
      { id: 'b-stamp-r', label: 'STAMP', x: 2012, y: 774, w: 92, h: 74, rows: 1, cols: 1 },
    ],
    absSeatCoords: [{ x: 2036, y: 722, label: 'STAMP Đông · Vị trí 01' }],
  });

  const unit: ProductionUnit = {
    id: unitId,
    code: spec.code,
    name: spec.name,
    type: spec.type,
    siteId: spec.siteId,
    configStatus: 'ACTIVE',
    color: spec.color,
    managers: spec.managers,
    description: spec.description,
    canvasWidth: 2590,
    canvasHeight: 1020,
  };

  return {
    unit,
    physicalLayout: { unitId, elements, benches },
    nextSeatSeq: sSeq,
    nextWcSeq: wSeq,
    nextLineSeq: lSeq,
  };
}

// ============================================================================
// 4. DETERMINISTIC FULL SEVAGO GENERATOR (Units 1..12 -> 600 Seats)
// ============================================================================
function buildSevagoDataset() {
  const rng = createRng(20261130);

  const units: ProductionUnit[] = [];
  const lines: ProductionLine[] = [];
  const workcenters: Workcenter[] = [];
  const seats: Seat[] = [];
  const workers: Worker[] = [];
  const machines: Machine[] = [];
  const manufacturingOrders: ManufacturingOrder[] = [];
  const physicalLayouts: Record<string, UnitPhysicalLayout> = {};
  const allSeatMetas: TempSeatMeta[] = [];

  // 4a. Generate 300 MOs
  for (let i = 1; i <= 300; i++) {
    const cat = PRODUCT_CATEGORIES[(i - 1) % PRODUCT_CATEGORIES.length];
    const prod = pick(rng, PRODUCT_NAMES_BY_CAT[cat]);
    const mat = pick(rng, MATERIALS);
    const site = SITES[(i - 1) % SITES.length];
    manufacturingOrders.push({
      id: `mo-${i}`,
      code: `MO-SVG-2611-${String(i).padStart(4, '0')}`,
      productName: `${prod} · ${mat}`,
      productCategory: cat,
      material: mat,
      targetQty: randInt(rng, 20, 240),
      siteId: site.id,
    });
  }

  // 4b. Unit 1 = CAD-faithful Floorplan (82 seats, 2 lines, 9 WCs)
  const cadU1 = buildCadUnit1(lines, workcenters, seats, allSeatMetas, 1, 1, 1);
  units.push(cadU1.unit);
  physicalLayouts[cadU1.unit.id] = cadU1.physicalLayout;

  let lineSeq = cadU1.nextLineSeq;
  let wcSeq = cadU1.nextWcSeq;
  let seatSeq = cadU1.nextSeatSeq;

  function splitUneven(total: number, parts: number, minVal: number): number[] {
    const res = new Array(parts).fill(minVal);
    let rem = total - parts * minVal;
    while (rem > 0) {
      const idx = Math.floor(rng() * parts);
      const add = Math.min(rem, randInt(rng, 1, 3));
      res[idx] += add;
      rem -= add;
    }
    return res;
  }

  // 4c. Units 2..12: Bench-and-Aisle Physical Floorplans (zero Card Grids!)
  const BENCH_PITCH_Y = 72; // vertical pitch per row of seats along a double-sided bench
  const BENCH_WIDTH = 92;
  const SEAT_GAP_FROM_BENCH = 8;
  const WC_PAD_X = 62; // room for left-side seats
  const WC_HEADER_H = 44;
  const WC_PAD_BOTTOM = 22;
  const WC_GAP = 32;
  const LINE_PAD = 24;
  const LINE_HEADER_H = 46;
  const LINE_GAP = 36;

  for (let ui = 1; ui < UNIT_SPECS.length; ui++) {
    const spec = UNIT_SPECS[ui];
    const elements: PhysicalElement[] = [];
    const benches: PhysicalBench[] = [];

    const wcsPerLine = splitUneven(spec.inLineWcCount, spec.lineCount, 1);
    const totalWcsInUnit = spec.inLineWcCount + spec.standaloneWcCount;
    const seatsPerWc = splitUneven(spec.seatCount, totalWcsInUnit, 2);

    let wcSeatIdx = 0;
    let currentLineY = 84;
    let maxLinesRightEdge = 120;

    // Left corridor features per unit
    elements.push(
      { id: `${spec.id}-sink-l`, type: 'SINK', x: 24, y: 120, w: 48, h: 140, label: 'Bồn rửa tay', orientation: 'VERTICAL' },
      { id: `${spec.id}-arrow-l`, type: 'ARROW_UP', x: 40, y: 310, w: 24, h: 90 },
      { id: `${spec.id}-amano`, type: 'AMANO', x: 110, y: 32, w: 74, h: 32, label: 'Amano' },
      { id: `${spec.id}-roller`, type: 'ROLLER_DOOR', x: 210, y: 58, w: 120, h: 12, label: 'Cửa cuốn' }
    );

    for (let li = 0; li < spec.lineCount; li++) {
      const lineId = `line-${spec.id}-${li + 1}`;
      const lineName = spec.lineNames[li] ?? `Chuyền ${li + 1}`;
      const isReserveInactive = spec.id === 'unit-kho' && li === spec.lineCount - 1;
      const isDraftLine = spec.id === 'unit-dt' && li === spec.lineCount - 1;

      const lineConfigStatus: ConfigStatus = isReserveInactive
        ? 'INACTIVE'
        : isDraftLine
        ? 'DRAFT'
        : 'ACTIVE';
      const lineType: ProductionLineType =
        spec.type === 'QC' || spec.type === 'STORAGE' || spec.type === 'SUPPORT'
          ? 'TEAM'
          : 'LINE';

      const numWcs = wcsPerLine[li];
      let cursorX = 96 + LINE_PAD;
      const cursorY = currentLineY + LINE_HEADER_H + LINE_PAD;
      let lineMaxX = cursorX;
      let lineMaxY = cursorY;

      for (let wi = 0; wi < numWcs; wi++) {
        const sCount = seatsPerWc[wcSeatIdx++];
        // Double-sided bench: seats split on LEFT and RIGHT of a central bench!
        const rows = Math.ceil(sCount / 2);
        const benchH = Math.max(88, rows * BENCH_PITCH_Y);
        const wcW = WC_PAD_X * 2 + BENCH_WIDTH;
        const wcH = WC_HEADER_H + benchH + WC_PAD_BOTTOM;

        const op = JEWELRY_OPERATIONS[(wcSeq + wi) % JEWELRY_OPERATIONS.length];
        const wcId = `wc-${wcSeq}`;
        const wcCode = `WC_${spec.code.split('_')[1]}_${String(wcSeq).padStart(3, '0')}`;

        const wc: Workcenter = {
          id: wcId,
          code: wcCode,
          name: op.name,
          parentType: 'LINE',
          parentId: lineId,
          unitId: spec.id,
          siteId: spec.siteId,
          executionMode: op.mode,
          configStatus: lineConfigStatus,
          x: cursorX,
          y: cursorY,
          w: wcW,
          h: wcH,
          columns: 2,
          operationName: op.name,
        };
        workcenters.push(wc);

        // Physical double-sided bench centered inside WC
        const benchX = cursorX + WC_PAD_X;
        const benchY = cursorY + WC_HEADER_H;
        benches.push({
          id: `bench-${wcId}`,
          wcId,
          label: op.shortBench,
          x: benchX,
          y: benchY,
          w: BENCH_WIDTH,
          h: benchH,
          rows,
          cols: sCount > 1 ? 2 : 1,
        });

        // Place Compact Seat Nodes on LEFT and RIGHT sides of the physical bench
        for (let si = 0; si < sCount; si++) {
          const row = Math.floor(si / 2);
          const isRight = si % 2 === 1;
          const relSeatX = isRight
            ? WC_PAD_X + BENCH_WIDTH + SEAT_GAP_FROM_BENCH
            : WC_PAD_X - SEAT_NODE_SIZE - SEAT_GAP_FROM_BENCH;
          const relSeatY = WC_HEADER_H + row * BENCH_PITCH_Y + (BENCH_PITCH_Y - SEAT_NODE_SIZE) / 2;

          const seatStatus: ConfigStatus =
            lineConfigStatus !== 'ACTIVE'
              ? lineConfigStatus
              : seatSeq % 29 === 0
              ? 'DRAFT'
              : seatSeq % 37 === 0
              ? 'INACTIVE'
              : 'ACTIVE';

          const isLongEdge = seatSeq % 47 === 0;

          const seat: Seat = {
            id: `seat-${seatSeq}`,
            code: `${wcCode}_S${String(si + 1).padStart(2, '0')}`,
            name: isLongEdge
              ? `Vị trí ${op.shortBench} Chuyên sâu Đặc biệt Cao cấp #${si + 1}`
              : `${op.shortBench} · Vị trí ${si + 1}`,
            description: isLongEdge
              ? 'Ghi chú dài kiểm tra hiển thị: Vị trí chế tác kim hoàn yêu cầu độ chính xác cấp độ micron và kiểm soát hao hụt vàng dưới 0.02%.'
              : `Vị trí vật lý cạnh dãy bàn ${op.shortBench} tại ${spec.name}.`,
            wcId,
            unitId: spec.id,
            siteId: spec.siteId,
            configStatus: seatStatus,
            executionMode: wc.executionMode,
            x: relSeatX,
            y: relSeatY,
            row,
            col: isRight ? 1 : 0,
            workerId: null,
            overlayWorkerId: null,
            machineId: null,
            bags: [],
            audit: {
              createdAt: '2026-06-15 08:30',
              createdBy: 'admin.sevago@sevago.vn',
              updatedAt: '2026-11-28 15:45',
              updatedBy: `${spec.managers[0].toLowerCase().replace(/\s+/g, '.')}@sevago.vn`,
            },
          };
          seats.push(seat);
          allSeatMetas.push({ seat, wc, lineId });
          seatSeq++;
        }

        lineMaxX = Math.max(lineMaxX, cursorX + wcW);
        lineMaxY = Math.max(lineMaxY, cursorY + wcH);
        cursorX += wcW + WC_GAP;
        wcSeq++;
      }

      // Add a supervisor desk at the end of each Line
      elements.push({
        id: `sup-${lineId}`,
        type: 'SUPERVISOR_DESK',
        x: lineMaxX + 20,
        y: cursorY,
        w: 96,
        h: 48,
        label: 'Bàn tổ trưởng',
      });

      const lineW = Math.max(460, lineMaxX - 96 + LINE_PAD + 128);
      const lineH = Math.max(220, lineMaxY - currentLineY + LINE_PAD);

      lines.push({
        id: lineId,
        code: `WG_${lineType}_${String(lineSeq).padStart(2, '0')}`,
        name: lineName,
        type: lineType,
        unitId: spec.id,
        siteId: spec.siteId,
        configStatus: lineConfigStatus,
        color: lineConfigStatus === 'INACTIVE' ? '#94A3B8' : spec.color,
        orgUnits: [`Tổ ${lineName.replace(/^Chuyền |^Tổ /, '')}`],
        managers: [spec.managers[0]],
        x: 96,
        y: currentLineY,
        w: lineW,
        h: lineH,
      });

      maxLinesRightEdge = Math.max(maxLinesRightEdge, 96 + lineW);
      currentLineY += lineH + LINE_GAP;
      lineSeq++;
    }

    // Standalone Workcenters directly under Unit (Ngoài Line) arranged along right wing
    const standaloneStartX = maxLinesRightEdge + 48;
    let standaloneY = 84;
    let maxCanvasX = maxLinesRightEdge + 48;
    let maxCanvasY = currentLineY;

    for (let swi = 0; swi < spec.standaloneWcCount; swi++) {
      const sCount = seatsPerWc[wcSeatIdx++];
      const rows = Math.ceil(sCount / 2);
      const benchH = Math.max(88, rows * BENCH_PITCH_Y);
      const wcW = WC_PAD_X * 2 + BENCH_WIDTH;
      const wcH = WC_HEADER_H + benchH + WC_PAD_BOTTOM;

      const op = JEWELRY_OPERATIONS[(wcSeq + swi + 4) % JEWELRY_OPERATIONS.length];
      const wcId = `wc-${wcSeq}`;
      const wcCode = `WC_UNIT_${String(wcSeq).padStart(3, '0')}`;

      const wc: Workcenter = {
        id: wcId,
        code: wcCode,
        name: `${op.shortBench} Độc lập (Ngoài Line)`,
        parentType: 'UNIT',
        parentId: spec.id,
        unitId: spec.id,
        siteId: spec.siteId,
        executionMode: op.mode,
        configStatus: 'ACTIVE',
        x: standaloneStartX,
        y: standaloneY,
        w: wcW,
        h: wcH,
        columns: 2,
        operationName: op.name,
      };
      workcenters.push(wc);

      benches.push({
        id: `bench-${wcId}`,
        wcId,
        label: op.shortBench,
        x: standaloneStartX + WC_PAD_X,
        y: standaloneY + WC_HEADER_H,
        w: BENCH_WIDTH,
        h: benchH,
        rows,
        cols: sCount > 1 ? 2 : 1,
      });

      for (let si = 0; si < sCount; si++) {
        const row = Math.floor(si / 2);
        const isRight = si % 2 === 1;
        const relSeatX = isRight
          ? WC_PAD_X + BENCH_WIDTH + SEAT_GAP_FROM_BENCH
          : WC_PAD_X - SEAT_NODE_SIZE - SEAT_GAP_FROM_BENCH;
        const relSeatY = WC_HEADER_H + row * BENCH_PITCH_Y + (BENCH_PITCH_Y - SEAT_NODE_SIZE) / 2;

        const seat: Seat = {
          id: `seat-${seatSeq}`,
          code: `${wcCode}_S${String(si + 1).padStart(2, '0')}`,
          name: `${op.shortBench} Độc lập · Vị trí ${si + 1}`,
          description: `Workcenter trực thuộc trực tiếp ${spec.name} (ngoài Line).`,
          wcId,
          unitId: spec.id,
          siteId: spec.siteId,
          configStatus: 'ACTIVE',
          executionMode: wc.executionMode,
          x: relSeatX,
          y: relSeatY,
          row,
          col: isRight ? 1 : 0,
          workerId: null,
          overlayWorkerId: null,
          machineId: null,
          bags: [],
          audit: {
            createdAt: '2026-07-01 09:00',
            createdBy: 'admin.sevago@sevago.vn',
            updatedAt: '2026-11-29 10:15',
            updatedBy: `${spec.managers[0].toLowerCase().replace(/\s+/g, '.')}@sevago.vn`,
          },
        };
        seats.push(seat);
        allSeatMetas.push({ seat, wc, lineId: null });
        seatSeq++;
      }

      maxCanvasX = Math.max(maxCanvasX, standaloneStartX + wcW + 64);
      standaloneY += wcH + WC_GAP;
      maxCanvasY = Math.max(maxCanvasY, standaloneY + 40);
      wcSeq++;
    }

    const canvasW = Math.max(1080, maxCanvasX);
    const canvasH = Math.max(660, maxCanvasY);

    // Outer perimeter walls & bottom door
    elements.push(
      { id: `${spec.id}-wall-n`, type: 'WALL', x: 16, y: 68, w: canvasW - 32, h: 6 },
      { id: `${spec.id}-wall-s`, type: 'WALL', x: 16, y: canvasH - 22, w: canvasW - 32, h: 6 },
      { id: `${spec.id}-door-s`, type: 'DOOR', x: 240, y: canvasH - 26, w: 110, h: 12, label: 'Cửa' },
      { id: `${spec.id}-sort-s`, type: 'SORTING_TABLE', x: 420, y: canvasH - 78, w: 160, h: 42, label: 'Bàn lựa hàng' }
    );

    units.push({
      id: spec.id,
      code: spec.code,
      name: spec.name,
      type: spec.type,
      siteId: spec.siteId,
      configStatus: 'ACTIVE',
      color: spec.color,
      managers: spec.managers,
      description: spec.description,
      canvasWidth: canvasW,
      canvasHeight: canvasH,
    });

    physicalLayouts[spec.id] = { unitId: spec.id, elements, benches };
  }

  // 4d. Assign 200 Machines (Assigned 1:1 to active HUMAN_MACHINE Seats + unassigned pool)
  const machineSeats = allSeatMetas.filter(
    (m) => m.seat.executionMode === 'HUMAN_MACHINE' && m.seat.configStatus === 'ACTIVE'
  );
  const assignedMachineTarget = Math.min(172, Math.max(0, machineSeats.length - 10));
  let machineCounter = 1;

  for (let i = 0; i < assignedMachineTarget; i++) {
    const meta = machineSeats[i];
    const op = JEWELRY_OPERATIONS.find((o) => o.name === meta.wc.operationName) ?? JEWELRY_OPERATIONS[3];
    const isAvailable = i % 7 === 0;
    const machineId = `machine-${machineCounter}`;

    const machine: Machine = {
      id: machineId,
      assetCode: `${op.machinePrefix}-${String(machineCounter).padStart(3, '0')}`,
      name: `${op.machineGroup} #${machineCounter}`,
      machineGroup: op.machineGroup,
      mode: i % 3 === 0 ? 'AUTO' : 'SEMI_AUTO',
      assetStatus: isAvailable ? 'STANDBY' : 'OPERATIONAL',
      runtimeStatus: isAvailable ? 'AVAILABLE' : i % 5 === 0 ? 'SETUP' : 'RUNNING',
      hoursPerDay: Number((6 + rng() * 14).toFixed(1)),
      idleSince: isAvailable ? `0${randInt(rng, 7, 9)}:${String(randInt(rng, 10, 55)).padStart(2, '0')}` : undefined,
      idleMinutes: isAvailable ? randInt(rng, 15, 160) : undefined,
      assignedSeatId: meta.seat.id,
      eligibleWcIds: [meta.wc.id],
      unitId: meta.seat.unitId,
      siteId: meta.seat.siteId,
    };
    machines.push(machine);
    meta.seat.machineId = machineId;
    machineCounter++;
  }

  const hmWcs = workcenters.filter((w) => w.executionMode === 'HUMAN_MACHINE');
  while (machines.length < 200) {
    const targetWc = hmWcs[(machineCounter - 1) % hmWcs.length];
    const op = JEWELRY_OPERATIONS.find((o) => o.name === targetWc.operationName) ?? JEWELRY_OPERATIONS[3];
    const isMaint = machineCounter % 4 === 0;
    machines.push({
      id: `machine-${machineCounter}`,
      assetCode: `${op.machinePrefix}-${String(machineCounter).padStart(3, '0')}`,
      name: `${op.machineGroup} Dự phòng #${machineCounter}`,
      machineGroup: op.machineGroup,
      mode: 'SEMI_AUTO',
      assetStatus: isMaint ? 'MAINTENANCE_DUE' : 'STANDBY',
      runtimeStatus: isMaint ? 'MAINTENANCE' : 'AVAILABLE',
      hoursPerDay: isMaint ? 1.5 : 0,
      idleSince: !isMaint ? `0${randInt(rng, 6, 8)}:${String(randInt(rng, 10, 50)).padStart(2, '0')}` : undefined,
      idleMinutes: !isMaint ? randInt(rng, 45, 240) : undefined,
      assignedSeatId: null,
      eligibleWcIds: [targetWc.id],
      unitId: targetWc.unitId,
      siteId: targetWc.siteId,
    });
    machineCounter++;
  }

  // 4e. Assign 450 Workers
  let workerCounter = 1;
  const makeFullName = (idx: number) => {
    const l = LAST_NAMES[idx % LAST_NAMES.length];
    const m = MIDDLE_NAMES[(idx * 3) % MIDDLE_NAMES.length];
    const f = FIRST_NAMES[(idx * 7) % FIRST_NAMES.length];
    return idx % 53 === 0 ? `${l} ${m} ${f} (Tổ trưởng Kỹ thuật)` : `${l} ${m} ${f}`;
  };

  const humanOnlySeats = allSeatMetas.filter(
    (m) => m.seat.executionMode === 'HUMAN_ONLY' && m.seat.configStatus === 'ACTIVE'
  );
  const humanOnlyAssignLimit = Math.max(0, humanOnlySeats.length - 18);

  for (let i = 0; i < humanOnlyAssignLimit && workers.length < 450; i++) {
    const meta = humanOnlySeats[i];
    const isIdle = i % 9 === 0;
    const workerId = `worker-${workerCounter}`;
    const unit = UNIT_SPECS.find((u) => u.id === meta.seat.unitId)!;

    workers.push({
      id: workerId,
      code: `SVG-${String(workerCounter).padStart(4, '0')}`,
      fullName: makeFullName(workerCounter),
      orgUnit: meta.lineId ? `Tổ ${meta.wc.name.slice(0, 18)}` : `Nhóm ${unit.name}`,
      jobTitle: 'Thợ kim hoàn chế tác',
      skillLevel: `Bậc ${randInt(rng, 2, 5)}/5`,
      status: isIdle ? 'AVAILABLE' : 'WORKING',
      idleSince: isIdle ? `0${randInt(rng, 7, 9)}:${String(randInt(rng, 10, 55)).padStart(2, '0')}` : undefined,
      idleMinutes: isIdle ? randInt(rng, 12, 130) : undefined,
      assignedSeatId: meta.seat.id,
      assignedWcId: meta.wc.id,
      assignedLineId: meta.lineId,
      unitId: meta.seat.unitId,
      siteId: meta.seat.siteId,
      isAbsentToday: false,
      holdingBagCount: 0,
    });
    meta.seat.workerId = workerId;
    workerCounter++;
  }

  for (let i = 0; i < assignedMachineTarget && workers.length < 395; i++) {
    const meta = machineSeats[i];
    const machine = machines.find((m) => m.id === meta.seat.machineId);
    if (!machine || machine.runtimeStatus === 'AVAILABLE') continue;

    const workerId = `worker-${workerCounter}`;
    workers.push({
      id: workerId,
      code: `SVG-${String(workerCounter).padStart(4, '0')}`,
      fullName: makeFullName(workerCounter),
      orgUnit: 'Tổ Vận hành Máy',
      jobTitle: 'Kỹ thuật viên thiết bị',
      skillLevel: `Bậc ${randInt(rng, 3, 5)}/5`,
      status: 'WORKING',
      assignedSeatId: meta.seat.id,
      assignedWcId: meta.wc.id,
      assignedLineId: meta.lineId,
      unitId: meta.seat.unitId,
      siteId: meta.seat.siteId,
      isAbsentToday: false,
      holdingBagCount: 0,
    });
    meta.seat.overlayWorkerId = workerId;
    workerCounter++;
  }

  while (workers.length < 450) {
    const unitSpec = UNIT_SPECS[(workerCounter - 1) % UNIT_SPECS.length];
    const unitWcs = workcenters.filter((w) => w.unitId === unitSpec.id);
    const wc = unitWcs[(workerCounter - 1) % unitWcs.length];
    const isAbsent = workerCounter % 3 === 0;

    workers.push({
      id: `worker-${workerCounter}`,
      code: `SVG-${String(workerCounter).padStart(4, '0')}`,
      fullName: makeFullName(workerCounter),
      orgUnit: `Nhân sự ${unitSpec.name}`,
      jobTitle: isAbsent ? 'Thợ kim hoàn (Nghỉ phép)' : 'Thợ kim hoàn dự bị',
      skillLevel: `Bậc ${randInt(rng, 1, 4)}/5`,
      status: isAbsent ? 'ABSENT' : 'AVAILABLE',
      idleSince: !isAbsent ? `0${randInt(rng, 7, 9)}:${String(randInt(rng, 10, 50)).padStart(2, '0')}` : undefined,
      idleMinutes: !isAbsent ? randInt(rng, 18, 190) : undefined,
      assignedSeatId: null,
      assignedWcId: wc?.id ?? null,
      assignedLineId: wc?.parentType === 'LINE' ? wc.parentId : null,
      unitId: unitSpec.id,
      siteId: unitSpec.siteId,
      isAbsentToday: isAbsent,
      holdingBagCount: 0,
    });
    workerCounter++;
  }

  // 4f. Distribute EXACT 2,400 Parent Bags and EXACT 1,200 Child Bags
  const eligibleBagSeats = allSeatMetas.filter(
    (m) =>
      m.seat.configStatus === 'ACTIVE' &&
      (m.seat.workerId !== null || m.seat.overlayWorkerId !== null || m.seat.machineId !== null)
  );

  const bagQuotaPerSeat = new Array(eligibleBagSeats.length).fill(0);
  const stressIndices = new Set<number>();
  for (let k = 0; k < 14 && k < eligibleBagSeats.length; k++) {
    stressIndices.add(Math.floor((k * eligibleBagSeats.length) / 14));
  }

  let totalAssignedBags = 0;
  for (let i = 0; i < eligibleBagSeats.length; i++) {
    if (stressIndices.has(i)) {
      const q = randInt(rng, 26, 35);
      bagQuotaPerSeat[i] = q;
      totalAssignedBags += q;
    } else if (i % 7 === 0) {
      bagQuotaPerSeat[i] = 0;
    } else {
      const q = randInt(rng, 2, 6);
      bagQuotaPerSeat[i] = q;
      totalAssignedBags += q;
    }
  }

  let diff = 2400 - totalAssignedBags;
  let adjIdx = 0;
  while (diff !== 0) {
    const idx = adjIdx % eligibleBagSeats.length;
    if (diff > 0) {
      if (bagQuotaPerSeat[idx] > 0 || adjIdx > eligibleBagSeats.length) {
        bagQuotaPerSeat[idx] += 1;
        diff -= 1;
      }
    } else if (bagQuotaPerSeat[idx] > 1) {
      bagQuotaPerSeat[idx] -= 1;
      diff += 1;
    }
    adjIdx++;
  }

  const STATUS_POOL: BagExecutionStatus[] = [
    'ON',
    'ON',
    'ON',
    'SETUP',
    'IN',
    'OFF',
    'OUT',
    'PAUSE',
    'PENDING',
    'PLUGIN',
  ];

  const allParentBags: BagItem[] = [];
  let bagSeq = 1;
  const workerMap = new Map(workers.map((w) => [w.id, w]));

  for (let i = 0; i < eligibleBagSeats.length; i++) {
    const seat = eligibleBagSeats[i].seat;
    const count = bagQuotaPerSeat[i];
    const actorId = seat.workerId ?? seat.overlayWorkerId;
    const actor = actorId ? workerMap.get(actorId) : undefined;

    for (let b = 0; b < count; b++) {
      const mo = manufacturingOrders[(bagSeq - 1) % manufacturingOrders.length];
      let status = STATUS_POOL[(bagSeq + i + b) % STATUS_POOL.length];
      if (seat.executionMode === 'HUMAN_ONLY' && (status === 'SETUP' || status === 'PLUGIN')) {
        status = b % 2 === 0 ? 'ON' : 'IN';
      }
      const targetQty = randInt(rng, 12, 80);
      const qty =
        status === 'OUT' || status === 'OFF'
          ? targetQty
          : status === 'IN' || status === 'SETUP' || status === 'PENDING'
          ? randInt(rng, 0, Math.floor(targetQty * 0.2))
          : randInt(rng, Math.floor(targetQty * 0.25), targetQty - 1);

      const bag: BagItem = {
        id: `bag-${bagSeq}`,
        code: `BAG-SVG-${String(bagSeq).padStart(5, '0')}`,
        moCode: mo.code,
        group: mo.productCategory,
        type: bagSeq % 19 === 0 ? 'REWORK' : bagSeq % 23 === 0 ? 'SAMPLE' : 'STANDARD',
        productName: mo.productName,
        quantity: qty,
        targetQty,
        status,
        onSetupSeconds: status === 'PENDING' ? 0 : randInt(rng, 180, 9600),
        pauseSeconds: status === 'PAUSE' ? randInt(rng, 90, 1800) : randInt(rng, 0, 240),
        pendingSeconds: status === 'PENDING' ? randInt(rng, 120, 2400) : 0,
        startedBy: actor ? `${actor.code} · ${actor.fullName}` : undefined,
        stoppedBy:
          status === 'OFF' || status === 'OUT'
            ? actor
              ? `${actor.code} · ${actor.fullName}`
              : undefined
            : undefined,
        childBags: [],
      };

      seat.bags.push(bag);
      allParentBags.push(bag);

      if (actor && status !== 'OUT') {
        actor.holdingBagCount += 1;
      }
      bagSeq++;
    }
  }

  let remainingChildBags = 1200;
  let childSeq = 1;
  let parentCursor = 0;

  while (remainingChildBags > 0 && parentCursor < allParentBags.length) {
    const parent = allParentBags[parentCursor];
    if (parentCursor % 4 === 0) {
      const nChildren = Math.min(remainingChildBags, randInt(rng, 2, 4));
      for (let c = 0; c < nChildren; c++) {
        const cTarget = Math.max(4, Math.floor(parent.targetQty / nChildren));
        const child: ChildBag = {
          id: `cbag-${childSeq}`,
          code: `${parent.code}-C${c + 1}`,
          moCode: parent.moCode,
          productName: `${parent.productName} (Kiện con #${c + 1})`,
          quantity: Math.min(cTarget, Math.floor(parent.quantity / nChildren) + (c === 0 ? 1 : 0)),
          targetQty: cTarget,
          status: c === 0 ? parent.status : STATUS_POOL[(childSeq + c) % 5],
          elapsedSeconds: randInt(rng, 120, 3600),
        };
        parent.childBags.push(child);
        childSeq++;
        remainingChildBags--;
      }
    }
    parentCursor++;
  }

  // ============================================================================
  // 5. INDEPENDENT PHYSICAL HIERARCHY: Site -> Building -> Floor -> Physical Zone
  // Demo Site 1 (HCM): 2 Buildings (4 Floors + 3 Floors)
  // Site 2 (BD): 1 Building (3 Floors)
  // Site 3 (HN): 1 Building (1 Floor -> tests auto-hide Floor Switcher!)
  // Covers: 1 Floor multiple Units AND 1 Unit spanning multiple Floors.
  // ============================================================================
  const buildings: Building[] = [
    {
      id: 'bld-hcm-a',
      code: 'TOA_A_CT',
      name: 'Tòa nhà A · Khối Chế Tác Chính',
      siteId: 'site-svg-hcm',
      description: '4 tầng: Kỹ thuật Chế tác (CAD), Sản xuất hàng loạt và HTJ.',
      configStatus: 'ACTIVE',
      floorIds: ['fl-hcm-a-1', 'fl-hcm-a-2', 'fl-hcm-a-3', 'fl-hcm-a-4'],
    },
    {
      id: 'bld-hcm-b',
      code: 'TOA_B_DC',
      name: 'Tòa nhà B · Khối Đúc, QC & Kho',
      siteId: 'site-svg-hcm',
      description: '3 tầng: Kho thành phẩm, Phòng kiểm định QC và Xưởng Đúc.',
      configStatus: 'ACTIVE',
      floorIds: ['fl-hcm-b-1', 'fl-hcm-b-2', 'fl-hcm-b-3'],
    },
    {
      id: 'bld-bd-a',
      code: 'TOA_VSIP_01',
      name: 'Tòa nhà Sản Xuất VSIP',
      siteId: 'site-svg-bd',
      description: '3 tầng: Xử lý bề mặt, Phân kim, Xi mạ và Đào tạo.',
      configStatus: 'ACTIVE',
      floorIds: ['fl-bd-a-1', 'fl-bd-a-2', 'fl-bd-a-3'],
    },
    {
      id: 'bld-hn-a',
      code: 'TOA_LB_01',
      name: 'Khối Chế Tác Long Biên (1 Tầng)',
      siteId: 'site-svg-hn',
      description: 'Mặt bằng 1 tầng kết hợp Xưởng Gắn Đá và Tạo Mẫu 3D.',
      configStatus: 'ACTIVE',
      floorIds: ['fl-hn-a-1'],
    },
  ];

  interface FloorSeedDef {
    id: string;
    code: string;
    shortLabel: string;
    name: string;
    levelIndex: number;
    buildingId: string;
    siteId: string;
    description: string;
  }

  const FLOOR_DEFS: FloorSeedDef[] = [
    {
      id: 'fl-hcm-a-1',
      code: 'T1_CAD',
      shortLabel: 'T1',
      name: 'Tầng 1 · Chế Tác CAD (LINE 1 & 2)',
      levelIndex: 1,
      buildingId: 'bld-hcm-a',
      siteId: 'site-svg-hcm',
      description: 'Mặt bằng chuẩn CAD LINE 1 & LINE 2 + khu vực CST.',
    },
    {
      id: 'fl-hcm-a-2',
      code: 'T2_SX_A',
      shortLabel: 'T2',
      name: 'Tầng 2 · Xưởng Sản Xuất (Nhẫn, Dây chuyền, Lắc)',
      levelIndex: 2,
      buildingId: 'bld-hcm-a',
      siteId: 'site-svg-hcm',
      description: '3 chuyền sản xuất chủ lực thuộc Xưởng Sản Xuất (tầng dưới).',
    },
    {
      id: 'fl-hcm-a-3',
      code: 'T3_SX_HTJ',
      shortLabel: 'T3',
      name: 'Tầng 3 · SX (Bông tai/Mặt dây) & HTJ CNC',
      levelIndex: 3,
      buildingId: 'bld-hcm-a',
      siteId: 'site-svg-hcm',
      description: 'Tầng hỗn hợp 2 xưởng: Xưởng Sản Xuất (phần 2) và Xưởng HTJ (phần 1).',
    },
    {
      id: 'fl-hcm-a-4',
      code: 'T4_HTJ_B',
      shortLabel: 'T4',
      name: 'Tầng 4 · HTJ Hoàn thiện & Laser Khắc',
      levelIndex: 4,
      buildingId: 'bld-hcm-a',
      siteId: 'site-svg-hcm',
      description: 'Khu đánh bóng siêu âm, khắc lòng nhẫn và tổ độc lập Xưởng HTJ.',
    },
    {
      id: 'fl-hcm-b-1',
      code: 'B_T1_KHO_QC',
      shortLabel: 'T1',
      name: 'Tầng 1 · Kho Thành Phẩm & QC Quang Phổ XRF',
      levelIndex: 1,
      buildingId: 'bld-hcm-b',
      siteId: 'site-svg-hcm',
      description: 'Tầng trệt tiếp nhận xuất nhập: Kho thành phẩm + Tổ QC XRF.',
    },
    {
      id: 'fl-hcm-b-2',
      code: 'B_T2_QC_DUC',
      shortLabel: 'T2',
      name: 'Tầng 2 · QC Ngoại Quan & Xưởng Đúc (Sáp)',
      levelIndex: 2,
      buildingId: 'bld-hcm-b',
      siteId: 'site-svg-hcm',
      description: 'Tầng hỗn hợp 2 xưởng: Phòng QC (phần 2) và Xưởng Đúc (phần 1).',
    },
    {
      id: 'fl-hcm-b-3',
      code: 'B_T3_DUC',
      shortLabel: 'T3',
      name: 'Tầng 3 · Xưởng Đúc Chân Không & Tẩy Axit',
      levelIndex: 3,
      buildingId: 'bld-hcm-b',
      siteId: 'site-svg-hcm',
      description: 'Khu vực nung, đúc chân không và cắt ti hoàn thiện.',
    },
    {
      id: 'fl-bd-a-1',
      code: 'BD_T1_XU',
      shortLabel: 'T1',
      name: 'Tầng 1 · Xưởng Xử Lý Bề Mặt',
      levelIndex: 1,
      buildingId: 'bld-bd-a',
      siteId: 'site-svg-bd',
      description: 'Toàn bộ dây chuyền mài thô, đánh bóng ly tâm & siêu âm.',
    },
    {
      id: 'fl-bd-a-2',
      code: 'BD_T2_PK_XM',
      shortLabel: 'T2',
      name: 'Tầng 2 · Phân Kim & Xi Mạ Rhodium',
      levelIndex: 2,
      buildingId: 'bld-bd-a',
      siteId: 'site-svg-bd',
      description: 'Tầng kỹ thuật hóa lý: Xưởng Phân Kim + Xi Mạ (phần 1).',
    },
    {
      id: 'fl-bd-a-3',
      code: 'BD_T3_XM_DT',
      shortLabel: 'T3',
      name: 'Tầng 3 · Xi Mạ Hoàn Thiện & Đào Tạo',
      levelIndex: 3,
      buildingId: 'bld-bd-a',
      siteId: 'site-svg-bd',
      description: 'Tầng kết hợp: Xưởng Xi Mạ (phần 2) và Xưởng Đào Tạo.',
    },
    {
      id: 'fl-hn-a-1',
      code: 'HN_T1_ALL',
      shortLabel: 'T1',
      name: 'Tầng 1 · Xưởng Gắn Đá & Tạo Mẫu 3D',
      levelIndex: 1,
      buildingId: 'bld-hn-a',
      siteId: 'site-svg-hn',
      description: 'Mặt bằng duy nhất của Khối Chế Tác Long Biên (tự ẩn Floor Switcher).',
    },
  ];

  // Assign every ProductionLine & Workcenter to its target Floor
  const lineFloorAssign = new Map<string, string>();
  const wcFloorAssign = new Map<string, string>();

  const unitLinesMap = new Map<string, ProductionLine[]>();
  for (const l of lines) {
    const arr = unitLinesMap.get(l.unitId);
    if (arr) arr.push(l);
    else unitLinesMap.set(l.unitId, [l]);
  }
  const unitStandaloneWcsMap = new Map<string, Workcenter[]>();
  for (const w of workcenters) {
    if (w.parentType === 'UNIT') {
      const arr = unitStandaloneWcsMap.get(w.unitId);
      if (arr) arr.push(w);
      else unitStandaloneWcsMap.set(w.unitId, [w]);
    }
  }

  // Helper to route Lines & Standalone WCs cleanly to floors
  const assignRange = (
    unitId: string,
    lineFloorIds: string[],
    standaloneFloorIds: string[]
  ) => {
    const uLines = unitLinesMap.get(unitId) ?? [];
    uLines.forEach((l, idx) => {
      const fid = lineFloorIds[Math.min(idx, lineFloorIds.length - 1)];
      lineFloorAssign.set(l.id, fid);
    });
    const uStandalone = unitStandaloneWcsMap.get(unitId) ?? [];
    uStandalone.forEach((w, idx) => {
      const fid = standaloneFloorIds[Math.min(idx, standaloneFloorIds.length - 1)];
      wcFloorAssign.set(w.id, fid);
    });
  };

  // HCM Building A
  assignRange('unit-ktct', ['fl-hcm-a-1', 'fl-hcm-a-1'], ['fl-hcm-a-1', 'fl-hcm-a-1']);
  assignRange(
    'unit-sx',
    ['fl-hcm-a-2', 'fl-hcm-a-2', 'fl-hcm-a-2', 'fl-hcm-a-3', 'fl-hcm-a-3'],
    ['fl-hcm-a-2', 'fl-hcm-a-2', 'fl-hcm-a-3', 'fl-hcm-a-3']
  );
  assignRange(
    'unit-htj',
    ['fl-hcm-a-3', 'fl-hcm-a-3', 'fl-hcm-a-4', 'fl-hcm-a-4'],
    ['fl-hcm-a-3', 'fl-hcm-a-4']
  );
  // HCM Building B
  assignRange('unit-kho', ['fl-hcm-b-1'], ['fl-hcm-b-1', 'fl-hcm-b-1', 'fl-hcm-b-1']);
  assignRange('unit-qc', ['fl-hcm-b-1', 'fl-hcm-b-2'], ['fl-hcm-b-1', 'fl-hcm-b-2', 'fl-hcm-b-2']);
  assignRange('unit-duc', ['fl-hcm-b-2', 'fl-hcm-b-3', 'fl-hcm-b-3'], ['fl-hcm-b-2', 'fl-hcm-b-3']);
  // BD VSIP
  assignRange('unit-xu', ['fl-bd-a-1', 'fl-bd-a-1', 'fl-bd-a-1', 'fl-bd-a-1'], ['fl-bd-a-1', 'fl-bd-a-1', 'fl-bd-a-1']);
  assignRange('unit-pk', ['fl-bd-a-2', 'fl-bd-a-2', 'fl-bd-a-2', 'fl-bd-a-2'], ['fl-bd-a-2', 'fl-bd-a-2']);
  assignRange('unit-xm', ['fl-bd-a-2', 'fl-bd-a-3', 'fl-bd-a-3'], ['fl-bd-a-2', 'fl-bd-a-3']);
  assignRange('unit-dt', ['fl-bd-a-3', 'fl-bd-a-3', 'fl-bd-a-3'], ['fl-bd-a-3', 'fl-bd-a-3']);
  // HN Long Biên (1 Floor)
  assignRange('unit-gd', ['fl-hn-a-1', 'fl-hn-a-1', 'fl-hn-a-1'], ['fl-hn-a-1', 'fl-hn-a-1']);
  assignRange('unit-tm3d', ['fl-hn-a-1', 'fl-hn-a-1'], ['fl-hn-a-1']);

  const floorDefMap = new Map(FLOOR_DEFS.map((f) => [f.id, f]));
  for (const l of lines) {
    const fid = lineFloorAssign.get(l.id)!;
    const fdef = floorDefMap.get(fid)!;
    l.floorId = fid;
    l.buildingId = fdef.buildingId;
  }
  for (const w of workcenters) {
    const fid =
      w.parentType === 'LINE' ? lineFloorAssign.get(w.parentId)! : wcFloorAssign.get(w.id)!;
    const fdef = floorDefMap.get(fid)!;
    w.floorId = fid;
    w.buildingId = fdef.buildingId;
  }

  // Build FloorLayouts + PhysicalZones cleanly (with exact CAD Unit 1 for fl-hcm-a-1)
  const floors: Floor[] = [];
  const physicalZones: PhysicalZone[] = [];
  const floorLayouts: Record<string, FloorLayout> = {};

  const unitMap = new Map(units.map((u) => [u.id, u]));
  const benchesByWcId = new Map<string, PhysicalBench[]>();
  for (const uLayout of Object.values(physicalLayouts)) {
    for (const b of uLayout.benches) {
      const arr = benchesByWcId.get(b.wcId);
      if (arr) arr.push(b);
      else benchesByWcId.set(b.wcId, [b]);
    }
  }
  const wcByLineMap = new Map<string, Workcenter[]>();
  for (const w of workcenters) {
    if (w.parentType === 'LINE') {
      const arr = wcByLineMap.get(w.parentId);
      if (arr) arr.push(w);
      else wcByLineMap.set(w.parentId, [w]);
    }
  }
  const wcById = new Map(workcenters.map((w) => [w.id, w]));

  for (const fdef of FLOOR_DEFS) {
    const floorWcs = workcenters.filter((w) => w.floorId === fdef.id);
    const floorLines = lines.filter((l) => l.floorId === fdef.id);
    const floorUnitIds = Array.from(new Set(floorWcs.map((w) => w.unitId)));

    // Special exact CAD floorplan for Tầng 1 Tòa A (Unit 1 KTCT)
    if (fdef.id === 'fl-hcm-a-1') {
      const cadUnit = unitMap.get('unit-ktct')!;
      const cadPhys = physicalLayouts['unit-ktct'];
      const lineFrames: Record<string, { x: number; y: number; w: number; h: number }> = {};
      const wcFrames: Record<string, { x: number; y: number; w: number; h: number }> = {};
      floorLines.forEach((l) => {
        lineFrames[l.id] = { x: l.x, y: l.y, w: l.w, h: l.h };
      });
      floorWcs.forEach((w) => {
        wcFrames[w.id] = { x: w.x, y: w.y, w: w.w, h: w.h };
      });

      const zone: PhysicalZone = {
        id: `zone-${fdef.id}-ktct`,
        code: 'ZONE_T1_KTCT',
        name: cadUnit.name,
        floorId: fdef.id,
        buildingId: fdef.buildingId,
        siteId: fdef.siteId,
        unitId: cadUnit.id,
        color: cadUnit.color,
        x: 100,
        y: 84,
        w: 2450,
        h: 896,
        lineIds: floorLines.map((l) => l.id),
        wcIds: floorWcs.map((w) => w.id),
      };
      physicalZones.push(zone);
      floorLines.forEach((l) => (l.physicalZoneId = zone.id));
      floorWcs.forEach((w) => (w.physicalZoneId = zone.id));

      floorLayouts[fdef.id] = {
        floorId: fdef.id,
        canvasWidth: cadUnit.canvasWidth,
        canvasHeight: cadUnit.canvasHeight,
        zones: [zone],
        elements: cadPhys.elements,
        benches: cadPhys.benches,
        lineFrames,
        wcFrames,
      };
      floors.push({
        id: fdef.id,
        code: fdef.code,
        shortLabel: fdef.shortLabel,
        name: fdef.name,
        levelIndex: fdef.levelIndex,
        buildingId: fdef.buildingId,
        siteId: fdef.siteId,
        canvasWidth: cadUnit.canvasWidth,
        canvasHeight: cadUnit.canvasHeight,
        configStatus: 'ACTIVE',
        description: fdef.description,
        unitIds: floorUnitIds,
      });
      continue;
    }

    // Multi-Unit / Multi-Floor deterministic floor placer (0 Seat/Bench/WC overlaps)
    const elements: PhysicalElement[] = [];
    const benches: PhysicalBench[] = [];
    const zones: PhysicalZone[] = [];
    const lineFrames: Record<string, { x: number; y: number; w: number; h: number }> = {};
    const wcFrames: Record<string, { x: number; y: number; w: number; h: number }> = {};

    const ZONE_MARGIN_X = 96;
    const ZONE_GAP = 56;
    const LINE_GAP = 32;
    const WC_GAP = 28;
    let zoneCursorX = ZONE_MARGIN_X;
    let floorMaxY = 640;

    // Left corridor features unique per floor
    elements.push(
      {
        id: `${fdef.id}-lift`,
        type: 'ROOM',
        x: 18,
        y: 88,
        w: 64,
        h: 150,
        label: fdef.levelIndex === 1 ? 'Cửa chính' : `Thang ${fdef.shortLabel}`,
      },
      {
        id: `${fdef.id}-sink-l`,
        type: 'SINK',
        x: 20,
        y: 268,
        w: 48,
        h: 136,
        label: 'Bồn rửa tay',
        orientation: 'VERTICAL',
      },
      {
        id: `${fdef.id}-arrow-l`,
        type: 'ARROW_UP',
        x: 36,
        y: 430,
        w: 24,
        h: 86,
      },
      {
        id: `${fdef.id}-amano`,
        type: 'AMANO',
        x: 112,
        y: 24,
        w: 76,
        h: 32,
        label: 'Amano',
      },
      {
        id: `${fdef.id}-roller`,
        type: 'ROLLER_DOOR',
        x: 214,
        y: 54,
        w: 120,
        h: 12,
        label: fdef.levelIndex > 1 ? 'Cửa thang hàng' : 'Cửa cuốn',
      }
    );

    floorUnitIds.forEach((uid, zIdx) => {
      const unitObj = unitMap.get(uid)!;
      const zLines = floorLines.filter((l) => l.unitId === uid);
      const zStandaloneWcs = floorWcs.filter(
        (w) => w.unitId === uid && w.parentType === 'UNIT'
      );
      const zoneId = `zone-${fdef.id}-${uid}`;
      const zWcIds: string[] = [];

      const zoneStartX = zoneCursorX;
      const zoneStartY = 88;
      let curLineY = zoneStartY + 34;
      let maxZoneRight = zoneStartX + 420;

      for (const line of zLines) {
        const lWcs = wcByLineMap.get(line.id) ?? [];
        const lStartX = zoneStartX + 18;
        let wcCursorX = lStartX + 20;
        const wcTopY = curLineY + 42;
        let lineRight = wcCursorX;
        let lineBottom = wcTopY + 180;

        for (const wc of lWcs) {
          const nextWcX = wcCursorX;
          const nextWcY = wcTopY;
          const dx = nextWcX - wc.x;
          const dy = nextWcY - wc.y;

          wcFrames[wc.id] = { x: nextWcX, y: nextWcY, w: wc.w, h: wc.h };
          wc.physicalZoneId = zoneId;
          zWcIds.push(wc.id);

          const wcBenches = benchesByWcId.get(wc.id) ?? [];
          for (const b of wcBenches) {
            benches.push({ ...b, x: b.x + dx, y: b.y + dy });
          }

          lineRight = Math.max(lineRight, nextWcX + wc.w);
          lineBottom = Math.max(lineBottom, nextWcY + wc.h);
          wcCursorX += wc.w + WC_GAP;
        }

        elements.push({
          id: `sup-${fdef.id}-${line.id}`,
          type: 'SUPERVISOR_DESK',
          x: lineRight + 16,
          y: wcTopY,
          w: 92,
          h: 46,
          label: 'Bàn tổ trưởng',
        });

        const lineW = Math.max(380, lineRight - lStartX + 124);
        const lineH = Math.max(200, lineBottom - curLineY + 22);
        lineFrames[line.id] = { x: lStartX, y: curLineY, w: lineW, h: lineH };
        line.physicalZoneId = zoneId;

        maxZoneRight = Math.max(maxZoneRight, lStartX + lineW + 18);
        curLineY += lineH + LINE_GAP;
      }

      // Standalone WCs on right wing of Zone
      let standaloneCursorY = zoneStartY + 34;
      if (zStandaloneWcs.length > 0) {
        const sX = zLines.length > 0 ? maxZoneRight + 16 : zoneStartX + 22;
        for (const wc of zStandaloneWcs) {
          const dx = sX - wc.x;
          const dy = standaloneCursorY - wc.y;
          wcFrames[wc.id] = { x: sX, y: standaloneCursorY, w: wc.w, h: wc.h };
          wc.physicalZoneId = zoneId;
          zWcIds.push(wc.id);

          const wcBenches = benchesByWcId.get(wc.id) ?? [];
          for (const b of wcBenches) {
            benches.push({ ...b, x: b.x + dx, y: b.y + dy });
          }

          maxZoneRight = Math.max(maxZoneRight, sX + wc.w + 22);
          standaloneCursorY += wc.h + WC_GAP;
        }
      }

      const zoneBottom = Math.max(curLineY + 12, standaloneCursorY + 16, 460);
      const zoneW = maxZoneRight - zoneStartX;
      const zoneH = zoneBottom - zoneStartY;

      const zone: PhysicalZone = {
        id: zoneId,
        code: `ZONE_${fdef.shortLabel}_${zIdx + 1}`,
        name: unitObj.name,
        floorId: fdef.id,
        buildingId: fdef.buildingId,
        siteId: fdef.siteId,
        unitId: uid,
        color: unitObj.color,
        x: zoneStartX,
        y: zoneStartY,
        w: zoneW,
        h: zoneH,
        lineIds: zLines.map((l) => l.id),
        wcIds: zWcIds,
      };
      zones.push(zone);
      physicalZones.push(zone);

      floorMaxY = Math.max(floorMaxY, zoneBottom + 96);
      zoneCursorX = maxZoneRight + ZONE_GAP;
    });

    const canvasW = Math.max(1060, zoneCursorX + 20);
    const canvasH = Math.max(640, floorMaxY);

    elements.push(
      { id: `${fdef.id}-wall-n`, type: 'WALL', x: 16, y: 66, w: canvasW - 32, h: 6 },
      { id: `${fdef.id}-wall-s`, type: 'WALL', x: 16, y: canvasH - 22, w: canvasW - 32, h: 6 },
      { id: `${fdef.id}-door-s`, type: 'DOOR', x: 240, y: canvasH - 26, w: 110, h: 12, label: 'Cửa thoát hiểm' },
      { id: `${fdef.id}-sort-s`, type: 'SORTING_TABLE', x: 420, y: canvasH - 76, w: 170, h: 42, label: `Bàn giao nhận ${fdef.shortLabel}` }
    );

    floorLayouts[fdef.id] = {
      floorId: fdef.id,
      canvasWidth: canvasW,
      canvasHeight: canvasH,
      zones,
      elements,
      benches,
      lineFrames,
      wcFrames,
    };

    floors.push({
      id: fdef.id,
      code: fdef.code,
      shortLabel: fdef.shortLabel,
      name: fdef.name,
      levelIndex: fdef.levelIndex,
      buildingId: fdef.buildingId,
      siteId: fdef.siteId,
      canvasWidth: canvasW,
      canvasHeight: canvasH,
      configStatus: 'ACTIVE',
      description: fdef.description,
      unitIds: floorUnitIds,
    });
  }

  // Propagate physical buildingId / floorId / physicalZoneId onto every Seat
  for (const s of seats) {
    const wc = wcById.get(s.wcId);
    if (wc) {
      s.buildingId = wc.buildingId;
      s.floorId = wc.floorId;
      s.physicalZoneId = wc.physicalZoneId;
    }
  }

  return {
    units,
    lines,
    workcenters,
    seats,
    workers,
    machines,
    manufacturingOrders,
    physicalLayouts,
    buildings,
    floors,
    physicalZones,
    floorLayouts,
  };
}

const GENERATED = buildSevagoDataset();

export const PRODUCTION_UNITS: ProductionUnit[] = GENERATED.units;
export const PRODUCTION_LINES: ProductionLine[] = GENERATED.lines;
export const WORKCENTERS: Workcenter[] = GENERATED.workcenters;
export const SEATS: Seat[] = GENERATED.seats;
export const WORKERS: Worker[] = GENERATED.workers;
export const MACHINES: Machine[] = GENERATED.machines;
export const MANUFACTURING_ORDERS: ManufacturingOrder[] = GENERATED.manufacturingOrders;
export const PHYSICAL_LAYOUTS: Record<string, UnitPhysicalLayout> = GENERATED.physicalLayouts;
export const BUILDINGS: Building[] = GENERATED.buildings;
export const FLOORS: Floor[] = GENERATED.floors;
export const PHYSICAL_ZONES: PhysicalZone[] = GENERATED.physicalZones;
export const FLOOR_LAYOUTS: Record<string, FloorLayout> = GENERATED.floorLayouts;
