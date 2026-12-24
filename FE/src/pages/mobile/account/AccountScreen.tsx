import React, { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Award,
  Bell,
  ChevronRight,
  Globe,
  Heart,
  HelpCircle,
  Lock,
  LogOut,
  Pencil,
  QrCode,
  Settings,
  Shield,
  Ticket,
  Truck,
  User as UserIcon,
} from 'lucide-react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { useAuth } from '../../../hooks/useAuth';
import { useFocusEffect } from '@react-navigation/native';
import { orderService } from '../../../services/orderService';
import { API_CONFIG } from '../../../services/apiClient';
import { useCart } from '../../../hooks/useCart';
import { useMatches } from '../../../hooks/useMatches';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDateTime } from '../../../utils/formatDate';

// Quy chuan 3.17 & Page 12 Mockup
export const AccountScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user, isAuthenticated, logout, updateUser } = useAuth();
  const { orders, wishlistIds, replaceOrders } = useCart();
  const [orderError, setOrderError] = useState(false);
  const [retry, setRetry] = useState(0);
  useFocusEffect(useCallback(() => {
    if (!user || API_CONFIG.useMock) return;
    let active = true;
    setOrderError(false);
    orderService.listOrders().then(
      rows => { if (active) replaceOrders(rows.filter(o => o.userId === user.id)); },
      () => { if (active) setOrderError(true); },
    );
    return () => { active = false; };
  }, [user?.id, retry, replaceOrders]));
  const { remindedMatchIds, showToast } = useNotificationStore();
  const matchesQuery = useMatches();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const nextMatch = matchesQuery.data?.find((m) => m.status === 'UPCOMING');
  const notifEnabled = Boolean(
    user?.notificationSettings?.matches || user?.notificationSettings?.news
  );

  const toggleQuickNotif = () => {
    if (!user) return;
    const next = !notifEnabled;
    updateUser({
      notificationSettings: {
        news: next,
        matches: next,
        clubActivities: next,
      },
    });
    showToast(next ? 'Đã bật thông báo' : 'Đã tắt thông báo');
  };

  return (
    <MobileLayout>
      <MobileHeader
        title="Tài Khoản"
        subtitle="HAGL FC"
        rightSlot={
          <TouchableOpacity
            onPress={() => navigation.navigate('Settings')}
            style={{ padding: 6 }}
            accessibilityLabel="Cài đặt"
          >
            <Settings color={COLORS.textPrimary} size={20} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {isAuthenticated && user ? (
          <>
            {/* Dark Digital Membership Card theo Page 12 mockup */}
            <View style={styles.memberCard}>
              <View style={styles.memberTop}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <View style={styles.shieldBox}>
                    <Shield color={COLORS.primary} size={16} />
                  </View>
                  <View>
                    <Text style={styles.memberEyebrow}>THẺ HỘI VIÊN CHÍNH THỨC</Text>
                    <Text style={styles.memberClub}>HAGL SUPPORTERS CLUB</Text>
                  </View>
                </View>
                <View style={styles.tierPill}>
                  <Text style={styles.tierPillText}>★ HỘI VIÊN {user.membershipLevel}</Text>
                </View>
              </View>

              <View style={styles.memberMid}>
                <View style={styles.avatarCircle}>
                  <UserIcon color={COLORS.secondary} size={26} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{user.fullName}</Text>
                  <Text style={styles.memberCode}>#{user.membershipCode}</Text>
                  <Text style={styles.memberEmail} numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
                <View style={styles.qrBox}>
                  <QrCode color={COLORS.textPrimary} size={34} />
                  <Text style={styles.qrLabel}>VÀO SÂN</Text>
                </View>
              </View>

              <View style={styles.memberFooter}>
                <Text style={styles.memberValid}>Có giá trị đến: 12/2026</Text>
                <TouchableOpacity
                  style={styles.editChip}
                  onPress={() => navigation.navigate('EditProfile')}
                >
                  <Pencil color="#FFFFFF" size={12} />
                  <Text style={styles.editChipText}>Chỉnh sửa</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Hang 3 KPI theo Page 12 mockup */}
            <View style={styles.kpiRow}>
              <View style={styles.kpiCard}>
                <Award color={COLORS.primaryDark} size={18} />
                <Text style={styles.kpiVal}>{user.points.toLocaleString('vi-VN')}</Text>
                <Text style={TYPOGRAPHY.caption}>Điểm thưởng</Text>
              </View>
              <View style={styles.kpiCard}>
                <Ticket color={COLORS.danger} size={18} />
                <Text style={styles.kpiVal}>{remindedMatchIds.length}</Text>
                <Text style={TYPOGRAPHY.caption}>Nhắc lịch</Text>
              </View>
              <View style={styles.kpiCard}>
                <Award color={COLORS.primary} size={18} />
                <Text style={styles.kpiVal}>{orders.length}</Text>
                <Text style={TYPOGRAPHY.caption}>Đơn hàng</Text>
              </View>
            </View>

            {/* Card Ve dien tu sap dien ra theo Page 12 mockup */}
            {nextMatch ? (
              <TouchableOpacity
                style={styles.ticketCard}
                onPress={() => navigation.navigate('MatchDetail', { matchId: nextMatch.id })}
              >
                <View style={styles.ticketTop}>
                  <Text style={styles.ticketEyebrow}>• TRẬN ĐẤU SẮP DIỄN RA</Text>
                  <Text style={TYPOGRAPHY.caption}>{nextMatch.competition}</Text>
                </View>
                <View style={styles.ticketTeams}>
                  <Text style={[TYPOGRAPHY.h3, { flex: 1 }]} numberOfLines={1}>
                    {nextMatch.homeTeam}
                  </Text>
                  <View style={styles.ticketTimePill}>
                    <Text style={styles.ticketTimeText}>{formatDateTime(nextMatch.date)}</Text>
                  </View>
                  <Text style={[TYPOGRAPHY.h3, { flex: 1, textAlign: 'right' }]} numberOfLines={1}>
                    {nextMatch.awayTeam}
                  </Text>
                </View>
                <View style={styles.ticketFoot}>
                  <Text style={[TYPOGRAPHY.caption, { color: COLORS.danger, fontWeight: '700' }]}>
                    {nextMatch.venue}
                  </Text>
                  <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, fontWeight: '700' }]}>
                    Xem chi tiết ›
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}

            {/* Quan ly hoat dong — Grid 2x2 theo Page 12 mockup */}
            <Text style={[TYPOGRAPHY.h3, { marginBottom: 10 }]}>Quản lý hoạt động</Text>
            <View style={styles.activityGrid}>
              <TouchableOpacity
                style={styles.activityTile}
                onPress={() =>
                  orders.length > 0
                    ? navigation.navigate('OrderDetail', { orderId: orders[0].id })
                    : navigation.navigate('ShopTab')
                }
              >
                <View style={styles.tileTop}>
                  <View style={[styles.tileIcon, { backgroundColor: COLORS.primarySoft }]}>
                    <Truck color={COLORS.primaryDark} size={18} />
                  </View>
                  <View style={styles.tileBadgeGold}>
                    <Text style={styles.tileBadgeGoldText}>{orders.length} ĐƠN</Text>
                  </View>
                </View>
                <Text style={TYPOGRAPHY.h3}>Đơn hàng của tôi</Text>
                <Text style={TYPOGRAPHY.caption}>Lịch sử & Theo dõi</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.activityTile}
                onPress={() => navigation.navigate('Wishlist')}
              >
                <View style={styles.tileTop}>
                  <View style={[styles.tileIcon, { backgroundColor: COLORS.dangerSoft }]}>
                    <Heart color={COLORS.danger} fill={COLORS.danger} size={18} />
                  </View>
                  <View style={styles.tileBadgeGray}>
                    <Text style={styles.tileBadgeGrayText}>{wishlistIds.length}</Text>
                  </View>
                </View>
                <Text style={TYPOGRAPHY.h3}>Sản phẩm yêu thích</Text>
                <Text style={TYPOGRAPHY.caption}>Áo đấu, quà lưu niệm</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.activityTile}
                onPress={() => navigation.navigate('MatchesTab')}
              >
                <View style={styles.tileTop}>
                  <View style={[styles.tileIcon, { backgroundColor: COLORS.surfaceMuted }]}>
                    <Bell color={COLORS.textPrimary} size={18} />
                  </View>
                  <View style={styles.tileBadgePink}>
                    <Text style={styles.tileBadgePinkText}>{remindedMatchIds.length} SẮP TỚI</Text>
                  </View>
                </View>
                <Text style={TYPOGRAPHY.h3}>Nhắc lịch trận</Text>
                <Text style={TYPOGRAPHY.caption}>Đồng bộ lịch thi đấu</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.activityTile}
                onPress={() => showToast('Ví vé điện tử sẽ mở ở Giai đoạn 2.')}
              >
                <View style={styles.tileTop}>
                  <View style={[styles.tileIcon, { backgroundColor: COLORS.primarySoft }]}>
                    <Ticket color={COLORS.primaryDark} size={18} />
                  </View>
                  <View style={styles.tileBadgeGray}>
                    <Text style={styles.tileBadgeGrayText}>PHASE 2</Text>
                  </View>
                </View>
                <Text style={TYPOGRAPHY.h3}>Ví vé điện tử</Text>
                <Text style={TYPOGRAPHY.caption}>Vé mùa & Vé trận lẻ</Text>
              </TouchableOpacity>
            </View>

            {orderError && (
              <Button title="Chưa cập nhật được đơn hàng · Thử lại" variant="outline" onPress={() => setRetry(n => n + 1)} />
            )}
            {orders.length > 0 ? (
              <View style={styles.card}>
                <Text style={[TYPOGRAPHY.h3, { marginBottom: 8 }]}>
                  Đơn hàng gần đây ({orders.length})
                </Text>
                {orders.map((o) => (
                  <TouchableOpacity
                    key={o.id}
                    style={styles.menuRow}
                    onPress={() => navigation.navigate('OrderDetail', { orderId: o.id })}
                  >
                    <View>
                      <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>#{o.id}</Text>
                      <Text style={TYPOGRAPHY.caption}>
                        {formatCurrency(o.total)} • {o.orderStatus}
                      </Text>
                    </View>
                    <ChevronRight color={COLORS.textSecondary} size={18} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {/* Nhom TAI KHOAN & CA NHAN */}
            <Text style={styles.groupLabel}>TÀI KHOẢN & CÁ NHÂN</Text>
            <View style={styles.card}>
              <TouchableOpacity
                style={[styles.menuRow, { borderTopWidth: 0 }]}
                onPress={() => navigation.navigate('EditProfile')}
              >
                <View style={styles.menuLeft}>
                  <View style={styles.menuIconBox}>
                    <UserIcon color={COLORS.textPrimary} size={17} />
                  </View>
                  <View>
                    <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>
                      Thông tin cá nhân & Hồ sơ
                    </Text>
                    <Text style={TYPOGRAPHY.caption}>Cập nhật họ tên, email, số điện thoại</Text>
                  </View>
                </View>
                <ChevronRight color={COLORS.textSecondary} size={18} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => navigation.navigate('ChangePassword')}
              >
                <View style={styles.menuLeft}>
                  <View style={styles.menuIconBox}>
                    <Lock color={COLORS.textPrimary} size={17} />
                  </View>
                  <View>
                    <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>Đổi mật khẩu</Text>
                    <Text style={TYPOGRAPHY.caption}>Bảo mật tài khoản HAGL FC</Text>
                  </View>
                </View>
                <ChevronRight color={COLORS.textSecondary} size={18} />
              </TouchableOpacity>
            </View>

            {/* Nhom THIET LAP UNG DUNG */}
            <Text style={styles.groupLabel}>THIẾT LẬP ỨNG DỤNG</Text>
            <View style={styles.card}>
              <View style={[styles.menuRow, { borderTopWidth: 0 }]}>
                <View style={styles.menuLeft}>
                  <View style={styles.menuIconBox}>
                    <Bell color={COLORS.textPrimary} size={17} />
                  </View>
                  <View>
                    <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>
                      Cài đặt thông báo
                    </Text>
                    <Text style={TYPOGRAPHY.caption}>Bàn thắng, tin tức & lịch thi đấu</Text>
                  </View>
                </View>
                <Switch
                  value={notifEnabled}
                  onValueChange={toggleQuickNotif}
                  trackColor={{ true: COLORS.primary }}
                />
              </View>

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => navigation.navigate('Settings')}
              >
                <View style={styles.menuLeft}>
                  <View style={styles.menuIconBox}>
                    <Globe color={COLORS.textPrimary} size={17} />
                  </View>
                  <View>
                    <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>
                      Ngôn ngữ & Cài đặt chi tiết
                    </Text>
                    <Text style={TYPOGRAPHY.caption}>Tiếng Việt (Mặc định)</Text>
                  </View>
                </View>
                <ChevronRight color={COLORS.textSecondary} size={18} />
              </TouchableOpacity>
            </View>

            {/* Nhom HO TRO & DANG XUAT */}
            <Text style={styles.groupLabel}>HỖ TRỢ & ĐIỀU KHOẢN</Text>
            <View style={styles.card}>
              <View style={[styles.menuRow, { borderTopWidth: 0 }]}>
                <View style={styles.menuLeft}>
                  <View style={styles.menuIconBox}>
                    <HelpCircle color={COLORS.textPrimary} size={17} />
                  </View>
                  <View>
                    <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>
                      Tổng đài Hội CĐV HAGL
                    </Text>
                    <Text style={TYPOGRAPHY.caption}>Hotline 1900 6886 • Fanpage chính thức</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => setConfirmLogout(true)}
              >
                <View style={styles.menuLeft}>
                  <View style={[styles.menuIconBox, { backgroundColor: COLORS.dangerSoft }]}>
                    <LogOut color={COLORS.danger} size={17} />
                  </View>
                  <View>
                    <Text style={[TYPOGRAPHY.body, { fontWeight: '700', color: COLORS.danger }]}>
                      Đăng xuất tài khoản
                    </Text>
                    <Text style={TYPOGRAPHY.caption}>Kết thúc phiên đăng nhập an toàn</Text>
                  </View>
                </View>
                <ChevronRight color={COLORS.danger} size={18} />
              </TouchableOpacity>
            </View>

            <Text style={styles.versionText}>HAGL FAN CLUB V1.0.0 • Trái tim Pleiku</Text>
          </>
        ) : (
          <View style={styles.card}>
            <Text style={TYPOGRAPHY.h3}>Chưa đăng nhập</Text>
            <Text style={[TYPOGRAPHY.body, { color: COLORS.textSecondary, marginVertical: 8 }]}>
              Đăng nhập để xem thẻ hội viên HAGL FC, tích điểm và quản lý đơn hàng.
            </Text>
            <Button title="Đăng nhập / Đăng ký" onPress={() => navigation.navigate('Login')} />
          </View>
        )}
      </ScrollView>

      <Modal
        visible={confirmLogout}
        title="Đăng xuất"
        description="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?"
        confirmLabel="Đăng xuất"
        danger
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          void logout();
          setConfirmLogout(false);
        }}
      />
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  memberCard: {
    backgroundColor: COLORS.darkCard,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  memberTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  shieldBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(245,158,11,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberEyebrow: { color: COLORS.primary, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  memberClub: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  tierPill: {
    backgroundColor: 'rgba(245,158,11,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  tierPillText: { color: COLORS.primary, fontSize: 10, fontWeight: '800' },
  memberMid: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: SPACING.md,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberName: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  memberCode: { color: COLORS.primary, fontSize: 12, fontWeight: '700', marginTop: 2 },
  memberEmail: { color: '#CBD5E1', fontSize: 11, marginTop: 2 },
  qrBox: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrLabel: { fontSize: 8, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },
  memberFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  memberValid: { color: '#CBD5E1', fontSize: 11 },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  editChipText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },

  kpiRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  kpiVal: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },

  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  ticketTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  ticketEyebrow: { color: COLORS.danger, fontSize: 10, fontWeight: '800' },
  ticketTeams: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  ticketTimePill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ticketTimeText: { fontSize: 11, fontWeight: '700', color: COLORS.danger },
  ticketFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  activityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.md },
  activityTile: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  tileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBadgeGold: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  tileBadgeGoldText: { fontSize: 9, fontWeight: '800', color: COLORS.primaryDark },
  tileBadgeGray: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  tileBadgeGrayText: { fontSize: 9, fontWeight: '800', color: COLORS.textPrimary },
  tileBadgePink: {
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  tileBadgePinkText: { fontSize: 9, fontWeight: '800', color: COLORS.danger },

  groupLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
});
