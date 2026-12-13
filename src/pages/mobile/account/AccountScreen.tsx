import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { useAuth } from '../../../hooks/useAuth';
import { useCart } from '../../../hooks/useCart';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

// Quy chuan 3.17: Account (Digital Membership Card, QR Code, Diem thuong, Don hang, Yeu thich, Nhac lich, Cai dat)
export const AccountScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { orders, wishlistIds } = useCart();
  const { remindedMatchIds } = useNotificationStore();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <MobileLayout>
      <MobileHeader title="Tài khoản" />
      <ScrollView contentContainerStyle={styles.container}>
        {isAuthenticated && user ? (
          <>
            {/* Digital Membership Card + QR Code */}
            <View style={styles.memberCard}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>
                    THẺ HỘI VIÊN CHÍNH THỨC • {user.membershipLevel}
                  </Text>
                  <Text style={[TYPOGRAPHY.h2, { color: COLORS.textOnDark, marginTop: 6 }]}>
                    {user.fullName}
                  </Text>
                  <Text style={[TYPOGRAPHY.caption, { color: '#CBD5E1', marginTop: 4 }]}>
                    #{user.membershipCode} • {user.email}
                  </Text>
                  <Text style={[TYPOGRAPHY.h3, { color: COLORS.primary, marginTop: 10 }]}>
                    Điểm thưởng: {user.points}
                  </Text>
                </View>

                <View style={styles.qrBox}>
                  <Text style={{ fontWeight: '700', color: COLORS.secondary, fontSize: 11 }}>
                    QR CODE
                  </Text>
                  <Text style={{ fontSize: 9, color: COLORS.textSecondary, marginTop: 2 }}>
                    {user.membershipCode}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quan ly hoat dong (3.17) */}
            <View style={styles.card}>
              <Text style={[TYPOGRAPHY.h3, { marginBottom: 8 }]}>Quản lý hoạt động</Text>

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => navigation.navigate('Wishlist')}
              >
                <Text style={TYPOGRAPHY.body}>Sản phẩm yêu thích ({wishlistIds.length})</Text>
                <ChevronRight color={COLORS.textSecondary} size={18} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => navigation.navigate('MatchesTab')}
              >
                <Text style={TYPOGRAPHY.body}>Nhắc lịch trận đấu ({remindedMatchIds.length})</Text>
                <ChevronRight color={COLORS.textSecondary} size={18} />
              </TouchableOpacity>
            </View>

            {/* Don hang cua toi */}
            <View style={styles.card}>
              <Text style={[TYPOGRAPHY.h3, { marginBottom: 8 }]}>
                Đơn hàng của tôi ({orders.length})
              </Text>
              {orders.length === 0 ? (
                <Text style={TYPOGRAPHY.caption}>Bạn chưa có đơn hàng nào.</Text>
              ) : (
                orders.map((o) => (
                  <TouchableOpacity
                    key={o.id}
                    style={styles.menuRow}
                    onPress={() => navigation.navigate('OrderDetail', { orderId: o.id })}
                  >
                    <View>
                      <Text style={TYPOGRAPHY.body}>#{o.id}</Text>
                      <Text style={TYPOGRAPHY.caption}>
                        {formatCurrency(o.total)} • {o.orderStatus}
                      </Text>
                    </View>
                    <ChevronRight color={COLORS.textSecondary} size={18} />
                  </TouchableOpacity>
                ))
              )}
            </View>

            {/* Tai khoan & Cai dat (3.18 - 3.22) */}
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => navigation.navigate('EditProfile')}
              >
                <Text style={TYPOGRAPHY.body}>Thông tin cá nhân & Chỉnh sửa hồ sơ</Text>
                <ChevronRight color={COLORS.textSecondary} size={18} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => navigation.navigate('Settings')}
              >
                <Text style={TYPOGRAPHY.body}>Cài đặt & Thông báo</Text>
                <ChevronRight color={COLORS.textSecondary} size={18} />
              </TouchableOpacity>
            </View>

            <Button
              title="Đăng xuất"
              variant="danger"
              onPress={() => setConfirmLogout(true)}
            />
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
          logout();
          setConfirmLogout(false);
        }}
      />
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  memberCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qrBox: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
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
  },
});
