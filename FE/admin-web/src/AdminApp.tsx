import clubCrest from '../../src/assets/logos/hagl.png';
import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  CircleCheck,
  Clock3,
  Eye,
  FileText,
  LayoutDashboard,
  ListFilter,
  LogOut,
  MapPin,
  Menu,
  PackageSearch,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react';
import type {
  ActivityLog,
  AdminCompetition,
  AdminMatch,
  AdminMatchEvent,
  AdminMatchStatus,
  AdminNews,
  AdminNewsCategory,
  AdminOrder,
  AdminPlayer,
  AdminProduct,
  AdminProductCategory,
  AdminStaff,
  AdminTeam,
  AdminUserSession,
} from './services/adminApi';
import {
  adminApi,
  getAdminAccessToken,
  getStoredAdminUser,
} from './services/adminApi';
import { ContentManager } from './components/ContentManager';
import { TeamManager } from './components/TeamManager';
import { StoreManager } from './components/StoreManager';

type AdminPage =
  | 'dashboard'
  | 'content'
  | 'matches'
  | 'lineups'
  | 'store'
  | 'activity'
  | 'settings';

type MatchForm = {
  homeTeam: string;
  awayTeam: string;
  competition: string;
  round: string;
  date: string;
  time: string;
  venue: string;
  status: AdminMatchStatus;
};

type ResultForm = {
  homeScore: string;
  awayScore: string;
  minute: string;
  playerName: string;
  team: 'HOME' | 'AWAY';
  type: AdminMatchEvent['type'];
};

const pageInfo: Record<AdminPage, { title: string; subtitle: string }> = {
  dashboard: { title: 'Tổng quan', subtitle: 'Tình hình hoạt động HAGL Fan Club' },
  content: { title: 'Quản lý nội dung', subtitle: 'Bài viết, tin tức và khoảnh khắc' },
  matches: { title: 'Quản lý trận đấu', subtitle: 'Lịch thi đấu, kết quả và diễn biến' },
  lineups: { title: 'Quản lý đội hình', subtitle: 'Cầu thủ và đội hình thi đấu' },
  store: { title: 'Quản lý cửa hàng', subtitle: 'Sản phẩm, đơn hàng và tồn kho' },
  activity: { title: 'Phân quyền & Nhật ký', subtitle: 'Lịch sử thao tác quản trị chỉ đọc' },
  settings: { title: 'Cài đặt chung', subtitle: 'Cấu hình hệ thống Admin Portal' },
};

const navItems: { key: AdminPage; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'content', label: 'Quản lý nội dung', icon: FileText },
  { key: 'matches', label: 'Quản lý trận đấu', icon: CalendarDays },
  { key: 'lineups', label: 'Quản lý đội hình', icon: UsersRound },
  { key: 'store', label: 'Quản lý cửa hàng', icon: ShoppingBag },
  { key: 'activity', label: 'Phân quyền & Nhật ký', icon: ShieldCheck },
  { key: 'settings', label: 'Cài đặt chung', icon: Settings },
];

const statusNames: Record<AdminMatchStatus, string> = {
  UPCOMING: 'Sắp diễn ra',
  LIVE: 'Trực tiếp',
  FINISHED: 'Đã kết thúc',
  POSTPONED: 'Tạm hoãn',
  CANCELLED: 'Đã hủy',
};

const eventNames: Record<AdminMatchEvent['type'], string> = {
  GOAL: 'Bàn thắng',
  YELLOW_CARD: 'Thẻ vàng',
  RED_CARD: 'Thẻ đỏ',
  SUB: 'Thay người',
  VAR: 'VAR',
};

function ClubCrest() {
  return <img className="club-crest-image" src={clubCrest} alt="HAGL" />;
}

function getTeamMark(name: string) {
  if (/\bHAGL\b|Hoàng Anh Gia Lai|Hoang Anh Gia Lai/i.test(name)) return <ClubCrest />;
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value)
  );

function parseLocalDateTime(date: string, time: string) {
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  if ([year, month, day, hours, minutes].some((value) => !Number.isInteger(value))) return null;
  const value = new Date(year, month - 1, day, hours, minutes);
  if (
    value.getFullYear() !== year ||
    value.getMonth() !== month - 1 ||
    value.getDate() !== day ||
    value.getHours() !== hours ||
    value.getMinutes() !== minutes
  ) {
    return null;
  }
  return value;
}

const toForm = (match?: AdminMatch): MatchForm => ({
  homeTeam: match?.homeTeam ?? '',
  awayTeam: match?.awayTeam ?? '',
  competition: match?.competitionId ?? match?.competition ?? '',
  round: match?.round ?? '',
  date: match?.date
    ? `${new Date(match.date).getFullYear()}-${String(new Date(match.date).getMonth() + 1).padStart(2, '0')}-${String(new Date(match.date).getDate()).padStart(2, '0')}`
    : '',
  time: match?.date ? new Date(match.date).toTimeString().slice(0, 5) : '17:00',
  venue: match?.venue ?? '',
  status: match?.status ?? 'UPCOMING',
});

const messageFrom = (error: unknown) =>
  error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';

