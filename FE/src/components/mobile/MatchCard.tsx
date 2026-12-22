import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bell, Calendar, ChevronRight, MapPin, PlayCircle, Ticket, Trophy } from 'lucide-react-native';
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
  isReminded?: boolean;
  onToggleReminder?: () => void;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  match,
  onPress,
  isReminded = false,
  onToggleReminder,
}) => {
  const scorers = match.events.filter((e) => e.type === 'GOAL');
  const timeText = (() => {
    const d = new Date(match.date);
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  })();

  // Card LIVE nen toi theo Page 9 mockup
  if (match.status === 'LIVE') {
    return (
      <TouchableOpacity style={styles.liveCard} activeOpacity={0.9} onPress={onPress}>
        <View style={styles.topRow}>
          <Text style={styles.liveCompText}>
            • {match.competition.toUpperCase()}
            {match.round ? ` • ${match.round.toUpperCase()}` : ''}
          </Text>
          <View style={styles.livePill}>
            <Text style={styles.livePillText}>
              • {match.isSimulation ? 'MÔ PHỎNG' : `LIVE ${match.minute ? `${match.minute}'` : ''}`}
            </Text>
          </View>
        </View>

        <View style={styles.teamsRow}>
          <View style={styles.teamCol}>
            <View style={styles.crestDark}>
              <Text style={styles.crestDarkText}>{getTeamMark(match.homeTeam)}</Text>
            </View>
            <Text style={styles.liveTeamName} numberOfLines={2}>
              {match.homeTeam}
            </Text>
            <Text style={styles.liveSub}>Chủ nhà</Text>
          </View>

          <View style={styles.liveScoreCol}>
            <Text style={styles.liveScoreText}>
              <Text style={{ color: '#FFFFFF' }}>{match.homeScore ?? 0}</Text>
              <Text style={{ color: '#64748B' }}> : </Text>
              <Text style={{ color: COLORS.primary }}>{match.awayScore ?? 0}</Text>
            </Text>
            <Text style={styles.liveHalfText}>ĐANG THI ĐẤU</Text>
          </View>

          <View style={styles.teamCol}>
            <View style={[styles.crestDark, { borderColor: COLORS.primary }]}>
              <Text style={[styles.crestDarkText, { color: COLORS.primary }]}>
                {getTeamMark(match.awayTeam)}
              </Text>
            </View>
            <Text style={[styles.liveTeamName, { color: COLORS.primary }]} numberOfLines={2}>
              {match.awayTeam}
            </Text>
            <Text style={styles.liveSub}>Đội khách</Text>
          </View>
        </View>

        {scorers.length > 0 ? (
          <View style={styles.liveScorerBar}>
            <Text style={styles.liveScorerText} numberOfLines={1}>
              ⚽ {scorers.map((s) => `${s.playerName} ${s.minute}'`).join(', ')}
            </Text>
            <Text style={styles.liveVenueText} numberOfLines={1}>
              {match.venue}
            </Text>
          </View>
        ) : null}

        <View style={styles.liveCta}>
          <PlayCircle color={COLORS.textPrimary} size={16} />
          <Text style={styles.liveCtaText}>Vào Trung Tâm Trận Đấu & Diễn Biến</Text>
        </View>
      </TouchableOpacity>
    );
  }

  // Card UPCOMING / FINISHED nen trang theo Page 9 mockup
  const isUpcoming = match.status === 'UPCOMING';
  const isFinished = match.status === 'FINISHED';

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={onPress}>
      <View style={styles.topRow}>
        <View style={styles.compPill}>
          <Text style={styles.compPillText} numberOfLines={1}>
            {match.competition}
            {match.round ? ` • ${match.round}` : ''}
          </Text>
        </View>
        {isUpcoming && onToggleReminder ? (
          <TouchableOpacity
            style={[styles.remindPill, isReminded && styles.remindPillActive]}
            onPress={(e) => {
              e.stopPropagation();
              onToggleReminder();
            }}
          >
            <Bell
              color={isReminded ? COLORS.secondary : COLORS.textPrimary}
              size={13}
            />
            <Text
              style={[
                styles.remindPillText,
                isReminded && { color: COLORS.secondary, fontWeight: '700' },
              ]}
            >
              {isReminded ? 'Đã nhắc' : 'Nhắc lịch'}
            </Text>
          </TouchableOpacity>
        ) : isFinished ? (
          <View style={styles.finishedPill}>
            <Trophy color={COLORS.primaryDark} size={12} />
            <Text style={styles.finishedPillText}>Kết thúc</Text>
          </View>
        ) : (
          <Text style={TYPOGRAPHY.caption}>
            {match.status === 'POSTPONED' ? 'Tạm hoãn' : 'Đã hủy'}
          </Text>
        )}
      </View>

      <View style={styles.teamsRow}>
        <View style={styles.teamCol}>
          <View style={styles.crestLight}>
            <Text style={styles.crestLightText}>{getTeamMark(match.homeTeam)}</Text>
          </View>
          <Text style={styles.teamName} numberOfLines={2}>
            {match.homeTeam}
          </Text>
          <Text style={[styles.teamRole, { color: COLORS.primaryDark }]}>Sân nhà</Text>
        </View>

        <View style={styles.scoreCol}>
          {isUpcoming ? (
            <>
              <Text style={styles.vsText}>VS</Text>
              {timeText ? (
                <View style={styles.timePill}>
                  <Text style={styles.timePillText}>{timeText}</Text>
                </View>
              ) : null}
            </>
          ) : isFinished ? (
            <>
              <Text style={styles.scoreText}>
                <Text style={{ color: COLORS.primaryDark }}>{match.homeScore ?? 0}</Text>
                <Text style={{ color: COLORS.textSecondary }}> - </Text>
                <Text style={{ color: COLORS.textPrimary }}>{match.awayScore ?? 0}</Text>
              </Text>
              <Text style={styles.ftLabel}>FT (HẾT GIỜ)</Text>
            </>
          ) : (
            <Text style={styles.vsText}>—</Text>
          )}
        </View>

        <View style={styles.teamCol}>
          <View style={[styles.crestLight, styles.awayCrestLight]}>
            <Text style={[styles.crestLightText, { color: COLORS.textSecondary }]}>
              {getTeamMark(match.awayTeam)}
            </Text>
          </View>
          <Text style={styles.teamName} numberOfLines={2}>
            {match.awayTeam}
          </Text>
          <Text style={styles.teamRole}>Đội khách</Text>
        </View>
      </View>

      {isFinished && scorers.length > 0 ? (
        <View style={styles.metaStrip}>
          <Text style={styles.metaStripText} numberOfLines={1}>
            ⚽ {scorers.map((g) => `${g.playerName} (${g.minute}')`).join(', ')}
          </Text>
          <Text style={styles.metaStripText} numberOfLines={1}>
            {match.venue}
          </Text>
        </View>
      ) : (
        <View style={styles.metaStrip}>
          <View style={styles.metaStripItem}>
            <Calendar color={COLORS.primaryDark} size={13} />
            <Text style={styles.metaStripText}>{formatDateTime(match.date)}</Text>
          </View>
          <View style={styles.metaStripItem}>
            <MapPin color={COLORS.primaryDark} size={13} />
            <Text style={styles.metaStripText} numberOfLines={1}>
              {match.venue}
            </Text>
          </View>
        </View>
      )}

      {isUpcoming ? (
        <View style={styles.btnPair}>
          <TouchableOpacity style={styles.redBtn} onPress={onPress}>
            <Ticket color="#FFFFFF" size={14} />
            <Text style={styles.redBtnText}>Thông tin vé</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.grayBtn} onPress={onPress}>
            <Text style={styles.grayBtnText}>Chi tiết</Text>
            <ChevronRight color={COLORS.textPrimary} size={15} />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.grayFullBtn}>
          <PlayCircle color={COLORS.danger} size={15} />
          <Text style={styles.grayBtnText}>Xem Diễn Biến & Thống Kê</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  liveCard: {
    backgroundColor: COLORS.darkCard,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  liveCompText: { color: COLORS.primary, fontSize: 11, fontWeight: '700', flex: 1 },
  livePill: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  livePillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  crestDark: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.darkSurface,
    borderWidth: 1.5,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestDarkText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  liveTeamName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  liveSub: { color: '#94A3B8', fontSize: 11 },
  liveScoreCol: { alignItems: 'center', minWidth: 96 },
  liveScoreText: { fontSize: 34, fontWeight: '800' },
  liveHalfText: { color: COLORS.primary, fontSize: 10, fontWeight: '700', marginTop: 2 },
  liveScorerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 12,
  },
  liveScorerText: { color: COLORS.primary, fontSize: 11, fontWeight: '600', flex: 1 },
  liveVenueText: { color: '#CBD5E1', fontSize: 11 },
  liveCta: {
    marginTop: 12,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.button,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  liveCtaText: { color: COLORS.textPrimary, fontWeight: '700', fontSize: 13 },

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
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
  },
  compPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    flexShrink: 1,
  },
  compPillText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },
  remindPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  remindPillActive: { backgroundColor: COLORS.primarySoft },
  remindPillText: { fontSize: 11, fontWeight: '600', color: COLORS.textPrimary },
  finishedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  finishedPillText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },

  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  teamCol: { flex: 1, alignItems: 'center', gap: 5 },
  crestLight: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  awayCrestLight: {
    backgroundColor: COLORS.surfaceMuted,
    borderColor: COLORS.border,
  },
  crestLightText: { fontSize: 11, fontWeight: '800', color: COLORS.secondary },
  teamName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  teamRole: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  scoreCol: { alignItems: 'center', minWidth: 80 },
  vsText: { fontSize: 22, fontWeight: '800', color: '#94A3B8' },
  timePill: {
    marginTop: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  timePillText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  scoreText: { fontSize: 28, fontWeight: '800' },
  ftLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary, marginTop: 2 },

  metaStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 14,
  },
  metaStripItem: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  metaStripText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },

  btnPair: { flexDirection: 'row', gap: 10, marginTop: 12 },
  redBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.danger,
    paddingVertical: 11,
    borderRadius: RADIUS.button,
  },
  redBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  grayBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingVertical: 11,
    borderRadius: RADIUS.button,
  },
  grayFullBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceMuted,
    paddingVertical: 11,
    borderRadius: RADIUS.button,
  },
  grayBtnText: { color: COLORS.textPrimary, fontWeight: '700', fontSize: 13 },
});
