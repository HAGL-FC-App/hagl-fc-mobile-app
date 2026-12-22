import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Heart, Image as ImageIcon, ShoppingCart, Star } from 'lucide-react-native';
import { Product } from '../../types/models';
import { COLORS, RADIUS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';
import { formatCurrency } from '../../utils/formatCurrency';

interface ProductCardProps {
  product: Product;
  onPress: () => void;
  isLiked?: boolean;
  onToggleLike?: () => void;
  onQuickAdd?: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onPress,
  isLiked = false,
  onToggleLike,
  onQuickAdd,
}) => {
  const isHot = product.badge === 'HOT';

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={onPress}>
      <View style={styles.imageWrap}>
        {product.images[0] ? (
          <Image source={{ uri: product.images[0] }} style={styles.image} />
        ) : (
          <View style={[styles.image, { alignItems: 'center', justifyContent: 'center' }]}>
            <ImageIcon size={28} color={COLORS.textSecondary} />
          </View>
        )}
        {product.badge ? (
          <View
            style={[
              styles.badge,
              { backgroundColor: isHot ? COLORS.danger : 'rgba(255,255,255,0.92)' },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                { color: isHot ? '#FFFFFF' : COLORS.textPrimary },
              ]}
            >
              {isHot ? 'HOT' : '✓ CHÍNH HÃNG'}
            </Text>
          </View>
        ) : null}
        {onToggleLike ? (
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={(e) => {
              e.stopPropagation();
              onToggleLike();
            }}
          >
            <Heart
              size={15}
              color={isLiked ? COLORS.danger : COLORS.textSecondary}
              fill={isLiked ? COLORS.danger : 'transparent'}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.ratingRow}>
          <Star size={11} color={COLORS.primary} fill={COLORS.primary} />
          <Text style={styles.ratingText}>4.9</Text>
          <Text style={styles.stockText}>
            • {product.stock > 0 ? 'Còn hàng' : 'Hết hàng'}
          </Text>
        </View>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <View style={styles.bottomRow}>
          <Text style={styles.price}>{formatCurrency(product.price)}</Text>
          {onQuickAdd ? (
            <TouchableOpacity
              style={[styles.cartBtn, product.stock <= 0 && { opacity: 0.4 }]}
              disabled={product.stock <= 0}
              onPress={(e) => {
                e.stopPropagation();
                onQuickAdd();
              }}
            >
              <ShoppingCart size={14} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  imageWrap: { position: 'relative' },
  image: {
    width: '100%',
    height: 155,
    backgroundColor: COLORS.surfaceMuted,
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: 10 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  ratingText: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary },
  stockText: { fontSize: 10, color: COLORS.textSecondary },
  name: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
    fontWeight: '700',
    minHeight: 36,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.danger,
  },
  cartBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
