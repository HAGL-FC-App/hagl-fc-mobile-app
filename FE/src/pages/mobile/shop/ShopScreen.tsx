import { useLeagueSeason } from '../../../hooks/useLeagueSeason';
import React, { useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  Bell,
  ChevronRight,
  Heart,
  Search,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { ProductCard } from '../../../components/mobile/ProductCard';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { useProducts } from '../../../hooks/useProducts';
import { useCart } from '../../../hooks/useCart';
import { useNotificationStore } from '../../../store/notificationStore';
import { ProductCategory } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatCurrency } from '../../../utils/formatCurrency';

const CATEGORIES: { key: 'ALL' | ProductCategory; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'JERSEY', label: 'Áo đấu chính thức' },
  { key: 'TRAINING', label: 'Áo tập & Di chuyển' },
  { key: 'ACCESSORY', label: 'Phụ kiện' },
];

export const ShopScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const season = useLeagueSeason();
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<'ALL' | ProductCategory>('ALL');
  const { data, isLoading, isError, refetch } = useProducts();
  const { totalItems, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useNotificationStore();

  const featured = data?.[0];
  const filtered = (data ?? []).filter((p) => {
    const matchCat = category === 'ALL' || p.category === category;
    const matchText = p.name.toLowerCase().includes(keyword.trim().toLowerCase());
    return matchCat && matchText;
  });

  const renderHeader = () => (
    <View>
      {/* Sub-header theo Page 10 mockup */}
      <View style={styles.subHeader}>
        <View>
          <Text style={styles.officialLabel}>OFFICIAL MERCHANDISE</Text>
          <Text style={TYPOGRAPHY.h2}>HAGL Store</Text>
        </View>
        <View style={styles.circleActions}>
          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => navigation.navigate('Wishlist')}
          >
            <Heart color={COLORS.textPrimary} size={18} />
            {wishlistIds.length > 0 ? <View style={styles.redDot} /> : null}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => navigation.navigate('Cart')}
          >
            <ShoppingBag color={COLORS.textPrimary} size={18} />
            {totalItems > 0 ? (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{totalItems}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      {/* Thanh tim kiem bo tron */}
      <View style={styles.searchBox}>
        <Search color={COLORS.textSecondary} size={17} />
        <TextInput
          placeholder="Tìm kiếm áo đấu, khăn, nón lưu niệm..."
          placeholderTextColor={COLORS.textSecondary}
          value={keyword}
          onChangeText={setKeyword}
          style={styles.searchInput}
        />
        {keyword.length > 0 ? (
          <TouchableOpacity onPress={() => setKeyword('')} style={{ padding: 6 }}>
            <X color={COLORS.textSecondary} size={16} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Hero Banner toi theo Page 10 mockup */}
      {featured && !keyword ? (
        <TouchableOpacity
          style={styles.heroBanner}
          activeOpacity={0.92}
          onPress={() => navigation.navigate('ProductDetail', { productId: featured.id })}
        >
          <View style={styles.heroBannerTop}>
            <View style={styles.seasonPill}>
              <Text style={styles.seasonPillText}>{season ? `• MÙA GIẢI ${season}` : '• CỬA HÀNG'}</Text>
            </View>
            <View style={styles.discountPill}>
              <Text style={styles.discountPillText}>HAGL FC</Text>
            </View>
          </View>
          <Text style={styles.heroEyebrow}>PLAYER AUTHENTIC EDITION</Text>
          <Text style={styles.heroTitle}>{featured.name.toUpperCase()}</Text>
          <Text style={styles.heroDesc} numberOfLines={2}>
            {featured.description}
          </Text>
          <View style={styles.heroBottom}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={styles.heroPrice}>{formatCurrency(featured.price)}</Text>
              {featured.originalPrice ? (
                <Text style={styles.heroOrigPrice}>
                  {formatCurrency(featured.originalPrice)}
                </Text>
              ) : null}
            </View>
            <View style={styles.heroCta}>
              <Text style={styles.heroCtaText}>Khám phá ngay</Text>
              <ArrowRight color="#FFFFFF" size={14} />
            </View>
          </View>
        </TouchableOpacity>
      ) : null}

      {/* Danh muc san pham */}
      <View style={styles.catHeader}>
        <Text style={TYPOGRAPHY.h3}>Danh mục sản phẩm</Text>
        <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, fontWeight: '700' }]}>
          Tất cả ({data?.length ?? 0})
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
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
                  { fontWeight: '700', color: active ? '#FFFFFF' : COLORS.textPrimary },
                ]}
              >
                {c.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.listHeading}>
        <View style={styles.redDotInline} />
        <Text style={TYPOGRAPHY.h3}>Vật phẩm chính hãng</Text>
      </View>
    </View>
  );

  const renderFooter = () => (
    <TouchableOpacity
      style={styles.memberPromo}
      onPress={() => navigation.navigate('AccountTab')}
    >
      <View style={styles.memberPromoIcon}>
        <Tag color="#FFFFFF" size={18} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={TYPOGRAPHY.h3}>Đặc quyền Hội Viên HAGL</Text>
        <Text style={TYPOGRAPHY.caption}>Miễn phí giao hàng cho đơn từ 500.000₫</Text>
      </View>
      <ChevronRight color={COLORS.primaryDark} size={18} />
    </TouchableOpacity>
  );

  return (
    <MobileLayout>
      <MobileHeader
        title="Cửa Hàng"
        subtitle="HAGL FC"
        onProfilePress={() => navigation.navigate('AccountTab')}
        rightSlot={
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={{ padding: 6 }}>
            <Bell color={COLORS.textPrimary} size={20} />
          </TouchableOpacity>
        }
      />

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
          contentContainerStyle={{ padding: SPACING.md, paddingBottom: SPACING.xl }}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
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
              isLiked={wishlistIds.includes(item.id)}
              onToggleLike={() => {
                const liked = wishlistIds.includes(item.id);
                toggleWishlist(item.id);
                showToast(liked ? 'Đã bỏ khỏi yêu thích' : 'Đã thêm vào sản phẩm yêu thích');
              }}
              onQuickAdd={() => navigation.navigate('ProductDetail', { productId: item.id })}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
            />
          )}
        />
      )}
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  officialLabel: { fontSize: 10, fontWeight: '800', color: COLORS.danger, letterSpacing: 0.6 },
  circleActions: { flexDirection: 'row', gap: 10 },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.danger,
  },
  countBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    marginBottom: SPACING.md,
  },
  searchInput: { flex: 1, minHeight: 42, color: COLORS.textPrimary },
  heroBanner: {
    backgroundColor: COLORS.darkCard,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  heroBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  seasonPill: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  seasonPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  discountPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  discountPillText: { color: COLORS.textPrimary, fontSize: 10, fontWeight: '800' },
  heroEyebrow: { color: COLORS.primary, fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  heroTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', marginTop: 4 },
  heroDesc: { color: '#CBD5E1', fontSize: 12, marginTop: 4, lineHeight: 18 },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  heroPrice: { color: COLORS.primary, fontSize: 17, fontWeight: '800' },
  heroOrigPrice: {
    color: '#94A3B8',
    fontSize: 12,
    textDecorationLine: 'line-through',
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.danger,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  heroCtaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  catHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  filterRow: { gap: 8, paddingBottom: 14 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
  },
  activeChip: { backgroundColor: COLORS.textPrimary },
  listHeading: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  redDotInline: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.danger },
  memberPromo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FEF3C7',
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginTop: 4,
  },
  memberPromoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.goldBrown,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
