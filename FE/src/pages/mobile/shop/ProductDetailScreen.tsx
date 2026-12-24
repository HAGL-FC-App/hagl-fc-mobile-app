import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heart, Image as ImageIcon } from 'lucide-react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import { useProductDetail } from '../../../hooks/useProducts';
import { useCart } from '../../../hooks/useCart';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

// Quy chuan 3.10: Header "Chi Tiết Sản Phẩm"
export const ProductDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { productId } = route.params;
  const insets = useSafeAreaInsets();
  const { data: product, isLoading } = useProductDetail(productId);
  const { addItem, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useNotificationStore();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);

  const isLiked = wishlistIds.includes(productId);

  const validateAndAdd = () => {
    if (!product) return false;
    const variant = product.variants.find((v) => v.id === selectedVariantId);
    if (!variant) {
      showToast('Vui lòng chọn kích thước trước khi tiếp tục', 'ERROR');
      return false;
    }
    if (product.status === 'OUT_OF_STOCK' || variant.stock <= 0) {
      showToast('Phân loại này đã hết hàng', 'ERROR');
      return false;
    }
    addItem({
      productId: product.id,
      variantId: variant.id,
      productName: product.name,
      variantLabel: variant.size,
      image: product.images[0],
      quantity: 1,
      unitPrice: variant.price ?? product.price,
      maxStock: variant.stock,
    });
    return true;
  };

  const handleAddToCart = () => {
    if (validateAndAdd()) {
      showToast('Đã thêm sản phẩm vào giỏ hàng', 'SUCCESS');
    }
  };

  const handleBuyNow = () => {
    if (validateAndAdd()) {
      navigation.navigate('Cart');
    }
  };

  return (
    <MobileStackLayout
      title="Chi Tiết Sản Phẩm"
      onBack={() => navigation.goBack()}
      rightSlot={
        <TouchableOpacity
          onPress={() => {
            toggleWishlist(productId);
            showToast(isLiked ? 'Đã bỏ khỏi yêu thích' : 'Đã thêm vào sản phẩm yêu thích');
          }}
        >
          <Heart
            color={isLiked ? COLORS.danger : COLORS.textOnDark}
            fill={isLiked ? COLORS.danger : 'transparent'}
            size={22}
          />
        </TouchableOpacity>
      }
    >
      {isLoading ? (
        <Skeleton count={2} />
      ) : !product ? (
        <EmptyState title="Không tìm thấy sản phẩm" description="Sản phẩm không khả dụng." />
      ) : (
        <View style={styles.bodyWrapper}>
          <ScrollView contentContainerStyle={styles.container}>
            {product.images[0] ? (
              <Image source={{ uri: product.images[0] }} style={styles.image} />
            ) : (
              <View
                style={[
                  styles.image,
                  { backgroundColor: COLORS.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
                ]}
              >
                <ImageIcon size={36} color={COLORS.textSecondary} />
              </View>
            )}
            <Text style={[TYPOGRAPHY.caption, { marginTop: SPACING.md }]}>SKU: {product.sku}</Text>
            <Text style={[TYPOGRAPHY.h2, { marginTop: 4 }]}>{product.name}</Text>
            <View style={styles.priceRow}>
              <Text style={[TYPOGRAPHY.h2, { color: COLORS.danger }]}>
                {formatCurrency(product.variants.find(v => v.id === selectedVariantId)?.price ?? product.price)}
              </Text>
              {product.originalPrice ? (
                <Text style={styles.originalPrice}>{formatCurrency(product.originalPrice)}</Text>
              ) : null}
            </View>
            <View style={styles.memberBadge}>
              <Text style={[TYPOGRAPHY.caption, { color: COLORS.secondary, fontWeight: '700' }]}>
                Miễn phí vận chuyển từ 500.000₫
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Chọn kích cỡ</Text>
              <View style={styles.variantRow}>
                {product.variants.map((v) => {
                  const active = selectedVariantId === v.id;
                  const outOfStock = product.status === 'OUT_OF_STOCK' || v.stock <= 0;
                  return (
                    <TouchableOpacity
                      key={v.id}
                      disabled={outOfStock}
                      onPress={() => setSelectedVariantId(v.id)}
                      style={[
                        styles.variantChip,
                        active && styles.variantChipActive,
                        outOfStock && styles.variantChipDisabled,
                      ]}
                    >
                      <Text
                        style={{
                          fontWeight: '700',
                          color: outOfStock
                            ? COLORS.textSecondary
                            : active
                              ? COLORS.secondary
                              : COLORS.textPrimary,
                        }}
                      >
                        {v.size}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[TYPOGRAPHY.caption, { marginTop: 10, color: COLORS.success }]}>
                ● {product.status === 'AVAILABLE' && product.stock > 0 ? 'Còn hàng – Sẵn sàng giao ngay' : 'Hết hàng'}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Mô tả sản phẩm</Text>
              <Text style={[TYPOGRAPHY.body, { marginTop: 6, lineHeight: 21 }]}>
                {product.description}
              </Text>
            </View>
          </ScrollView>

          {/* Cai tien Usability Testing 3.5: Ghim co dinh cum nut Them vao gio & Mua ngay */}
          <View style={[styles.stickyBar, { paddingBottom: Math.max(insets.bottom, SPACING.md) }]}>
            <Button
              title="Thêm vào giỏ hàng"
              variant="outline"
              disabled={product.status === 'OUT_OF_STOCK' || product.stock <= 0}
              onPress={handleAddToCart}
              style={{ flex: 1 }}
            />
            <Button
              title="Mua ngay"
              disabled={product.status === 'OUT_OF_STOCK' || product.stock <= 0}
              onPress={handleBuyNow}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  bodyWrapper: { flex: 1 },
  container: { padding: SPACING.md, paddingBottom: 100 },
  image: { width: '100%', height: 280, borderRadius: RADIUS.card },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 6 },
  originalPrice: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textDecorationLine: 'line-through',
  },
  memberBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FEF3C7',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.md,
  },
  variantRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 10 },
  variantChip: {
    minWidth: 52,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  variantChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  variantChipDisabled: { opacity: 0.45 },
  stickyBar: {
    flexDirection: 'row',
    gap: 10,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
