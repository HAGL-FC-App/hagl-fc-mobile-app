import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Product } from '../../types/models';
import { COLORS, RADIUS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';
import { formatCurrency } from '../../utils/formatCurrency';

interface ProductCardProps {
  product: Product;
  onPress: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onPress }) => {
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.85} onPress={onPress}>
      <Image source={{ uri: product.images[0] }} style={styles.image} />
      {product.badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {product.badge === 'CHINH_HANG' ? 'CHÍNH HÃNG' : 'HOT'}
          </Text>
        </View>
      ) : null}
      <Text style={[TYPOGRAPHY.body, styles.name]} numberOfLines={2}>
        {product.name}
      </Text>
      <Text style={[TYPOGRAPHY.h3, { color: COLORS.secondary }]}>
        {formatCurrency(product.price)}
      </Text>
      <Text style={[TYPOGRAPHY.caption, { color: product.stock > 0 ? COLORS.success : COLORS.danger }]}>
        {product.stock > 0 ? 'Còn hàng' : 'Hết hàng'}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  image: {
    width: '100%',
    height: 145,
    borderRadius: 12,
    backgroundColor: COLORS.background,
  },
  badge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  name: {
    marginTop: 8,
    marginBottom: 4,
    fontWeight: '600',
  },
});