function EmptyNotice({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-notice">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="skeleton-list" aria-label="Đang tải dữ liệu">
      {Array.from({ length: count }, (_, index) => (
        <div className="skeleton-row" key={index}>
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className={`modal-card${wide ? ' modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Đóng" onClick={onClose}>
            <X size={19} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  danger = false,
  confirmDisabled = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  confirmDisabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="confirm-content">
        <div className={`confirm-icon${danger ? ' danger' : ''}`}>
          {danger ? <Trash2 size={22} /> : <AlertTriangle size={22} />}
        </div>
        <p>{description}</p>
        <div className="modal-actions">
          <button className="button button-outline" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            className={`button${danger ? ' button-danger' : ' button-primary'}`}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function AdminApp() {
  const [adminUser, setAdminUser] = useState<AdminUserSession | null>(() =>
    adminApi.isMockMode
      ? { id: 'admin-mock', fullName: 'Nguyễn Minh Anh', email: 'admin@haglfc.vn', role: 'ADMIN' }
      : getStoredAdminUser()
  );
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [page, setPage] = useState<AdminPage>('dashboard');
  const [matches, setMatches] = useState<AdminMatch[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [newsList, setNewsList] = useState<AdminNews[]>([]);
  const [newsCategories, setNewsCategories] = useState<AdminNewsCategory[]>([]);
  const [players, setPlayers] = useState<AdminPlayer[]>([]);
  const [staff, setStaff] = useState<AdminStaff[]>([]);
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [competitions, setCompetitions] = useState<AdminCompetition[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [productCategories, setProductCategories] = useState<AdminProductCategory[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminMatchStatus>('ALL');
  const [matchDialog, setMatchDialog] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<MatchForm>(toForm());
  const [initialForm, setInitialForm] = useState<MatchForm>(toForm());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [unsavedDialog, setUnsavedDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminMatch | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [detailTarget, setDetailTarget] = useState<AdminMatch | null>(null);
  const [resultTarget, setResultTarget] = useState<AdminMatch | null>(null);
  const [resultForm, setResultForm] = useState<ResultForm>({
    homeScore: '',
    awayScore: '',
    minute: '',
    playerName: '',
    team: 'HOME',
    type: 'GOAL',
  });
  const [resultEvents, setResultEvents] = useState<AdminMatchEvent[]>([]);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [resultError, setResultError] = useState('');
  const [activityDetail, setActivityDetail] = useState<ActivityLog | null>(null);
  const [activitySearch, setActivitySearch] = useState('');
  const [activityAction, setActivityAction] = useState('ALL');
  const [activityResult, setActivityResult] = useState<'ALL' | ActivityLog['result']>('ALL');
  const [activityDateFrom, setActivityDateFrom] = useState('');
  const [activityDateTo, setActivityDateTo] = useState('');
  const [toast, setToast] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthenticated = adminApi.isMockMode || Boolean(adminUser && getAdminAccessToken());

  const refresh = async () => {
    setPageError('');
    const [
      matchData,
      activityData,
      newsData,
      categoryData,
      playerData,
      staffData,
      teamData,
      compData,
      productData,
      productCatData,
      orderData,
    ] = await Promise.all([
      adminApi.listMatches(),
      adminApi.listActivities(),
      adminApi.listNews(),
      adminApi.listNewsCategories(),
      adminApi.listPlayers(),
      adminApi.listStaff(),
      adminApi.listTeams(),
      adminApi.listCompetitions(),
      adminApi.listProducts(),
      adminApi.listProductCategories(),
      adminApi.listOrders(),
    ]);
    setMatches(matchData);
    setActivities(activityData);
    setNewsList(newsData);
    setNewsCategories(categoryData);
    setPlayers(playerData);
    setStaff(staffData);
    setTeams(teamData);
    setCompetitions(compData);
    setProducts(productData);
    setProductCategories(productCatData);
    setOrders(orderData);
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [
          matchData,
          activityData,
          newsData,
          categoryData,
          playerData,
          staffData,
          teamData,
          compData,
          productData,
          productCatData,
          orderData,
        ] = await Promise.all([
          adminApi.listMatches(),
          adminApi.listActivities(),
          adminApi.listNews(),
          adminApi.listNewsCategories(),
          adminApi.listPlayers(),
          adminApi.listStaff(),
          adminApi.listTeams(),
          adminApi.listCompetitions(),
          adminApi.listProducts(),
          adminApi.listProductCategories(),
          adminApi.listOrders(),
        ]);
        if (active) {
          setMatches(matchData);
          setActivities(activityData);
          setNewsList(newsData);
          setNewsCategories(categoryData);
          setPlayers(playerData);
          setStaff(staffData);
          setTeams(teamData);
          setCompetitions(compData);
          setProducts(productData);
          setProductCategories(productCatData);
          setOrders(orderData);
        }
      } catch (error) {
        if (active) setPageError(messageFrom(error));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleAdminLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Vui lòng nhập email và mật khẩu quản trị.');
      return;
    }
    setLoginLoading(true);
    setLoginError('');
    try {
      const user = await adminApi.login(loginEmail.trim(), loginPassword);
      setAdminUser(user);
      setLoginPassword('');
    } catch (error) {
      setLoginError(messageFrom(error));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    await adminApi.logout();
    if (!adminApi.isMockMode) {
      setAdminUser(null);
    }
  };

  const openMatchDetail = async (match: AdminMatch) => {
    setDetailTarget(match);
    if (!adminApi.isMockMode) {
      try {
        const detailed = await adminApi.getMatchDetail(match.id);
        setDetailTarget(detailed);
      } catch {
        // Keep list snapshot if detail fetch fails
      }
    }
  };

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredMatches = useMemo(
    () =>
      matches.filter((match) => {
        const matchesFilter = statusFilter === 'ALL' || match.status === statusFilter;
        const haystack =
          `${match.homeTeam} ${match.awayTeam} ${match.competition} ${match.round}`.toLowerCase();
        return matchesFilter && haystack.includes(search.toLowerCase());
      }),
    [matches, search, statusFilter]
  );

  const filteredActivities = useMemo(
    () =>
      activities.filter((log) => {
        const haystack = `${log.actor} ${log.action} ${log.target}`.toLowerCase();
        return (
          haystack.includes(activitySearch.toLowerCase()) &&
          (activityAction === 'ALL' || log.action === activityAction) &&
          (activityResult === 'ALL' || log.result === activityResult) &&
          (!activityDateFrom || log.timestamp.slice(0, 10) >= activityDateFrom) &&
          (!activityDateTo || log.timestamp.slice(0, 10) <= activityDateTo)
        );
      }),
    [activities, activityAction, activityDateFrom, activityDateTo, activityResult, activitySearch]
  );

  const showToast = (message: string) => setToast(message);
  const goTo = (nextPage: AdminPage) => {
    setPage(nextPage);
    setMobileMenuOpen(false);
  };

  const openMatchForm = (kind: 'create' | 'edit', match?: AdminMatch) => {
    const nextForm = toForm(match);
    setForm(nextForm);
    setInitialForm(nextForm);
    setFormErrors({});
    setMatchDialog(kind);
  };

  const closeMatchForm = () => {
    if (JSON.stringify(form) !== JSON.stringify(initialForm)) {
      setUnsavedDialog(true);
      return;
    }
    setMatchDialog(null);
  };

  const requestDelete = (match: AdminMatch) => {
    setDeleteError('');
    setDeleteTarget(match);
  };

  const submitMatch = async (event: FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    for (const [field, label] of [
      ['homeTeam', 'Đội nhà'],
      ['awayTeam', 'Đội khách'],
      ['competition', 'Giải đấu'],
      ['date', 'Ngày thi đấu'],
      ['time', 'Giờ thi đấu'],
      ['venue', 'Sân vận động'],
    ]) {
      if (!form[field as keyof MatchForm].trim()) errors[field] = `${label} không được để trống.`;
    }
    if (form.homeTeam.trim() && form.homeTeam.trim() === form.awayTeam.trim()) {
      errors.awayTeam = 'Đội nhà và đội khách phải khác nhau.';
    }
    if (!/^(?:vòng\s*)?[1-9]\d*$/i.test(form.round.trim()) ||
        Number(form.round.trim().replace(/^vòng\s*/i, '')) > 2147483647) {
      errors.round = 'Nhập số vòng hợp lệ, ví dụ 14.';
    }
    const matchDate = parseLocalDateTime(form.date, form.time);
    if (form.date && form.time && !matchDate) {
      errors.date = 'Ngày giờ thi đấu không hợp lệ.';
    }
    if (!online) errors.form = 'Không có kết nối Internet. Trận đấu chưa được lưu.';
    if (Object.keys(errors).length) {
      setFormErrors(errors);
      return;
    }
    if (!matchDate) {
      setFormErrors({ date: 'Ngày giờ thi đấu không hợp lệ.' });
      return;
    }

    setSaving(true);
    try {
      const current = matchDialog === 'edit' ? detailTarget : null;
      const selectedHome = teams.find((t) => t.name === form.homeTeam.trim());
      const selectedAway = teams.find((t) => t.name === form.awayTeam.trim());
      const selectedComp = competitions.find((c) => c.id === form.competition.trim());
      const saved: AdminMatch = {
        id: current?.id ?? `new-${Date.now()}`,
        homeTeamId: selectedHome?.id ?? current?.homeTeamId,
        awayTeamId: selectedAway?.id ?? current?.awayTeamId,
        competitionId: selectedComp?.id ?? current?.competitionId,
        homeTeam: form.homeTeam.trim(),
        awayTeam: form.awayTeam.trim(),
        competition: selectedComp?.name ?? current?.competition ?? form.competition.trim(),
        round: form.round.trim(),
        date: matchDate.toISOString(),
        venue: form.venue.trim(),
        status: form.status,
        homeScore: current?.homeScore,
        awayScore: current?.awayScore,
        events: current?.events ?? [],
        publishedToFanApp: current?.publishedToFanApp ?? false,
        isSimulation: adminApi.isMockMode,
      };
      await adminApi.saveMatch(saved);
      await refresh();
      setMatchDialog(null);
      setDetailTarget(null);
      showToast(matchDialog === 'create' ? 'Đã tạo trận đấu.' : 'Đã lưu thay đổi.');
    } catch (error) {
      setFormErrors({ form: `${messageFrom(error)} Dữ liệu chưa được lưu.` });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if (!online) {
      setDeleteError('Không có kết nối Internet. Trận đấu chưa bị xóa.');
      return;
    }
    try {
      await adminApi.deleteMatch(deleteTarget);
      await refresh();
      setDeleteTarget(null);
      setDetailTarget(null);
      showToast('Đã xóa trận đấu.');
    } catch (error) {
      setDeleteError(`${messageFrom(error)} Trận đấu chưa bị xóa.`);
    }
  };

  const openResultForm = (match: AdminMatch) => {
    setResultTarget(match);
    setResultForm({
      homeScore: String(match.homeScore ?? 0),
      awayScore: String(match.awayScore ?? 0),
      minute: '',
      playerName: '',
      team: 'HOME',
      type: 'GOAL',
    });
    setResultEvents([...match.events]);
    setEditingEventId(null);
    setResultError('');
  };

  const addResultEvent = () => {
    const minute = Number(resultForm.minute);
    if (!resultForm.playerName.trim() || !Number.isInteger(minute) || minute < 0 || minute > 130) {
      setResultError('Nhập tên cầu thủ và phút sự kiện hợp lệ (0–130).');
      return;
    }
    const updatedEvent: AdminMatchEvent = {
      id: editingEventId ?? `event-${Date.now()}`,
      type: resultForm.type,
      minute,
      playerName: resultForm.playerName.trim(),
      team: resultForm.team,
    };
    setResultEvents((events) =>
      editingEventId
        ? events.map((item) => (item.id === editingEventId ? updatedEvent : item))
        : [...events, updatedEvent]
    );
    setEditingEventId(null);
    setResultForm((current) => ({ ...current, minute: '', playerName: '' }));
    setResultError('');
  };

  const saveResult = async (event: FormEvent) => {
    event.preventDefault();
    if (!resultTarget) return;
    const homeScore = Number(resultForm.homeScore);
    const awayScore = Number(resultForm.awayScore);
    if (
      !Number.isInteger(homeScore) ||
      !Number.isInteger(awayScore) ||
      homeScore < 0 ||
      awayScore < 0
    ) {
      setResultError('Tỷ số phải là số nguyên không âm.');
      return;
    }
    if (!online) {
      setResultError('Không có kết nối Internet. Kết quả chưa được lưu.');
      return;
    }
    try {
      const updated = await adminApi.saveResult({
        ...resultTarget,
        status: 'FINISHED',
        homeScore,
        awayScore,
        events: [...resultEvents].sort((a, b) => a.minute - b.minute),
        publishedToFanApp: false,
      });
      await refresh();
      setResultTarget(null);
      setDetailTarget(updated);
      showToast('Đã lưu kết quả ở trạng thái nháp, chưa xuất bản lên Fan App.');
    } catch (error) {
      setResultError(`${messageFrom(error)} Kết quả chưa được lưu.`);
    }
  };

  const publishResult = async (match: AdminMatch) => {
    if (!online) {
      showToast('Không có kết nối Internet. Kết quả chưa được xuất bản.');
      return;
    }
    try {
      const updated = await adminApi.publishMatch(match);
      await refresh();
      setDetailTarget(updated);
      showToast('Đã xuất bản kết quả lên Fan App.');
    } catch (error) {
      showToast(`${messageFrom(error)} Kết quả chưa được xuất bản.`);
    }
  };

  const title = pageInfo[page];
  const pendingNews = newsList.filter((item) => item.status === 'DRAFT');
  const adminInitials = (adminUser?.fullName ?? 'MA')
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0F172A',
          padding: 20,
        }}
      >
        <section className="modal-card" style={{ maxWidth: 420, width: '100%' }}>
          <header className="modal-header">
            <div>
              <strong style={{ color: '#F59E0B', fontSize: 12 }}>HAGL FAN CLUB</strong>
              <h2 style={{ marginTop: 4 }}>Đăng nhập Admin Portal</h2>
            </div>
            <div className="brand-crest"><ClubCrest /></div>
          </header>
          <form className="form-content" onSubmit={(e) => void handleAdminLogin(e)}>
            <Field label="Email quản trị" required>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@haglfc.vn"
              />
            </Field>
            <Field label="Mật khẩu" required>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
              />
            </Field>
            {loginError ? <div className="inline-error">{loginError}</div> : null}
            <button type="submit" className="button button-primary" disabled={loginLoading}>
              {loginLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      {mobileMenuOpen ? <button className="mobile-backdrop" onClick={() => setMobileMenuOpen(false)} /> : null}
      <aside className={`sidebar${mobileMenuOpen ? ' sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-crest"><ClubCrest /></div>
          <div>
            <strong>HAGL FAN CLUB</strong>
            <span>ADMIN PORTAL</span>
          </div>
          <button className="icon-button sidebar-close" aria-label="Đóng menu" onClick={() => setMobileMenuOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav" aria-label="Điều hướng chính">
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`nav-item${page === key ? ' active' : ''}`}
              onClick={() => goTo(key)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {key === 'activity' ? <span className="nav-dot" /> : null}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="club-card">
            <div className="club-card-icon"><Shield size={17} /></div>
            <div><strong>HAGL Fan Club</strong><span>Gói quản trị viên</span></div>
          </div>
          <div className="admin-profile">
            <div className="avatar">{adminInitials || 'AD'}</div>
            <div className="profile-copy">
              <strong>{adminUser?.fullName ?? 'Admin HAGL'}</strong>
              <span>Super Admin</span>
            </div>
            <button
              className="icon-button profile-menu"
              aria-label="Đăng xuất"
              title="Đăng xuất"
              onClick={() => void handleAdminLogout()}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" aria-label="Mở menu" onClick={() => setMobileMenuOpen(true)}>
            <Menu size={20} />
          </button>
          <label className="global-search">
            <Search size={17} />
            <input
              aria-label="Tìm kiếm"
              placeholder="Tìm kiếm nội dung..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              ref={searchRef}
            />
            <kbd>⌘ K</kbd>
          </label>
          <div className={`connection-status${online ? '' : ' offline'}`}>
            <span />
            {online ? 'Hệ thống hoạt động' : 'Mất kết nối'}
          </div>
          {adminApi.isMockMode ? <span className="demo-mode">MOCK DATA</span> : null}
          <button className="button button-primary quick-create" onClick={() => openMatchForm('create')}>
            <Plus size={17} /> Tạo mới
          </button>
          <div className="notification-wrap">
            <button
              className="icon-button notification-button"
              aria-label="Thông báo"
              onClick={() => setShowNotifications((show) => !show)}
            >
              <Bell size={19} />{adminApi.isMockMode ? <i /> : null}
            </button>
            {showNotifications ? (
              <div className="notification-popover">
                <strong>Thông báo</strong>
                {adminApi.isMockMode ? (
                  <>
                    <p><span className="notification-mark" /> 2 nội dung đang chờ duyệt</p>
                    <p><span className="notification-mark warning-mark" /> Kiểm tra tồn kho Store</p>
                    <button className="text-button" onClick={() => { goTo('content'); setShowNotifications(false); }}>
                      Mở quản lý nội dung
                    </button>
                  </>
                ) : (
                  <p>Chưa có API thông báo quản trị.</p>
                )}
              </div>
            ) : null}
          </div>
          <button className="top-avatar" aria-label="Tài khoản Admin">MA</button>
        </header>

        {!online ? (
          <div className="offline-banner">
            <AlertTriangle size={16} />
            Không có kết nối Internet. Mọi thay đổi chưa đồng bộ sẽ không được lưu.
            <button className="text-button" onClick={() => void refresh()}>Thử lại</button>
          </div>
        ) : null}

        <main className="main-content">
          <div className="page-heading">
            <div>
              <div className="breadcrumb">HAGL FAN CLUB <span>/</span> {title.title.toUpperCase()}</div>
              <h1>{title.title}</h1>
              <p>{title.subtitle}</p>
            </div>
            {page === 'matches' ? (
              <button className="button button-primary" onClick={() => openMatchForm('create')}>
                <Plus size={17} /> Thêm trận đấu
              </button>
            ) : page === 'activity' ? (
              <span className="read-only-badge"><ShieldCheck size={15} /> Nhật ký chỉ đọc</span>
            ) : null}
          </div>

          {pageError ? (
            <div className="error-banner" role="alert">
              <AlertTriangle size={18} /><span>{pageError}</span>
              <button className="icon-button" aria-label="Đóng thông báo lỗi" onClick={() => setPageError('')}><X size={17} /></button>
            </div>
          ) : null}

          {page === 'dashboard' ? (
            <Dashboard
              loading={loading}
              isMockMode={adminApi.isMockMode}
              matches={matches}
              newsCount={newsList.length}
              playersCount={players.length}
              productsCount={products.length}
              approvals={pendingNews}
              onNavigate={goTo}
              onApprove={async (item) => {
                if (!online) {
                  setPageError('Không có kết nối Internet. Nội dung chưa được duyệt.');
                  return;
                }
                try {
                  await adminApi.setNewsPublished(item, true);
                  await refresh();
                  showToast('Đã duyệt và xuất bản bài viết.');
                } catch (error) {
                  setPageError(messageFrom(error));
                }
              }}
              onOpenMatch={(match) => void openMatchDetail(match)}
              onRetry={() => {
                setLoading(true);
                void refresh().catch((error) => setPageError(messageFrom(error))).finally(() => setLoading(false));
              }}
            />
          ) : null}
          {page === 'content' ? (
            <ContentManager
              news={newsList}
              categories={newsCategories}
              loading={loading}
              online={online}
              onReload={refresh}
              onToast={showToast}
            />
          ) : null}
          {page === 'matches' ? (
            <MatchesPage
              matches={filteredMatches}
              loading={loading}
              search={search}
              onSearch={setSearch}
              statusFilter={statusFilter}
              onStatusChange={setStatusFilter}
              onOpen={(match) => void openMatchDetail(match)}
              onEdit={(match) => { setDetailTarget(match); openMatchForm('edit', match); }}
              onDelete={requestDelete}
              onCreate={() => openMatchForm('create')}
            />
          ) : null}
          {page === 'lineups' ? (
            <TeamManager
              players={players}
              staff={staff}
              matches={matches}
              loading={loading}
              online={online}
              onReload={refresh}
              onToast={showToast}
            />
          ) : null}
          {page === 'activity' ? (
            <ActivityPage
              activities={filteredActivities}
              loading={loading}
              search={activitySearch}
              action={activityAction}
              result={activityResult}
              dateFrom={activityDateFrom}
              dateTo={activityDateTo}
              onSearch={setActivitySearch}
              onAction={setActivityAction}
              onResult={setActivityResult}
              onDateFrom={setActivityDateFrom}
              onDateTo={setActivityDateTo}
              onOpen={setActivityDetail}
            />
          ) : null}
          {page === 'store' ? (
            <StoreManager
              products={products}
              categories={productCategories}
              orders={orders}
              loading={loading}
              online={online}
              onReload={refresh}
              onToast={showToast}
            />
          ) : null}
          {page === 'settings' ? (
            <ModulePlaceholder page={page} onMatches={() => goTo('matches')} />
          ) : null}
        </main>
      </div>

      {matchDialog ? (
        <Modal
          title={matchDialog === 'create' ? 'Thêm trận đấu' : 'Chỉnh sửa trận đấu'}
          onClose={closeMatchForm}
          wide
        >
          <form className="form-content" onSubmit={(event) => void submitMatch(event)} noValidate>
            <div className="form-grid">
              <Field label="Đội nhà" required error={formErrors.homeTeam}>
                {teams.length > 0 ? (
                  <select value={form.homeTeam} onChange={(event) => setForm({ ...form, homeTeam: event.target.value })}>
                    <option value="">-- Chọn đội nhà --</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.name}>{team.name}</option>
                    ))}
                  </select>
                ) : (
                  <input value={form.homeTeam} onChange={(event) => setForm({ ...form, homeTeam: event.target.value })} placeholder="Ví dụ: Hoàng Anh Gia Lai" />
                )}
              </Field>
              <Field label="Đội khách" required error={formErrors.awayTeam}>
                {teams.length > 0 ? (
                  <select value={form.awayTeam} onChange={(event) => setForm({ ...form, awayTeam: event.target.value })}>
                    <option value="">-- Chọn đội khách --</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.name}>{team.name}</option>
                    ))}
                  </select>
                ) : (
                  <input value={form.awayTeam} onChange={(event) => setForm({ ...form, awayTeam: event.target.value })} placeholder="Tên đội khách" />
                )}
              </Field>
              <Field label="Giải đấu" required error={formErrors.competition}>
                {competitions.length > 0 ? (
                  <select value={form.competition} onChange={(event) => setForm({ ...form, competition: event.target.value })}>
                    <option value="">-- Chọn giải đấu --</option>
                    {competitions.map((comp) => (
                      <option key={comp.id} value={comp.id}>{comp.name} ({comp.season})</option>
                    ))}
                  </select>
                ) : (
                  <input value={form.competition} onChange={(event) => setForm({ ...form, competition: event.target.value })} placeholder="LPBank V.League 1" />
                )}
              </Field>
              <Field label="Vòng đấu" required error={formErrors.round}>
                <input value={form.round} onChange={(event) => setForm({ ...form, round: event.target.value })} placeholder="Vòng 14" />
              </Field>
              <Field label="Ngày thi đấu" required error={formErrors.date}>
                <input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
              </Field>
              <Field label="Giờ thi đấu" required error={formErrors.time}>
                <input type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} />
              </Field>
              <Field label="Sân vận động" required error={formErrors.venue}>
                <input value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} placeholder="SVĐ Pleiku, Gia Lai" />
              </Field>
              <Field label="Trạng thái ban đầu">
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as AdminMatchStatus })}>
                  <option value="UPCOMING">Sắp diễn ra</option>
                  <option value="LIVE" disabled={adminApi.isMockMode}>Trực tiếp (yêu cầu nguồn cập nhật)</option>
                  <option value="FINISHED">Đã kết thúc</option>
                  <option value="POSTPONED">Tạm hoãn</option>
                  <option value="CANCELLED">Đã hủy</option>
                </select>
              </Field>
            </div>
            {formErrors.form ? <div className="inline-error">{formErrors.form}</div> : null}
            {adminApi.isMockMode ? <p className="mock-note">Chế độ dữ liệu mô phỏng: trận mới chưa được đồng bộ lên Fan App.</p> : null}
            <div className="modal-actions">
              <button type="button" className="button button-outline" onClick={closeMatchForm}>Hủy</button>
              <button type="submit" className="button button-primary" disabled={saving}>
                <Check size={16} /> {saving ? 'Đang lưu...' : matchDialog === 'create' ? 'Lưu trận đấu' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {unsavedDialog ? (
        <ConfirmDialog
          title="Rời trang khi chưa lưu?"
          description="Các thay đổi bạn vừa nhập sẽ bị mất nếu rời khỏi biểu mẫu."
          cancelLabel="Tiếp tục chỉnh sửa"
          confirmLabel="Rời trang và bỏ thay đổi"
          onCancel={() => setUnsavedDialog(false)}
          onConfirm={() => { setUnsavedDialog(false); setMatchDialog(null); }}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Xóa trận đấu?"
          description={`${deleteError || `Bạn có chắc muốn xóa trận ${deleteTarget.homeTeam} vs ${deleteTarget.awayTeam}? Thao tác này không thể hoàn tác.`}${!online ? ' Dữ liệu chưa được lưu do mất kết nối.' : ''}`}
          confirmLabel="Xóa trận đấu"
          danger
          confirmDisabled={!online}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}

      {resultTarget ? (
        <Modal title="Cập nhật kết quả" onClose={() => setResultTarget(null)} wide>
          <form className="form-content" onSubmit={(event) => void saveResult(event)}>
            <div className="score-entry">
              <span>{resultTarget.homeTeam}</span>
              <input aria-label="Tỷ số đội nhà" type="number" min="0" value={resultForm.homeScore} onChange={(event) => setResultForm({ ...resultForm, homeScore: event.target.value })} />
              <b>—</b>
              <input aria-label="Tỷ số đội khách" type="number" min="0" value={resultForm.awayScore} onChange={(event) => setResultForm({ ...resultForm, awayScore: event.target.value })} />
              <span>{resultTarget.awayTeam}</span>
            </div>
            <div className="section-divider">
              <strong>Diễn biến trận đấu</strong>
              <span>Thẻ, bàn thắng, thay người và VAR</span>
            </div>
            <div className="event-form">
              <Field label="Loại sự kiện">
                <select value={resultForm.type} onChange={(event) => setResultForm({ ...resultForm, type: event.target.value as AdminMatchEvent['type'] })}>
                  {Object.entries(eventNames).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                </select>
              </Field>
              <Field label="Phút">
                <input type="number" min="0" max="130" value={resultForm.minute} onChange={(event) => setResultForm({ ...resultForm, minute: event.target.value })} placeholder="45" />
              </Field>
              <Field label="Cầu thủ / nội dung">
                <input value={resultForm.playerName} onChange={(event) => setResultForm({ ...resultForm, playerName: event.target.value })} placeholder="Tên cầu thủ hoặc mô tả" />
              </Field>
              <Field label="Đội">
                <select value={resultForm.team} onChange={(event) => setResultForm({ ...resultForm, team: event.target.value as 'HOME' | 'AWAY' })}>
                  <option value="HOME">{resultTarget.homeTeam}</option>
                  <option value="AWAY">{resultTarget.awayTeam}</option>
                </select>
              </Field>
            </div>
            <button type="button" className="button button-outline add-event" onClick={addResultEvent}>
              {editingEventId ? <Check size={15} /> : <Plus size={15} />}
              {editingEventId ? 'Cập nhật sự kiện' : 'Thêm sự kiện'}
            </button>
            {resultEvents.length ? (
              <div className="event-list">
                {resultEvents.map((item) => (
                  <div className="event-list-row" key={item.id}>
                    <span className="event-minute">{item.minute}'</span>
                    <span>{eventNames[item.type]} · {item.playerName}</span>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Sửa sự kiện"
                      onClick={() => {
                        setEditingEventId(item.id);
                        setResultForm({
                          ...resultForm,
                          minute: String(item.minute),
                          playerName: item.playerName,
                          team: item.team,
                          type: item.type,
                        });
                      }}
                    ><Pencil size={14} /></button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Xóa sự kiện"
                      onClick={() => {
                        setResultEvents((events) => events.filter((event) => event.id !== item.id));
                        if (editingEventId === item.id) setEditingEventId(null);
                      }}
                    ><Trash2 size={15} /></button>
                  </div>
                ))}
              </div>
            ) : null}
            {resultError ? <div className="inline-error">{resultError}</div> : null}
            <p className="mock-note">Lưu kết quả không tự động xuất bản lên Fan App.</p>
            <div className="modal-actions">
              <button type="button" className="button button-outline" onClick={() => setResultTarget(null)}>Hủy</button>
              <button type="submit" className="button button-primary"><Check size={16} /> Lưu kết quả</button>
            </div>
          </form>
        </Modal>
      ) : null}

      {detailTarget && !resultTarget ? (
        <Modal title="Chi tiết trận đấu" onClose={() => setDetailTarget(null)} wide>
          <MatchDetail
            match={detailTarget}
            onEdit={() => openMatchForm('edit', detailTarget)}
            onResult={() => openResultForm(detailTarget)}
            onDelete={() => requestDelete(detailTarget)}
            onPublish={() => void publishResult(detailTarget)}
          />
        </Modal>
      ) : null}

      {activityDetail ? (
        <Modal title="Chi tiết nhật ký" onClose={() => setActivityDetail(null)}>
          <div className="activity-detail">
            <span className="log-id">{activityDetail.id}</span>
            <DetailLine label="Người thực hiện" value={activityDetail.actor} />
            <DetailLine label="Thời gian" value={formatDate(activityDetail.timestamp)} />
            <DetailLine label="Loại thao tác" value={activityDetail.action} />
            <DetailLine label="Đối tượng" value={activityDetail.target} />
            <DetailLine label="Kết quả" value={activityDetail.result === 'SUCCESS' ? 'Thành công' : 'Thất bại'} />
            <div className="diff-block">
              <div><strong>Dữ liệu trước thay đổi</strong><p>{activityDetail.before ?? 'Không có dữ liệu trước thay đổi.'}</p></div>
              <div><strong>Dữ liệu sau thay đổi</strong><p>{activityDetail.after ?? 'Không có dữ liệu sau thay đổi.'}</p></div>
            </div>
            <div className="modal-actions"><button className="button button-outline" onClick={() => setActivityDetail(null)}>Đóng</button></div>
          </div>
        </Modal>
      ) : null}

      {toast ? <div className="toast"><CircleCheck size={18} /> {toast}</div> : null}
    </div>
  );
}

function Dashboard({
  loading,
  isMockMode,
  matches,
  newsCount,
  playersCount,
  productsCount,
  approvals,
  onNavigate,
  onApprove,
  onOpenMatch,
  onRetry,
}: {
  loading: boolean;
  isMockMode: boolean;
  matches: AdminMatch[];
  newsCount: number;
  playersCount: number;
  productsCount: number;
  approvals: AdminNews[];
  onNavigate: (page: AdminPage) => void;
  onApprove: (item: AdminNews) => Promise<void>;
  onOpenMatch: (match: AdminMatch) => void;
  onRetry: () => void;
}) {
  const liveMatch = matches.find((match) => match.status === 'LIVE' && !match.isSimulation);
  const metrics = [
    { label: 'Bài viết & Story', value: String(newsCount), change: isMockMode ? 'Mock' : 'Từ hệ thống', icon: <FileText size={19} />, color: 'blue', page: 'content' as AdminPage },
    { label: 'Trận đấu', value: String(matches.length), change: isMockMode ? 'Mùa giải 2026' : 'Từ hệ thống', icon: <CalendarDays size={19} />, color: 'gold', page: 'matches' as AdminPage },
    { label: 'Cầu thủ & đội hình', value: String(playersCount), change: 'Đội hình chính', icon: <UsersRound size={19} />, color: 'green', page: 'lineups' as AdminPage },
    { label: 'Sản phẩm Store', value: String(productsCount), change: 'Từ hệ thống', icon: <ShoppingBag size={19} />, color: 'violet', page: 'store' as AdminPage },
  ];

  return (
    <div className="dashboard-grid">
      <section className="metric-grid">
        {metrics.map((metric) => (
          <button className="metric-card" key={metric.label} onClick={() => onNavigate(metric.page)}>
            <div className="metric-top"><span className={`metric-icon ${metric.color}`}>{metric.icon}</span><ArrowUpRight size={16} /></div>
              <span className="metric-label">{metric.label}</span>
              <div className="metric-bottom">
                <strong className={loading ? 'metric-value-skeleton' : ''}>{loading ? '' : metric.value}</strong>
                <span>{loading ? '' : metric.change}</span>
              </div>
          </button>
        ))}
      </section>

      <section className="panel command-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">MATCHDAY</div><h2>Matchday Command Center</h2></div>
          <div className="panel-heading-actions">
            <button className="icon-button" aria-label="Thử tải lại dữ liệu" onClick={onRetry}><RefreshCw size={15} /></button>
            <button className="button button-outline button-small" onClick={() => onNavigate('matches')}>Match Management <ArrowUpRight size={14} /></button>
          </div>
        </div>
        {loading ? <SkeletonRows count={2} /> : liveMatch ? (
          <button className="live-match" onClick={() => onOpenMatch(liveMatch)}>
            <div className="live-meta"><span className="live-chip"><i /> LIVE {liveMatch.isSimulation ? '· MÔ PHỎNG' : ''}</span><span>{liveMatch.competition} · {liveMatch.round}</span></div>
            <div className="live-teams">
              <div className="live-team"><span className="team-crest">{getTeamMark(liveMatch.homeTeam)}</span><strong>{liveMatch.homeTeam}</strong></div>
              <strong className="live-score">{liveMatch.homeScore ?? '—'} <i>:</i> {liveMatch.awayScore ?? '—'}</strong>
              <div className="live-team away"><strong>{liveMatch.awayTeam}</strong><span className="team-crest away-crest">{getTeamMark(liveMatch.awayTeam)}</span></div>
            </div>
            <div className="live-footer">
              <span>
                <Clock3 size={14} />{' '}
                {liveMatch.minute ? `Phút ${liveMatch.minute}'` : 'Chưa có phút thi đấu'}
              </span>
              <span>
                <Activity size={14} /> {liveMatch.events.filter((event) => event.type === 'GOAL').length} bàn thắng
              </span>
              <span>
                Cập nhật:{' '}
                {liveMatch.lastUpdatedAt ? formatDate(liveMatch.lastUpdatedAt) : 'chưa có dữ liệu'}
              </span>
            </div>
          </button>
        ) : (
          <EmptyNotice
            icon={<Radio size={22} />}
            title="Chưa có dữ liệu trận trực tiếp"
            description="Khi Backend cung cấp nguồn dữ liệu Live, tỷ số và diễn biến sẽ hiển thị tại đây."
            action={<button className="text-button" onClick={() => onNavigate('matches')}>Mở quản lý trận đấu <ArrowUpRight size={14} /></button>}
          />
        )}
      </section>

      <section className="panel approval-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">WORKFLOW</div><h2>Nội dung chờ duyệt</h2></div>
          <button className="text-button" onClick={() => onNavigate('content')}>Xem tất cả <ArrowUpRight size={14} /></button>
        </div>
        {loading ? <SkeletonRows count={3} /> : approvals.length ? (
          <div className="approval-list">
            {approvals.map((item) => (
              <div className="approval-row" key={item.id}>
                <div className="article-thumb"><FileText size={18} /></div>
                <div className="approval-copy"><strong>{item.title}</strong><span>{item.authorName} · {item.categoryName}</span></div>
                <span className="pending-badge">Chờ duyệt</span>
                <button className="button button-outline button-small" onClick={() => void onApprove(item)}>Duyệt</button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyNotice icon={<CircleCheck size={22} />} title="Không có nội dung chờ duyệt" description="Các bài viết nháp mới sẽ được hiển thị tại đây." />
        )}
      </section>

      <section className="panel alerts-panel">
        <div className="panel-heading"><div><div className="eyebrow">ATTENTION</div><h2>Cảnh báo</h2></div><span className="alert-count">2</span></div>
        {loading ? <SkeletonRows count={2} /> : isMockMode ? (
          <>
            <button className="alert-row" onClick={() => onNavigate('lineups')}>
              <span className="alert-icon warning"><UsersRound size={17} /></span>
              <span><strong>Hồ sơ cầu thủ cần cập nhật</strong><small>3 hồ sơ thiếu thông tin</small></span><ArrowUpRight size={15} />
            </button>
            <button className="alert-row" onClick={() => onNavigate('store')}>
              <span className="alert-icon danger"><PackageSearch size={17} /></span>
              <span><strong>Sản phẩm sắp hết hàng</strong><small>2 sản phẩm dưới định mức</small></span><ArrowUpRight size={15} />
            </button>
          </>
        ) : (
          <EmptyNotice icon={<AlertTriangle size={22} />} title="Chưa có dữ liệu cảnh báo" description="Các API cầu thủ và tồn kho chưa được kết nối với Dashboard." />
        )}
      </section>
    </div>
  );
}

function MatchesPage({
  matches,
  loading,
  search,
  onSearch,
  statusFilter,
  onStatusChange,
  onOpen,
  onEdit,
  onDelete,
  onCreate,
}: {
  matches: AdminMatch[];
  loading: boolean;
  search: string;
  onSearch: (value: string) => void;
  statusFilter: 'ALL' | AdminMatchStatus;
  onStatusChange: (status: 'ALL' | AdminMatchStatus) => void;
  onOpen: (match: AdminMatch) => void;
  onEdit: (match: AdminMatch) => void;
  onDelete: (match: AdminMatch) => void;
  onCreate: () => void;
}) {
  const filters: { key: 'ALL' | AdminMatchStatus; label: string }[] = [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'LIVE', label: 'Trực tiếp' },
    { key: 'UPCOMING', label: 'Sắp diễn ra' },
    { key: 'FINISHED', label: 'Đã kết thúc' },
  ];

  return (
    <section className="panel table-panel">
      <div className="table-toolbar">
        <div className="filter-tabs">
          {filters.map((filter) => (
            <button key={filter.key} className={statusFilter === filter.key ? 'selected' : ''} onClick={() => onStatusChange(filter.key)}>{filter.label}</button>
          ))}
        </div>
        <div className="toolbar-search"><Search size={16} /><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Tìm trận đấu" /><ListFilter size={15} /></div>
      </div>
      {loading ? <SkeletonRows count={5} /> : matches.length ? (
        <div className="table-scroll">
          <table>
            <thead><tr><th>HAI ĐỘI</th><th>GIẢI ĐẤU / VÒNG</th><th>NGÀY GIỜ</th><th>ĐỊA ĐIỂM</th><th>TRẠNG THÁI</th><th>TỶ SỐ</th><th></th></tr></thead>
            <tbody>
              {matches.map((match) => (
                <tr key={match.id}>
                  <td><button className="team-pair" onClick={() => onOpen(match)}><span className="table-crest">{getTeamMark(match.homeTeam)}</span><span>{match.homeTeam}<small>{match.awayTeam}</small></span></button></td>
                  <td>{match.competition}<small className="cell-sub">{match.round}</small></td>
                  <td>{formatDate(match.date)}</td>
                  <td><span className="venue-cell"><MapPin size={14} />{match.venue}</span></td>
                  <td><StatusBadge match={match} /></td>
                  <td><strong className="table-score">{match.status === 'LIVE' || match.status === 'FINISHED' ? `${match.homeScore ?? '—'} : ${match.awayScore ?? '—'}` : '—'}</strong></td>
                  <td>
                    <div className="row-actions">
                      <button className="icon-button" title="Xem chi tiết" onClick={() => onOpen(match)}><Eye size={16} /></button>
                      <button className="icon-button" title="Chỉnh sửa" onClick={() => onEdit(match)}><Pencil size={15} /></button>
                      <button className="icon-button delete-action" title="Xóa trận" onClick={() => onDelete(match)}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyNotice
          icon={<CalendarDays size={22} />}
          title={search ? 'Không tìm thấy trận đấu' : 'Chưa có trận đấu'}
          description={search ? 'Thử từ khóa hoặc bộ lọc khác.' : 'Tạo lịch thi đấu đầu tiên cho CLB.'}
          action={!search ? <button className="button button-primary button-small" onClick={onCreate}><Plus size={15} /> Thêm trận đấu</button> : undefined}
        />
      )}
      {matches.length ? <footer className="table-footer">Hiển thị {matches.length} trận đấu <span>Dữ liệu {adminApi.isMockMode ? 'mô phỏng' : 'từ hệ thống'}</span></footer> : null}
    </section>
  );
}

function StatusBadge({ match }: { match: AdminMatch }) {
  const label = match.status === 'LIVE' && match.isSimulation ? 'Mô phỏng' : statusNames[match.status];
  return <span className={`status-badge ${match.status.toLowerCase()}${match.isSimulation ? ' simulated' : ''}`}>{label}</span>;
}

function MatchDetail({
  match,
  onEdit,
  onResult,
  onDelete,
  onPublish,
}: {
  match: AdminMatch;
  onEdit: () => void;
  onResult: () => void;
  onDelete: () => void;
  onPublish: () => void;
}) {
  return (
    <div className="match-detail">
      <div className="detail-competition">{match.competition} <span>·</span> {match.round}</div>
      <div className="detail-scoreboard">
        <div><span className="detail-crest">{getTeamMark(match.homeTeam)}</span><strong>{match.homeTeam}</strong></div>
        <div className="detail-result">
          {match.status === 'UPCOMING' ? (
            <b>VS</b>
          ) : match.status === 'LIVE' || match.status === 'FINISHED' ? (
            <b>{match.homeScore ?? '—'} : {match.awayScore ?? '—'}</b>
          ) : (
            <b>—</b>
          )}
          <StatusBadge match={match} />
        </div>
        <div><span className="detail-crest opponent">{getTeamMark(match.awayTeam)}</span><strong>{match.awayTeam}</strong></div>
      </div>
      <div className="detail-grid">
        <DetailLine label="Ngày giờ" value={formatDate(match.date)} />
        <DetailLine label="Sân vận động" value={match.venue} />
        <DetailLine label="Trạng thái xuất bản" value={match.publishedToFanApp ? 'Đã xuất bản lên Fan App' : 'Bản nháp · Chưa xuất bản'} />
      </div>
      <div className="detail-timeline">
        <h3>Dòng thời gian sự kiện</h3>
        {match.events.length ? match.events.map((event) => (
          <div className="event-list-row" key={event.id}><span className="event-minute">{event.minute}'</span><span>{eventNames[event.type]} · {event.playerName}</span></div>
        )) : <p>Chưa có sự kiện được ghi nhận.</p>}
      </div>
      {match.isSimulation ? <p className="mock-note">Đây là dữ liệu mô phỏng, chưa nhận từ Backend.</p> : null}
      <div className="detail-actions">
        <button className="button button-outline" onClick={onEdit}><Pencil size={15} /> Chỉnh sửa</button>
        <button className="button button-outline" onClick={onResult}>Cập nhật kết quả</button>
        {!match.publishedToFanApp && match.status === 'FINISHED' ? <button className="button button-primary" onClick={onPublish}>Xuất bản lên Fan App</button> : null}
        <button className="button button-danger-outline" onClick={onDelete}><Trash2 size={15} /> Xóa</button>
      </div>
    </div>
  );
}

function ActivityPage({
  activities,
  loading,
  search,
  action,
  result,
  dateFrom,
  dateTo,
  onSearch,
  onAction,
  onResult,
  onDateFrom,
  onDateTo,
  onOpen,
}: {
  activities: ActivityLog[];
  loading: boolean;
  search: string;
  action: string;
  result: 'ALL' | ActivityLog['result'];
  dateFrom: string;
  dateTo: string;
  onSearch: (value: string) => void;
  onAction: (value: string) => void;
  onResult: (value: 'ALL' | ActivityLog['result']) => void;
  onDateFrom: (value: string) => void;
  onDateTo: (value: string) => void;
  onOpen: (activity: ActivityLog) => void;
}) {
  return (
    <section className="panel table-panel">
      <div className="activity-filters">
        <label className="toolbar-search"><Search size={16} /><input placeholder="Người thực hiện, thao tác, đối tượng..." value={search} onChange={(event) => onSearch(event.target.value)} /></label>
        <label className="select-filter"><ListFilter size={15} /><select aria-label="Lọc loại thao tác" value={action} onChange={(event) => onAction(event.target.value)}><option value="ALL">Tất cả thao tác</option>{Array.from(new Set(activities.map((log) => log.action))).map((actionName) => <option value={actionName} key={actionName}>{actionName}</option>)}</select><ChevronDown size={14} /></label>
        <label className="select-filter"><ListFilter size={15} /><select aria-label="Lọc kết quả" value={result} onChange={(event) => onResult(event.target.value as 'ALL' | ActivityLog['result'])}><option value="ALL">Tất cả kết quả</option><option value="SUCCESS">Thành công</option><option value="FAILED">Thất bại</option></select><ChevronDown size={14} /></label>
        <label className="date-filter"><span>Từ</span><input type="date" aria-label="Từ ngày" value={dateFrom} onChange={(event) => onDateFrom(event.target.value)} /></label>
        <label className="date-filter"><span>Đến</span><input type="date" aria-label="Đến ngày" value={dateTo} onChange={(event) => onDateTo(event.target.value)} /></label>
        <span className="read-only-badge"><ShieldCheck size={14} /> Chỉ đọc</span>
      </div>
      {loading ? <SkeletonRows count={5} /> : activities.length ? (
        <div className="table-scroll">
          <table>
            <thead><tr><th>MÃ NHẬT KÝ</th><th>NGƯỜI THỰC HIỆN</th><th>THỜI GIAN</th><th>LOẠI THAO TÁC</th><th>ĐỐI TƯỢNG</th><th>KẾT QUẢ</th><th></th></tr></thead>
            <tbody>{activities.map((log) => (
              <tr key={log.id}>
                <td><span className="log-id">{log.id}</span></td>
                <td>{log.actor}</td>
                <td>{formatDate(log.timestamp)}</td>
                <td>{log.action}</td>
                <td>{log.target}</td>
                <td><span className={`result-badge ${log.result.toLowerCase()}`}>{log.result === 'SUCCESS' ? 'Thành công' : 'Thất bại'}</span></td>
                <td><button className="icon-button" aria-label="Xem chi tiết nhật ký" onClick={() => onOpen(log)}><Eye size={16} /></button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <EmptyNotice
          icon={<Activity size={22} />}
          title={search ? 'Không tìm thấy nhật ký' : 'Chưa có hoạt động nào được ghi nhận'}
          description={search ? 'Thử thay đổi từ khóa hoặc bộ lọc.' : 'Các thao tác quản trị sẽ được ghi nhận tại đây.'}
        />
      )}
      {activities.length ? <footer className="table-footer">Hiển thị {activities.length} hoạt động <span>Nhật ký chỉ đọc</span></footer> : null}
    </section>
  );
}

function ModulePlaceholder({ page, onMatches }: { page: AdminPage; onMatches: () => void }) {
  const config = {
    content: { icon: <FileText size={23} />, title: 'Quản lý nội dung', description: 'Khu vực quản lý bài viết, stories và quy trình duyệt nội dung sẽ kết nối với API khi Backend sẵn sàng.' },
    lineups: { icon: <UsersRound size={23} />, title: 'Quản lý đội hình', description: 'Danh sách cầu thủ và đội hình trận đấu sẽ được đồng bộ từ hệ thống quản lý đội bóng.' },
    store: { icon: <ShoppingBag size={23} />, title: 'Quản lý cửa hàng', description: 'Sản phẩm, đơn hàng và tồn kho sẽ được hiển thị sau khi cấu hình dịch vụ Store.' },
    settings: { icon: <Settings size={23} />, title: 'Cài đặt hệ thống', description: 'Cấu hình kết nối Backend, vai trò quản trị và thông báo hệ thống.' },
  }[page as Exclude<AdminPage, 'dashboard' | 'matches' | 'activity'>];
  return (
    <section className="panel module-placeholder">
      <EmptyNotice icon={config.icon} title={config.title} description={config.description} action={<button className="button button-outline" onClick={onMatches}>Xem lịch thi đấu</button>} />
      <p className="mock-note">Giao diện Admin Shell đã sẵn sàng; dữ liệu màn hình này chưa được cấu hình.</p>
    </section>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className={`form-field${error ? ' has-error' : ''}`}>
      <span>{label}{required ? <i> *</i> : null}</span>
      {children}
      {error ? <small>{error}</small> : null}
    </label>
  );
}

function DetailLine({ label, value }: { label: string; value: string }) {
  return <div className="detail-line"><span>{label}</span><strong>{value}</strong></div>;
}
