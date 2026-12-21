import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Match } from '../../types/models';
import { COLORS, RADIUS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';
import { formatDateTime } from '../../utils/formatDate';

function getTeamMark(name: string) {
  if (/hoàng anh gia lai/i.test(name)) return 'HAGL';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

interface MatchCardProps {
  match: Match;
  onPress: () => void;
}

export const MatchCard: React.FC<MatchCardProps> = ({ match, onPress }) => {
  const statusLabel =
    match.status === 'LIVE' && match.isSimulation
      ? 'DỮ LIỆU MÔ PHỎNG'
      : match.status === 'LIVE'
      ? `LIVE${match.minute ? ` ${match.minute}'` : ''}`
      : match.status === 'FINISHED'
      ? 'ĐÃ KẾT THÚC'
      : match.status === 'POSTPONED'
        ? 'TẠM HOÃN'
        : match.status === 'CANCELLED'
          ? 'ĐÃ HỦY'
          : 'SẮP DIỄN RA';

  const statusColor =
    match.status === 'LIVE' && !match.isSimulation
      ? COLORS.danger
      : match.isSimulation
      ? COLORS.textSecondary
      : match.status === 'FINISHED'
      ? COLORS.textSecondary
      : match.status === 'POSTPONED' || match.status === 'CANCELLED'
        ? COLORS.textSecondary
      : COLORS.primaryDark;

  const scorers = match.events.filter((e) => e.type === 'GOAL');
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.86} onPress={onPress}>
      <View style={styles.topRow}>
        <Text style={TYPOGRAPHY.caption}>
          {match.competition} • {match.round}
        </Text>
        <Text style={[TYPOGRAPHY.caption, { color: statusColor, fontWeight: '700' }]}>
          {statusLabel}
        </Text>
      </View>

      <View style={styles.teamsRow}>
        <View style={styles.teamColumn}>
          <View style={styles.homeCrest}><Text style={styles.crestText}>{getTeamMark(match.homeTeam)}</Text></View>
          <Text style={[TYPOGRAPHY.h3, styles.teamName]} numberOfLines={2}>{match.homeTeam}</Text>
        </View>

        {/* Quy tac 3.1 & 3.4: Khong hien thi ty so cho tran chua dien ra */}
        <View style={styles.scoreBox}>
          {match.status === 'UPCOMING' ? (
            <Text style={[TYPOGRAPHY.h3, { color: COLORS.primary }]}>VS</Text>
          ) : match.status === 'POSTPONED' || match.status === 'CANCELLED' ? (
            <Text style={[TYPOGRAPHY.h3, { color: COLORS.primary }]}>—</Text>
          ) : (
            <Text style={[TYPOGRAPHY.h2, { color: COLORS.textOnDark }]}>
              {match.homeScore != null && match.awayScore != null
                ? `${match.homeScore} - ${match.awayScore}`
                : '—'}
            </Text>
          )}
        </View>

        <View style={styles.teamColumn}>
          <View style={styles.awayCrest}><Text style={styles.crestText}>{getTeamMark(match.awayTeam)}</Text></View>
          <Text style={[TYPOGRAPHY.h3, styles.teamName, { textAlign: 'center' }]} numberOfLines={2}>
            {match.awayTeam}
          </Text>
        </View>
      </View>

      {(match.status === 'LIVE' || match.status === 'FINISHED') && scorers.length > 0 ? (
        <View style={styles.scorersBox}>
          {scorers.map((g) => (
            <Text key={g.id} style={TYPOGRAPHY.caption}>
              ⚽ {g.playerName} ({g.minute})
            </Text>
          ))}
        </View>
      ) : null}

      <View style={styles.footerRow}>
        <Text style={TYPOGRAPHY.caption}>
          {formatDateTime(match.date)} • {match.venue}
        </Text>
        <Text style={TYPOGRAPHY.caption}>{match.sourceRef}</Text>
      </View>
    </TouchableOpacity>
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
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  teamColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  teamName: { textAlign: 'center' },
  homeCrest: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  awayCrest: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.secondaryLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  crestText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },
  scoreBox: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    minWidth: 72,
    alignItems: 'center',
  },
  scorersBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 2,
  },
  footerRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
