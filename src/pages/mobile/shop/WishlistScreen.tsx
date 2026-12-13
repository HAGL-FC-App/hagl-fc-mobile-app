import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { EmptyState } from '../../../components/common/EmptyState';
import { useProducts } from '../../../hooks/useProducts';
import { useCart } from '../../../hooks/useCart';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

export const WishlistScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { data: products } = useProducts();
  const { wishlistIds, toggleWishlist } = useCart();

  const likedProducts = (products ?? []).filter((p) => wishlistIds.includes(p.id));

  return (
    <MobileStackLayout title="Sản Phẩm Yêu Thích" onBack={() => navigation.goBack()}>
      {likedProducts.length === 0 ? (
        <EmptyState
          title="Bạn chưa có sản phẩm yêu thích"
          description="Lưu lại áo đấu và phụ kiện HAGL yêu thích để xem lại nhanh."
          actionLabel="Quay lại cửa hàng"
          onAction={() => navigation.goBack()}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
          {likedProducts.map((p) => (
            <View key={p.id} style={styles.card}>
              <TouchableOpacity
                style={{ flex: 1 }}
                onPress={() => navigation.navigate('ProductDetail', { productId: p.id })}
              >
                <Text style={TYPOGRAPHY.h3}>{p.name}</Text>
                <Text style={[TYPOGRAPHY.body, { color: COLORS.secondary, marginTop: 4 }]}>
                  {formatCurrency(p.price)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => toggleWishlist(p.id)}>
                <Text style={{ color: COLORS.danger, fontWeight: '600' }}>Bỏ thích</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
