import type {
  AccessColumn,
  AccessUser,
  Acl,
  Perm,
  PresetKind,
  ReportRow,
  Scope,
  YearAmounts,
} from './types';

export const DEFAULT_SUPER_TITLE = 'ব্যবস্থাপনা ও শাখা কর্তৃপক্ষের পরিপালন';
export const DEFAULT_DOC_TITLE =
  'বাংলাদেশ ব্যাংক কর্তৃক পরিচালিত বিশেষ পরিদর্শন প্রতিবেদনের পরিপালন প্রতিবেদন';
export const DEFAULT_DOC_META = 'সূত্র : DBI-1/B-2/2026/1429 · নির্ধারিত সময় : 2026-06-30';

export const SECTION_A = 'বৃহৎ ঋণ হিসাব পর্যালোচনা সমূহ';
export const SECTION_B = 'ঋণ বিতরণ/প্রতিশ্রুতি সংক্রান্ত তথ্য ও মন্তব্য';

export const initialYears = (): YearAmounts[] => [
  { year: '২০২২', classified: 500, cash: 500, other: 500 },
  { year: '২০২৩', classified: 620, cash: 620, other: 620 },
  { year: '২০২৪', classified: 740, cash: 740, other: 740 },
];

export const BASE_COLS: AccessColumn[] = [
  { key: 'branch', label: 'শাখা (Branch)' },
  { key: 'para', label: 'পৃষ্ঠা / অনুচ্ছেদ (Para)' },
  { key: 'irregularity', label: 'অনিয়ম (Irregularity)', long: true },
  { key: 'action', label: 'গৃহীত পদক্ষেপ (Action)', long: true },
  { key: 'classified', label: 'শ্রেণীকৃত ঋণ (per year)', yearly: true, numeric: true },
  { key: 'cash', label: 'নগদ আদায় (per year)', yearly: true, numeric: true },
  { key: 'other', label: 'অন্যান্য আদায় (per year)', yearly: true, numeric: true },
  { key: 'total', label: 'মোট আদায় (per year)', yearly: true, numeric: true, computed: true },
  { key: 'rate', label: 'আদায় হার (per year)', yearly: true, numeric: true, computed: true },
  { key: 'totalRecovered', label: 'মোট আদায় (row total)', numeric: true },
  { key: 'mgmt', label: 'ব্যবস্থাপনার বক্তব্য (Management)', long: true },
  { key: 'bb', label: 'BB মন্তব্য (BB Remark)', long: true },
  { key: 'verified', label: 'যাচাই সম্পন্ন (Verified)', checkbox: true },
];

export const USERS: AccessUser[] = [
  {
    id: 'rakib',
    name: 'Rakib Hasan',
    role: 'Branch Officer · রূপসী শাখা',
    initials: 'RH',
    branch: 'রূপসী শাখা',
  },
  {
    id: 'mahmud',
    name: 'Mahmud Karim',
    role: 'Data Entry · মতিঝিল শাখা',
    initials: 'MK',
    branch: 'মতিঝিল শাখা',
  },
  { id: 'nusrat', name: 'Nusrat Jahan', role: 'Compliance Officer · Head Office', initials: 'NJ', branch: null },
  { id: 'auditor', name: 'Fahim Ahmed', role: 'External Auditor · read-only', initials: 'FA', branch: null },
];

export const PRESETS: Record<
  PresetKind,
  { scope: Scope; canAddRows: boolean; cols: Record<string, Perm> }
