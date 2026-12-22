import React from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Award, Image as ImageIcon, ShoppingCart, Trash2, Truck } from 'lucide-react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Button } from '../../../components/common/Button';
import { useCart } from '../../../hooks/useCart';
import { useAuth } from '../../../hooks/useAuth';
import { useProducts } from '../../../hooks/useProducts';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

export const CartScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { items, subtotal, shippingFee, total, updateQuantity, removeItem } = useCart();
  const { isAuthenticated, user } = useAuth();
  const productsQuery = useProducts();

  const isGoldMember = user?.membershipLevel === 'GOLD';
  const memberDiscount = isGoldMember ? Math.round(subtotal * 0.15) : 0;
  const finalTotal = Math.max(0, total - memberDiscount);
  const progress = Math.min(1, subtotal / 500000);
  const suggestions = (productsQuery.data ?? []).slice(0, 2);

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigation.navigate('Login', { redirectTo: 'ShippingInfo' });
      return;
    }
    navigation.navigate('ShippingInfo');
  };

  return (
    <MobileStackLayout title="Giỏ Hàng" onBack={() => navigation.goBack()}>
      {items.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyWrap}>
          {/* Empty Cart theo Page 17 mockup */}
          <View style={styles.subTitleRow}>
            <Text style={TYPOGRAPHY.h2}>Giỏ hàng (0)</Text>
            <View style={styles.tagPill}>
              <Text style={styles.tagPillText}>TRỐNG</Text>
            </View>
          </View>

          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <ShoppingCart color={COLORS.goldBrown} size={42} />
            </View>
            <Text style={[TYPOGRAPHY.h2, { textAlign: 'center' }]}>
              Giỏ hàng của bạn đang trống
            </Text>
            <Text style={[TYPOGRAPHY.body, styles.emptyDesc]}>
              Hãy khám phá các sản phẩm áo đấu và phụ kiện cổ động chính hãng của HAGL FC.
            </Text>
            <Button
              title="Khám phá cửa hàng"
              onPress={() => navigation.goBack()}
              style={{ width: '100%', marginTop: SPACING.md }}
            />
          </View>

          {suggestions.length > 0 ? (
            <>
              <View style={styles.suggestHeader}>
                <Text style={TYPOGRAPHY.h3}>Gợi ý từ Pleiku</Text>
                <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, fontWeight: '700' }]}>
                  CHÍNH HÃNG
                </Text>
              </View>
              <View style={styles.suggestRow}>
                {suggestions.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.suggestCard}
                    onPress={() => navigation.navigate('ProductDetail', { productId: p.id })}
                  >
                    {p.images[0] ? (
                      <Image source={{ uri: p.images[0] }} style={styles.suggestImg} />
                    ) : (
                      <View style={[styles.suggestImg, { alignItems: 'center', justifyContent: 'center' }]}>
                        <ImageIcon size={24} color={COLORS.textSecondary} />
                      </View>
                    )}
                    <View style={{ padding: 10 }}>
                      <Text style={TYPOGRAPHY.body} numberOfLines={2}>
                        {p.name}
                      </Text>
                      <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, fontWeight: '700', marginTop: 4 }]}>
                        {formatCurrency(p.price)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: SPACING.md, paddingBottom: SPACING.xl }}>
            <View style={styles.subTitleRow}>
              <Text style={TYPOGRAPHY.h2}>Giỏ hàng ({items.length})</Text>
              <View style={styles.storePill}>
                <Text style={styles.storePillText}>HAGL STORE</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' }}>
                <Truck color={COLORS.primaryDark} size={14} />
                <Text style={TYPOGRAPHY.caption}>Freeship ≥ 500k</Text>
              </View>
            </View>

            {/* Thanh tien do Freeship theo Page 3 mockup */}
            <View style={styles.freeshipCard}>
              <Text style={[TYPOGRAPHY.caption, { color: COLORS.textPrimary, fontWeight: '600' }]}>
                {subtotal >= 500000
                  ? 'Tuyệt vời! Đơn hàng của bạn đã được Miễn phí vận chuyển.'
                  : `Mua thêm ${formatCurrency(500000 - subtotal)} để được miễn phí vận chuyển.`}
              </Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
            </View>

            {items.map((item) => (
              <View key={`${item.productId}-${item.variantId}`} style={styles.itemCard}>
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.itemImg} />
                ) : (
                  <View style={[styles.itemImg, { alignItems: 'center', justifyContent: 'center' }]}>
                    <ImageIcon size={22} color={COLORS.textSecondary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <View style={styles.itemTopRow}>
                    <Text style={[TYPOGRAPHY.h3, { flex: 1 }]} numberOfLines={2}>
                      {item.productName}
                    </Text>
                    <TouchableOpacity onPress={() => removeItem(item.productId, item.variantId)}>
                      <Trash2 color={COLORS.textSecondary} size={18} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.variantPill}>
                    <Text style={TYPOGRAPHY.caption}>Phân loại: Size {item.variantLabel}</Text>
                  </View>
                  <View style={styles.itemBottomRow}>
                    <Text style={styles.itemPrice}>{formatCurrency(item.unitPrice)}</Text>
                    <View style={styles.qtyRow}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateQuantity(item.productId, item.variantId, -1)}
                      >
                        <Text style={{ fontWeight: '700' }}>−</Text>
                      </TouchableOpacity>
                      <Text style={TYPOGRAPHY.h3}>{item.quantity}</Text>
                      <TouchableOpacity
                        style={[styles.qtyBtn, styles.qtyBtnPlus]}
                        onPress={() => updateQuantity(item.productId, item.variantId, 1)}
                      >
                        <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            ))}

            {isGoldMember ? (
              <View style={styles.memberCard}>
                <View style={styles.memberIcon}>
                  <Award color={COLORS.textPrimary} size={18} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberEyebrow}>ƯU ĐÃI HỘI VIÊN • Tự động</Text>
                  <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>
                    Giảm 15% Hội viên Vàng HAGL
                  </Text>
                </View>
                <Text style={{ color: COLORS.danger, fontWeight: '800' }}>
                  -{formatCurrency(memberDiscount)}
                </Text>
              </View>
            ) : null}

            {/* Tom tat thanh toan theo Page 3 mockup */}
            <View style={styles.summaryCard}>
              <Text style={[TYPOGRAPHY.h3, { marginBottom: 10 }]}>Tóm tắt thanh toán</Text>
              <View style={styles.summaryLine}>
                <Text style={TYPOGRAPHY.body}>Tạm tính</Text>
                <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>
                  {formatCurrency(subtotal)}
                </Text>
              </View>
              {memberDiscount > 0 ? (
                <View style={styles.summaryLine}>
                  <Text style={TYPOGRAPHY.body}>Giảm giá Hội viên (15%)</Text>
                  <Text style={[TYPOGRAPHY.body, { color: COLORS.danger, fontWeight: '700' }]}>
                    -{formatCurrency(memberDiscount)}
                  </Text>
                </View>
              ) : null}
              <View style={styles.summaryLine}>
                <Text style={TYPOGRAPHY.body}>Phí vận chuyển</Text>
                <Text style={[TYPOGRAPHY.body, { color: COLORS.primaryDark, fontWeight: '700' }]}>
                  {shippingFee === 0 ? 'Miễn phí (Đơn từ 500k)' : formatCurrency(shippingFee)}
                </Text>
              </View>
              <View style={styles.totalBox}>
                <Text style={TYPOGRAPHY.h3}>Tổng cộng</Text>
                <Text style={[TYPOGRAPHY.h2, { color: COLORS.danger }]}>
                  {formatCurrency(finalTotal)}
                </Text>
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, SPACING.md) }]}>
            <Button title="Tiến hành đặt hàng →" onPress={handleCheckout} />
          </View>
        </View>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  emptyWrap: { padding: SPACING.md, paddingBottom: SPACING.xl },
  subTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  tagPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  tagPillText: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  storePill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  storePillText: { fontSize: 10, fontWeight: '800', color: COLORS.primaryDark },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  emptyIconCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyDesc: { textAlign: 'center', color: COLORS.textSecondary, marginTop: 8, lineHeight: 20 },
  suggestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  suggestRow: { flexDirection: 'row', gap: 12 },
  suggestCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  suggestImg: { width: '100%', height: 120, backgroundColor: COLORS.surfaceMuted },

  freeshipCard: {
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceMuted,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  itemCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  itemImg: { width: 82, height: 82, borderRadius: 12, backgroundColor: COLORS.surfaceMuted },
  itemTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  variantPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    marginTop: 6,
  },
  itemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  itemPrice: { fontSize: 15, fontWeight: '800', color: COLORS.danger },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnPlus: { backgroundColor: COLORS.primary },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF3C7',
    borderRadius: RADIUS.card,
    padding: 12,
    marginTop: 4,
    marginBottom: SPACING.md,
  },
  memberIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberEyebrow: { fontSize: 10, fontWeight: '800', color: COLORS.primaryDark },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  totalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
  },
  footer: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
