import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Radio } from 'lucide-react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import { useMatchDetail } from '../../../hooks/useMatches';
import { useNotificationStore } from '../../../store/notificationStore';
import { cancelMatchReminder, scheduleMatchReminder } from '../../../services/notificationService';
import { MatchEvent } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

function getCountdown(targetIso: string, now: number) {
  const diff = Math.max(0, new Date(targetIso).getTime() - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

function getEventLabel(event: MatchEvent) {
  const labels = {
    GOAL: 'Bàn thắng',
    YELLOW_CARD: 'Thẻ vàng',
    RED_CARD: 'Thẻ đỏ',
    SUB: 'Thay người',
    VAR: 'VAR',
  };
  return labels[event.type];
}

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

function isStale(lastUpdatedAt?: string) {
  if (!lastUpdatedAt) return true;
  const timestamp = new Date(lastUpdatedAt).getTime();
  return !Number.isFinite(timestamp) || Date.now() - timestamp > 120_000;
}

export const MatchDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { matchId } = route.params;
  const { data: match, isLoading, isError, refetch } = useMatchDetail(matchId);
  const { remindedMatchIds, toggleMatchReminder, showToast } = useNotificationStore();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (match?.status !== 'UPCOMING' && match?.status !== 'LIVE') return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [match?.status]);

  useEffect(() => {
    if (match?.status !== 'LIVE' || match.isSimulation) return;
    const interval = setInterval(() => {
      void refetch();
    }, 15_000);
    return () => clearInterval(interval);
  }, [match?.isSimulation, match?.status, refetch]);

  const isReminded = remindedMatchIds.includes(matchId);
  const countdown = match?.status === 'UPCOMING' ? getCountdown(match.date, now) : null;
  const actualLive = match?.status === 'LIVE' && !match.isSimulation;
  const staleLiveData = actualLive && (isError || isStale(match.lastUpdatedAt));

  return (
    <MobileStackLayout title="Chi Tiết Trận Đấu" onBack={() => navigation.goBack()}>
      {isLoading ? (
        <Skeleton count={2} />
      ) : !match ? (
        <EmptyState
          isError
          title="Không thể tải chi tiết trận đấu"
          description="Đã xảy ra lỗi khi kết nối dữ liệu."
          actionLabel="Thử lại"
          onAction={() => refetch()}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.hero}>
            <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>
              {match.competition.toUpperCase()} • {match.round.toUpperCase()}
            </Text>
            <View style={styles.teamRow}>
              <View style={styles.teamBlock}>
                <View style={styles.crest}>
                  <Text style={styles.crestText}>{getTeamMark(match.homeTeam)}</Text>
                </View>
                <Text style={[TYPOGRAPHY.caption, styles.teamName]}>{match.homeTeam}</Text>
              </View>
              <View style={styles.matchScore}>
                {match.status === 'UPCOMING' ? (
                  <Text style={[TYPOGRAPHY.h2, { color: COLORS.primary }]}>VS</Text>
                ) : match.status === 'POSTPONED' || match.status === 'CANCELLED' ? (
                  <Text style={[TYPOGRAPHY.h2, { color: COLORS.primary }]}>—</Text>
                ) : (
                  <Text style={[TYPOGRAPHY.h1, { color: COLORS.textOnDark }]}>
                    {match.homeScore != null && match.awayScore != null
                      ? `${match.homeScore} - ${match.awayScore}`
                      : '—'}
                  </Text>
                )}
                {actualLive ? (
                  <View style={styles.liveLabel}>
                    <Radio color="#FFFFFF" size={12} />
                    <Text style={styles.liveText}>
                      LIVE{match.minute ? ` ${match.minute}'` : ''}
                    </Text>
                  </View>
                ) : match.isSimulation ? (
                  <Text style={styles.simulationText}>DỮ LIỆU MÔ PHỎNG</Text>
                ) : match.status === 'POSTPONED' ? (
                  <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>TẠM HOÃN</Text>
                ) : match.status === 'CANCELLED' ? (
                  <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>ĐÃ HỦY</Text>
                ) : (
                  <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>
                    {match.status === 'UPCOMING' ? 'SẮP DIỄN RA' : 'ĐÃ KẾT THÚC'}
                  </Text>
                )}
              </View>
              <View style={styles.teamBlock}>
                <View style={[styles.crest, styles.awayCrest]}>
                  <Text style={styles.crestText}>{getTeamMark(match.awayTeam)}</Text>
                </View>
                <Text style={[TYPOGRAPHY.caption, styles.teamName]}>{match.awayTeam}</Text>
              </View>
            </View>

            {countdown ? (
              <>
                <Text style={[TYPOGRAPHY.caption, { color: '#CBD5E1', marginTop: 16 }]}>
                  ĐẾM NGƯỢC GIỜ BÓNG LĂN
                </Text>
                <View style={styles.countdownRow}>
                  {[
                    { label: 'Ngày', val: countdown.days },
                    { label: 'Giờ', val: countdown.hours },
                    { label: 'Phút', val: countdown.minutes },
                    { label: 'Giây', val: countdown.seconds },
                  ].map((box) => (
                    <View key={box.label} style={styles.timeBox}>
                      <Text style={[TYPOGRAPHY.h2, { color: COLORS.primary }]}>
                        {String(box.val).padStart(2, '0')}
                      </Text>
                      <Text style={[TYPOGRAPHY.caption, { color: '#CBD5E1' }]}>{box.label}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
            <Text style={[TYPOGRAPHY.caption, { color: '#CBD5E1', marginTop: 14 }]}>
              {formatDateTime(match.date)}
            </Text>
            <Text style={[TYPOGRAPHY.caption, { color: '#CBD5E1', marginTop: 4 }]}>
              {match.venue}
            </Text>
          </View>

          {staleLiveData ? (
            <View style={styles.warning}>
              <AlertTriangle color={COLORS.danger} size={18} />
              <Text style={[TYPOGRAPHY.caption, { color: COLORS.danger, flex: 1 }]}>
                Dữ liệu trực tiếp chưa được cập nhật. Đang giữ thông tin gần nhất.
              </Text>
              <Button title="Thử lại" variant="secondary" onPress={() => void refetch()} />
            </View>
          ) : null}
          {actualLive && match.lastUpdatedAt ? (
            <Text style={[TYPOGRAPHY.caption, styles.updatedAt]}>
              Cập nhật lần cuối: {formatDateTime(match.lastUpdatedAt)}
            </Text>
          ) : null}

          {match.status === 'UPCOMING' ? (
            <Button
              title={isReminded ? 'Đã đặt nhắc nhở trận đấu' : 'Đặt nhắc nhở'}
              variant={isReminded ? 'secondary' : 'primary'}
              onPress={() => {
                const updateReminder = async () => {
                  try {
                    if (isReminded) {
                      await cancelMatchReminder(match.id);
                    } else {
                      await scheduleMatchReminder(match);
                    }
                    toggleMatchReminder(match.id);
                    showToast(
                      isReminded ? 'Đã hủy nhắc nhở trận đấu' : 'Đã lưu nhắc nhở trận đấu'
                    );
                  } catch (error) {
                    showToast(
                      error instanceof Error ? error.message : 'Không thể cập nhật nhắc nhở',
                      'ERROR'
                    );
                  }
                };
                void updateReminder();
              }}
              style={{ marginBottom: SPACING.md }}
            />
          ) : null}

          {match.status === 'UPCOMING' && match.recentForm ? (
            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Phong độ 5 trận gần nhất</Text>
              {[
                { team: match.homeTeam, form: match.recentForm.home },
                { team: match.awayTeam, form: match.recentForm.away },
              ].map(({ team, form }) => (
                <View key={team} style={styles.formRow}>
                  <Text style={[TYPOGRAPHY.caption, styles.formTeam]} numberOfLines={1}>
                    {team}
                  </Text>
                  <View style={styles.badges}>
                    {form.map((result, index) => (
                      <View
                        key={`${result}-${index}`}
                        style={[
                          styles.formBadge,
                          {
                            backgroundColor:
                              result === 'W'
                                ? COLORS.success
                                : result === 'D'
                                ? COLORS.primaryDark
                                : COLORS.danger,
                          },
                        ]}
                      >
                        <Text style={styles.formBadgeText}>{result}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
          {match.status === 'UPCOMING' && match.headToHead ? (
            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Lịch sử đối đầu</Text>
              <Text style={[TYPOGRAPHY.body, { marginTop: SPACING.sm }]}>
                HAGL thắng {match.headToHead.homeWins} • Hòa {match.headToHead.draws} • Đối thủ
                thắng {match.headToHead.awayWins}
              </Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={TYPOGRAPHY.h3}>
              {match.status === 'LIVE' || match.status === 'FINISHED'
                ? 'Đội hình thi đấu'
                : 'Đội hình dự kiến'}
            </Text>
            {match.status !== 'POSTPONED' && match.status !== 'CANCELLED' && match.lineup ? (
              <>
                {match.lineup.formation ? (
                  <Text style={[TYPOGRAPHY.body, styles.formation]}>
                    Sơ đồ chiến thuật: {match.lineup.formation}
                  </Text>
                ) : null}
                <View style={styles.lineupGrid}>
                  {match.lineup.startingXI.map((player) => (
                    <View key={player.number} style={styles.playerChip}>
                      <Text style={styles.playerName}>
                        #{player.number} {player.name}
                      </Text>
                      <Text style={TYPOGRAPHY.caption}>{player.role}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <Text style={[TYPOGRAPHY.body, styles.mutedText]}>
                Đội hình thi đấu chưa được cập nhật
              </Text>
            )}
          </View>

          {match.status === 'LIVE' || match.status === 'FINISHED' ? (
            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Dòng thời gian sự kiện</Text>
              {match.events.length ? (
                match.events.map((event) => (
                  <View key={event.id} style={styles.eventRow}>
                    <Text style={[TYPOGRAPHY.caption, styles.eventMinute]}>
                      {event.minute}'
                    </Text>
                    <View style={styles.eventCopy}>
                      <Text style={TYPOGRAPHY.body}>{getEventLabel(event)}</Text>
                      <Text style={TYPOGRAPHY.caption}>
                        {event.playerName}
                        {event.assistBy ? ` • Kiến tạo: ${event.assistBy}` : ''}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={[TYPOGRAPHY.body, styles.mutedText]}>
                  Chưa có sự kiện trận đấu được cập nhật.
                </Text>
              )}
            </View>
          ) : null}

          {(match.status === 'LIVE' || match.status === 'FINISHED') && match.statistics ? (
            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Thống kê trận đấu</Text>
              <Text style={[TYPOGRAPHY.body, styles.statLine]}>
                Kiểm soát bóng: {match.statistics.possessionHome}% -{' '}
                {match.statistics.possessionAway}%
              </Text>
              <Text style={[TYPOGRAPHY.body, styles.statLine]}>
                Tổng số cú sút: {match.statistics.shotsHome} - {match.statistics.shotsAway}
              </Text>
              <Text style={[TYPOGRAPHY.body, styles.statLine]}>
                Sút trúng đích: {match.statistics.shotsOnTargetHome} -{' '}
                {match.statistics.shotsOnTargetAway}
              </Text>
              <Text style={[TYPOGRAPHY.body, styles.statLine]}>
                Phạt góc: {match.statistics.cornersHome} - {match.statistics.cornersAway}
              </Text>
            </View>
          ) : null}
          <Text style={[TYPOGRAPHY.caption, styles.source]}>{match.sourceRef}</Text>
        </ScrollView>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  hero: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  teamRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  teamBlock: { flex: 1, alignItems: 'center', gap: SPACING.sm },
  crest: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  awayCrest: { backgroundColor: COLORS.secondaryLight },
  crestText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  teamName: { color: '#FFFFFF', textAlign: 'center' },
  matchScore: { alignItems: 'center', minWidth: 88 },
  liveLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 4,
  },
  liveText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  simulationText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  countdownRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  timeBox: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 54,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.card,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  updatedAt: { textAlign: 'right', marginBottom: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  formTeam: { flex: 1 },
  badges: { flexDirection: 'row', gap: 6 },
  formBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBadgeText: { color: '#FFFFFF', fontWeight: '700', fontSize: 11 },
  formation: { marginTop: 6, color: COLORS.secondary, fontWeight: '600' },
  lineupGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  playerChip: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  playerName: { fontWeight: '700', color: COLORS.secondary },
  mutedText: { marginTop: 6, color: COLORS.textSecondary },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: SPACING.sm,
    gap: SPACING.md,
  },
  eventMinute: { width: 32, color: COLORS.primaryDark, fontWeight: '700' },
  eventCopy: { flex: 1 },
  statLine: { marginTop: 6 },
  source: { textAlign: 'center', marginBottom: SPACING.md },
});
