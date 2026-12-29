import React from 'react';
import { PlayerPortrait } from './PlayerPortrait';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Player } from '../../types/models';
import { COLORS, RADIUS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';

interface PlayerCardProps {
  player: Player;
  onPress: () => void;
}

const POS_BG: Record<Player['position'], string> = {
  GK: '#334155',
  DF: '#475569',
  MF: COLORS.goldBrown,
  FW: COLORS.danger,
};

export const PlayerCard: React.FC<PlayerCardProps> = ({ player, onPress }) => {
  const shortName = player.name.split(' ').slice(-2).join(' ').toUpperCase();
  const topHighlight = player.isCaptain
    ? 'THỦ QUÂN'
    : player.statistics?.goals
      ? `⚽ ${player.statistics.goals} BÀN THẮNG`
      : player.height
        ? player.height.toUpperCase()
        : null;

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={onPress}>
      <View style={styles.imageWrap}>
        <PlayerPortrait uri={player.avatar} name={player.name} style={styles.avatar} />
        {topHighlight ? (
          <View
            style={[
              styles.topBadge,
              {
                backgroundColor: player.isCaptain
                  ? COLORS.danger
                  : player.statistics?.goals
                    ? COLORS.goldBrown
                    : 'rgba(255,255,255,0.9)',
              },
            ]}
          >
            <Text
              style={[
                styles.topBadgeText,
                {
                  color:
                    player.isCaptain || player.statistics?.goals
                      ? '#FFFFFF'
                      : COLORS.textPrimary,
                },
              ]}
            >
              {topHighlight}
            </Text>
          </View>
        ) : null}

        <View style={styles.bottomOverlay}>
          <View style={[styles.posBadge, { backgroundColor: POS_BG[player.position] }]}>
            <Text style={styles.posBadgeText}>{player.positionLabel.toUpperCase()}</Text>
          </View>
          <Text style={styles.shirtNum}>#{player.shirtNumber}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.shortName} numberOfLines={1}>
          {shortName}
        </Text>
        <Text style={TYPOGRAPHY.caption} numberOfLines={1}>
          {player.name}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.footerText} numberOfLines={1}>
            {player.nationality}
          </Text>
          <View style={styles.arrowCircle}>
            <ChevronRight size={13} color={COLORS.textPrimary} />
          </View>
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
  avatar: {
    width: '100%',
    height: 170,
    backgroundColor: COLORS.darkCard,
  },
  topBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  topBadgeText: { fontSize: 9, fontWeight: '800' },
  bottomOverlay: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  posBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  posBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  shirtNum: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowRadius: 4,
  },
  body: { padding: 10 },
  shortName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primaryDark,
    flex: 1,
  },
  arrowCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
