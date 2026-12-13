import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Heart, ShoppingBag, X } from 'lucide-react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { ProductCard } from '../../../components/mobile/ProductCard';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { useProducts } from '../../../hooks/useProducts';
import { useCart } from '../../../hooks/useCart';
import { ProductCategory } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

const CATEGORIES: { key: 'ALL' | ProductCategory; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'JERSEY', label: 'Áo đấu' },
  { key: 'TRAINING', label: 'Trang phục tập' },
  { key: 'ACCESSORY', label: 'Phụ kiện' },
];

export const ShopScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<'ALL' | ProductCategory>('ALL');
  const { data, isLoading, isError, refetch } = useProducts();
  const { totalItems, wishlistIds } = useCart();

  const filtered = (data ?? []).filter((p) => {
    const matchCat = category === 'ALL' || p.category === category;
    const matchText = p.name.toLowerCase().includes(keyword.trim().toLowerCase());
    return matchCat && matchText;
  });

  return (
    <MobileLayout>
      <MobileHeader
        title="Cửa hàng"
        subtitle="HAGL Store Chính Hãng"
        rightSlot={
          <View style={styles.headerIcons}>
            <TouchableOpacity
              onPress={() => navigation.navigate('Wishlist')}
              style={styles.iconBtn}
            >
              <Heart color={COLORS.textOnDark} size={21} />
              {wishlistIds.length > 0 ? (
                <Text style={styles.badgeText}>{wishlistIds.length}</Text>
              ) : null}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Cart')}
              style={styles.iconBtn}
            >
              <ShoppingBag color={COLORS.primary} size={22} />
              {totalItems > 0 ? <Text style={styles.badgeText}>{totalItems}</Text> : null}
            </TouchableOpacity>
          </View>
        }
      />

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <TextInput
            placeholder="Tìm kiếm áo đấu, khăn, phụ kiện..."
            placeholderTextColor={COLORS.textSecondary}
            value={keyword}
            onChangeText={setKeyword}
            style={styles.searchInput}
          />
          {keyword.length > 0 ? (
            <TouchableOpacity onPress={() => setKeyword('')} style={{ padding: 6 }}>
              <X color={COLORS.textSecondary} size={18} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.filterRow}>
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            return (
              <TouchableOpacity
                key={c.key}
                onPress={() => setCategory(c.key)}
                style={[styles.chip, active && styles.activeChip]}
              >
                <Text
                  style={[
                    TYPOGRAPHY.caption,
                    { color: active ? COLORS.secondary : COLORS.textSecondary },
                  ]}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {isLoading ? (
        <Skeleton count={2} />
      ) : isError ? (
        <EmptyState
          isError
          title="Không thể tải cửa hàng"
          description="Vui lòng thử lại."
          actionLabel="Thử lại"
          onAction={() => refetch()}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ padding: SPACING.md }}
          ListEmptyComponent={
            <EmptyState
              title="Không tìm thấy sản phẩm phù hợp"
              description="Thử xóa từ khóa tìm kiếm hoặc chọn danh mục khác."
              actionLabel="Xóa tìm kiếm"
              onAction={() => {
                setKeyword('');
                setCategory('ALL');
              }}
            />
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
            />
          )}
        />
      )}
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  headerIcons: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badgeText: { color: COLORS.textOnDark, fontWeight: '700', fontSize: 12 },
  searchWrap: { paddingHorizontal: SPACING.md, paddingTop: SPACING.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, minHeight: 44, color: COLORS.textPrimary },
  filterRow: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeChip: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
});
