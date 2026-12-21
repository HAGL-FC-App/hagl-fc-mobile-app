// Quy chuan 5 tab co dinh theo muc 2.1:
// 1. Trang chu (Home)
// 2. Tran dau (Matches)
// 3. Cua hang (Shop)
// 4. Doi tuyen (Team)
// 5. Tai khoan (Account)
export const MOBILE_TAB_ORDER = [
  { routeName: 'HomeTab', label: 'Trang chủ' },
  { routeName: 'MatchesTab', label: 'Trận đấu' },
  { routeName: 'ShopTab', label: 'Cửa hàng' },
  { routeName: 'TeamTab', label: 'Đội tuyển' },
  { routeName: 'AccountTab', label: 'Tài khoản' },
] as const;
