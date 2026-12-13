import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Player } from '../../types/models';
import { COLORS, RADIUS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';

interface PlayerCardProps {
  player: Player;
  onPress: () => void;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({ player, onPress }) => {
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.85} onPress={onPress}>
      <Image source={{ uri: player.avatar }} style={styles.avatar} />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>#{player.shirtNumber}</Text>
      </View>
      <Text style={[TYPOGRAPHY.h3, styles.name]} numberOfLines={1}>
        {player.name}
      </Text>
      <Text style={TYPOGRAPHY.caption}>{player.positionLabel}</Text>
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
  avatar: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
  },
  badge: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontWeight: '700',
    fontSize: 12,
    color: COLORS.secondary,
  },
  name: {
    marginTop: 8,
  },
});