> = {
  branch: {
    scope: 'OWN',
    canAddRows: true,
    cols: {
      branch: 'VIEW',
      para: 'VIEW',
      irregularity: 'VIEW',
      action: 'EDIT',
      classified: 'EDIT',
      cash: 'EDIT',
      other: 'EDIT',
      total: 'VIEW',
      rate: 'VIEW',
      totalRecovered: 'VIEW',
      mgmt: 'EDIT',
      bb: 'HIDE',
      verified: 'EDIT',
    },
  },
  compliance: {
    scope: 'ALL',
    canAddRows: false,
    cols: {
      branch: 'VIEW',
      para: 'VIEW',
      irregularity: 'VIEW',
      action: 'VIEW',
      classified: 'VIEW',
      cash: 'VIEW',
      other: 'VIEW',
      total: 'VIEW',
      rate: 'VIEW',
      totalRecovered: 'VIEW',
      mgmt: 'EDIT',
      bb: 'EDIT',
      verified: 'EDIT',
    },
  },
  entry: {
    scope: 'OWN',
    canAddRows: false,
    cols: {
      branch: 'VIEW',
      para: 'VIEW',
      irregularity: 'VIEW',
      action: 'EDIT',
      classified: 'EDIT',
      cash: 'EDIT',
      other: 'EDIT',
      total: 'HIDE',
      rate: 'HIDE',
      totalRecovered: 'HIDE',
      mgmt: 'HIDE',
      bb: 'HIDE',
      verified: 'HIDE',
    },
  },
  auditor: {
    scope: 'ALL',
    canAddRows: false,
    cols: {
      branch: 'VIEW',
      para: 'VIEW',
      irregularity: 'VIEW',
      action: 'VIEW',
      classified: 'VIEW',
      cash: 'VIEW',
      other: 'VIEW',
      total: 'VIEW',
      rate: 'VIEW',
      totalRecovered: 'VIEW',
      mgmt: 'HIDE',
      bb: 'HIDE',
      verified: 'VIEW',
    },
  },
};

export function accessAclDefault(): Record<string, Acl> {
  const colsOf = (k: PresetKind): Record<string, Perm> => ({ ...PRESETS[k].cols });
  return {
    rakib: { scope: 'OWN', rows: [], canAddRows: true, cols: colsOf('branch') },
    mahmud: { scope: 'OWN', rows: [], canAddRows: false, cols: colsOf('entry') },
    nusrat: { scope: 'ALL', rows: [], canAddRows: false, cols: colsOf('compliance') },
    auditor: { scope: 'ALL', rows: [], canAddRows: false, cols: colsOf('auditor') },
  };
}

export function accessRowsSeed(): ReportRow[] {
  const years = () => initialYears();
  return [
    {
      id: 'r1',
      section: SECTION_A,
      branch: 'রূপসী শাখা',
      para: '২৬(ক)',
      irregularity: '৫টি শাখার শ্রেণীকৃত ঋণের পরিমাণ BB-এর হিসাবের চেয়ে ৩৫২.২৫ কোটি টাকা বেশি।',
      action: 'শাখা কর্তৃক গৃহীত পদক্ষেপের নমুনা বর্ণনা।',
      years: years(),
      totalRecovered: 1250000,
      mgmt: '',
      bb: '',
      verified: false,
    },
    {
      id: 'r2',
      section: SECTION_A,
      branch: 'মতিঝিল শাখা',
      para: '২৬(ক)',
      irregularity: 'শ্রেণীকৃত ঋণের বিপরীতে নগদ আদায়ের হার প্রত্যাশার চেয়ে কম।',
      action: 'শাখা কর্তৃক গৃহীত পদক্ষেপের নমুনা বর্ণনা।',
      years: years(),
      totalRecovered: 1250000,
      mgmt: '',
      bb: '',
      verified: false,
    },
    {
      id: 'r3',
      section: SECTION_B,
      branch: 'রূপসী শাখা',
      para: '১০(খ)',
      irregularity: 'রূপসী শাখার পুনঃতফসিলি ঋণ অবশিষ্ট পাওনার বিপরীতে নগদ আদায়।',
      action: 'শাখা কর্তৃক গৃহীত পদক্ষেপের নমুনা বর্ণনা।',
      years: years(),
      totalRecovered: 1250000,
      mgmt: '',
      bb: '',
      verified: false,
    },
    {
      id: 'r4',
      section: SECTION_B,
      branch: 'মতিঝিল শাখা',
      para: '১০(খ)',
      irregularity: 'পুনঃতফসিলকৃত ঋণের কিস্তি আদায় সময়মতো হয়নি।',
      action: 'শাখা কর্তৃক গৃহীত পদক্ষেপের নমুনা বর্ণনা।',
      years: years(),
      totalRecovered: 1250000,
      mgmt: '',
      bb: '',
      verified: false,
    },
  ];
}

export const PERM_LABEL: Record<Perm, string> = {
  HIDE: 'Hidden',
  VIEW: 'View (read-only)',
  EDIT: 'Edit (writable)',
};
