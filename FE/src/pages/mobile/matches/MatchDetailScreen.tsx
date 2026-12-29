import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, Bell, MapPin, Radio, Ticket, Trophy } from 'lucide-react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import { useMatchDetail } from '../../../hooks/useMatches';
import { useNotificationStore } from '../../../store/notificationStore';
import { cancelMatchReminder, scheduleMatchReminder } from '../../../services/notificationService';
import { MatchEvent, MatchLineupSlot } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

type DetailTab = 'OVERVIEW' | 'LINEUP' | 'STATS';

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

// Chia 11 cau thu thanh 4 hang tren san (FW / MF / DF / GK) theo mockup Page 1 & Page 8
function groupLineupRows(slots: MatchLineupSlot[]): MatchLineupSlot[][] {
  const gk = slots.filter((s) => /gk|thủ môn/i.test(s.role));
  const df = slots.filter((s) => /df|cb|lb|rb|hậu vệ|trung vệ/i.test(s.role));
  const mf = slots.filter((s) => /mf|cm|dm|am|tiền vệ/i.test(s.role));
  const fw = slots.filter((s) => /fw|st|lw|rw|tiền đạo/i.test(s.role));
  const matched = new Set([...gk, ...df, ...mf, ...fw]);
  const others = slots.filter((s) => !matched.has(s));

  if (gk.length || df.length || mf.length || fw.length) {
    return [fw, [...mf, ...others], df, gk].filter((row) => row.length > 0);
  }
  return [slots.slice(0, 3), slots.slice(3, 6), slots.slice(6, 10), slots.slice(10)].filter(
    (row) => row.length > 0
  );
}

export const MatchDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { matchId } = route.params;
  const { data: match, isLoading, isError, refetch } = useMatchDetail(matchId);
  const { remindedMatchIds, toggleMatchReminder, showToast } = useNotificationStore();
  const [now, setNow] = useState(Date.now());
  const [activeTab, setActiveTab] = useState<DetailTab>('LINEUP');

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
  const isFinishedOrLive = match?.status === 'FINISHED' || match?.status === 'LIVE';

  const handleReminder = async () => {
    if (!match) return;
    try {
      if (isReminded) {
        await cancelMatchReminder(match.id);
      } else {
        await scheduleMatchReminder(match);
      }
      toggleMatchReminder(match.id);
      showToast(isReminded ? 'Đã hủy nhắc nhở trận đấu' : 'Đã lưu nhắc nhở trận đấu');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Không thể cập nhật nhắc nhở',
        'ERROR'
      );
    }
  };

  const [side, setSide] = useState<'HOME' | 'AWAY'>('HOME');
  const starters = match?.lineup?.startingXI ?? [];
  const bothTeams = starters.some(s => s.team === 'HOME') && starters.some(s => s.team === 'AWAY');
  const selectedSide = bothTeams ? side : (starters[0]?.team ?? 'HOME');
  const onSelectedSide = (s: MatchLineupSlot) => !bothTeams || s.team === selectedSide;
  const substitutes = match?.lineup?.substitutes.filter(onSelectedSide) ?? [];
  const renderPitch = (greenPitch: boolean) => {
    if (!match?.lineup?.startingXI.length) {
      return (
        <Text style={[TYPOGRAPHY.body, styles.mutedText]}>
          Đội hình thi đấu chưa được cập nhật
        </Text>
      );
    }
    const rows = groupLineupRows(starters.filter(onSelectedSide));
    return (
      <View style={[styles.pitch, greenPitch ? styles.pitchGreen : styles.pitchDark]}>
        <View style={styles.pitchHalfLine} />
        <View style={styles.pitchCircle} />
        {rows.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.pitchRow}>
            {row.map((player, idx) => {
              const isGk = /gk|thủ môn/i.test(player.role);
              return (
                <TouchableOpacity
                  key={`${player.playerId ?? player.number}-${idx}`}
                  style={styles.pitchPlayer}
                  disabled={!player.playerId}
                  onPress={() =>
                    player.playerId
                      ? navigation.navigate('PlayerDetail', { playerId: player.playerId })
                      : undefined
                  }
                >
                  <View
                    style={[
                      styles.pitchDot,
                      isGk
                        ? greenPitch
                          ? styles.gkDotLight
                          : styles.gkDotRed
                        : styles.fieldDot,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pitchDotText,
                        isGk && !greenPitch && { color: '#FFFFFF' },
                      ]}
                    >
                      {player.number}
                    </Text>
                  </View>
                  <View style={styles.pitchNameTag}>
                    <Text style={styles.pitchNameText} numberOfLines={1}>
                      {player.name.split(' ').slice(-2).join(' ')}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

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
          {/* Dark Hero Card (Page 1 & Page 8) */}
          <View style={styles.hero}>
            <View style={styles.heroTopRow}>
              <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary, fontWeight: '700', flex: 1 }]}>
                {match.competition.toUpperCase()}
                {match.round ? ` • ${match.round.toUpperCase()}` : ''}
              </Text>
              <View style={styles.heroStatusPill}>
                <Text style={styles.heroStatusText}>
                  •{' '}
                  {actualLive
                    ? `LIVE ${match.minute ?? ''}'`
                    : match.status === 'UPCOMING'
                      ? 'SẮP DIỄN RA'
                      : match.status === 'FINISHED'
                        ? 'ĐÃ KẾT THÚC (FT)'
                        : match.status}
                </Text>
              </View>
            </View>

            <View style={styles.teamRow}>
              <View style={styles.teamBlock}>
                <View style={styles.crest}>
                  <Text style={styles.crestText}>{getTeamMark(match.homeTeam)}</Text>
                </View>
                <Text style={[TYPOGRAPHY.h3, styles.teamName]} numberOfLines={2}>
                  {match.homeTeam}
                </Text>
                <Text style={styles.heroRole}>Chủ nhà</Text>
              </View>

              <View style={styles.matchScore}>
                {match.status === 'UPCOMING' ? (
                  <Text style={[TYPOGRAPHY.h2, { color: COLORS.primary }]}>VS</Text>
                ) : (
                  <Text style={styles.heroBigScore}>
                    {match.homeScore ?? 0} - {match.awayScore ?? 0}
                  </Text>
                )}
                {actualLive ? (
                  <View style={styles.liveLabel}>
                    <Radio color="#FFFFFF" size={12} />
                    <Text style={styles.liveText}>LIVE {match.minute ? `${match.minute}'` : ''}</Text>
                  </View>
                ) : (
                  <Text style={styles.heroDateText}>{formatDateTime(match.date)}</Text>
                )}
              </View>

              <View style={styles.teamBlock}>
                <View style={[styles.crest, styles.awayCrest]}>
                  <Text style={styles.crestText}>{getTeamMark(match.awayTeam)}</Text>
                </View>
                <Text style={[TYPOGRAPHY.h3, styles.teamName]} numberOfLines={2}>
                  {match.awayTeam}
                </Text>
                <Text style={styles.heroRole}>Khách</Text>
              </View>
            </View>

            {countdown ? (
              <View style={styles.countdownCard}>
                <Text style={styles.countdownTitle}>ĐẾM NGƯỢC GIỜ BÓNG LĂN</Text>
                <View style={styles.countdownRow}>
                  {[
                    { label: 'Ngày', val: countdown.days },
                    { label: 'Giờ', val: countdown.hours },
                    { label: 'Phút', val: countdown.minutes },
                    { label: 'Giây', val: countdown.seconds },
                  ].map((box) => (
                    <View key={box.label} style={styles.timeBox}>
                      <Text style={styles.timeVal}>{String(box.val).padStart(2, '0')}</Text>
                      <Text style={styles.timeLabel}>{box.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={styles.heroVenueRow}>
              <MapPin color={COLORS.primary} size={14} />
              <Text style={{ color: '#E2E8F0', fontSize: 12, fontWeight: '600' }}>{match.venue}</Text>
            </View>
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

          {/* Action Pair cho tran UPCOMING theo Page 1 mockup */}
          {match.status === 'UPCOMING' ? (
            <>
              <View style={styles.actionPair}>
                <TouchableOpacity
                  style={styles.goldActionBtn}
                  onPress={() => showToast('Tính năng mua vé điện tử sẽ mở ở Giai đoạn 2.')}
                >
                  <Ticket color={COLORS.textPrimary} size={16} />
                  <Text style={styles.goldActionText}>Mua vé xem trận đấu</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.whiteActionBtn, isReminded && styles.remindedBtn]}
                  onPress={() => void handleReminder()}
                >
                  <Bell color={COLORS.textPrimary} size={16} />
                  <Text style={styles.whiteActionText}>
                    {isReminded ? 'Đã nhắc lịch' : 'Đặt nhắc nhở'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Thong tin truoc tran — Grid 2x2 theo Page 1 */}
              <View style={styles.card}>
                <View style={styles.cardTitleRow}>
                  <Text style={TYPOGRAPHY.h3}>Thông tin trước trận</Text>
                  <View style={styles.tagPill}>
                    <Text style={styles.tagPillText}>PRE-MATCH</Text>
                  </View>
                </View>
                <View style={styles.infoGrid}>
                  <View style={styles.infoCell}>
                    <Text style={TYPOGRAPHY.caption}>Giải đấu</Text>
                    <Text style={styles.infoCellVal}>{match.competition}</Text>
                  </View>
                  <View style={styles.infoCell}>
                    <Text style={TYPOGRAPHY.caption}>Vòng đấu</Text>
                    <Text style={styles.infoCellVal}>{match.round || 'Đang cập nhật'}</Text>
                  </View>
                  <View style={styles.infoCell}>
                    <Text style={TYPOGRAPHY.caption}>Sân vận động</Text>
                    <Text style={styles.infoCellVal}>{match.venue}</Text>
                  </View>
                  <View style={styles.infoCell}>
                    <Text style={TYPOGRAPHY.caption}>Trọng tài</Text>
                    <Text style={styles.infoCellVal}>{match.referee ?? 'Đang cập nhật'}</Text>
                  </View>
                </View>
              </View>

              {/* Phong do & Doi dau theo Page 1 */}
              {match.recentForm || match.headToHead ? (
                <View style={styles.card}>
                  <Text style={TYPOGRAPHY.h3}>Phong độ & Đối đầu</Text>
                  {match.recentForm
                    ? [
                        { team: match.homeTeam, form: match.recentForm.home },
                        { team: match.awayTeam, form: match.recentForm.away },
                      ]
                        .filter(({ form }) => form.length > 0)
                        .map(({ team, form }) => (
                          <View key={team} style={styles.formRow}>
                            <Text style={[TYPOGRAPHY.body, { fontWeight: '700', flex: 1 }]} numberOfLines={1}>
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
                                          ? COLORS.primary
                                          : result === 'D'
                                            ? '#E2E8F0'
                                            : COLORS.danger,
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.formBadgeText,
                                      result === 'D' && { color: COLORS.textPrimary },
                                    ]}
                                  >
                                    {result}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          </View>
                        ))
                    : null}
                  {match.headToHead ? (
                    <View style={styles.h2hBox}>
                      <Text style={TYPOGRAPHY.caption}>5 lần đối đầu gần nhất</Text>
                      <View style={styles.h2hBar}>
                        <View style={{ flex: Math.max(1, match.headToHead.homeWins), backgroundColor: COLORS.primary }} />
                        <View style={{ flex: Math.max(1, match.headToHead.draws), backgroundColor: '#CBD5E1' }} />
                        <View style={{ flex: Math.max(1, match.headToHead.awayWins), backgroundColor: COLORS.danger }} />
                      </View>
                      <View style={styles.h2hLabels}>
                        <Text style={TYPOGRAPHY.caption}>Thắng: {match.headToHead.homeWins}</Text>
                        <Text style={TYPOGRAPHY.caption}>Hòa: {match.headToHead.draws}</Text>
                        <Text style={TYPOGRAPHY.caption}>Đối thủ: {match.headToHead.awayWins}</Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* Doi hinh du kien tren san chien thuat toi (Page 1) */}
              <View style={styles.card}>
                <View style={styles.cardTitleRow}>
                  <View>
                    <Text style={TYPOGRAPHY.h3}>Đội hình dự kiến</Text>
                    <Text style={TYPOGRAPHY.caption}>{match.homeTeam}</Text>
                  </View>
                  {match.lineup?.formation ? (
                    <View style={styles.formationPill}>
                      <Text style={styles.formationPillText}>{match.lineup.formation}</Text>
                    </View>
                  ) : null}
                </View>
                {renderPitch(false)}
              </View>
            </>
          ) : null}

          {/* Tabs cho tran FINISHED / LIVE theo Page 8 mockup */}
          {isFinishedOrLive ? (
            <>
              <View style={styles.tabBar}>
                {(
                  [
                    { key: 'OVERVIEW', label: 'Diễn biến' },
                    { key: 'LINEUP', label: 'Đội hình' },
                    { key: 'STATS', label: 'Thống kê' },
                  ] as const
                ).map((t) => (
                  <TouchableOpacity
                    key={t.key}
                    style={[styles.tabItem, activeTab === t.key && styles.tabItemActive]}
                    onPress={() => setActiveTab(t.key)}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        activeTab === t.key && { color: COLORS.primaryDark, fontWeight: '700' },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {activeTab === 'LINEUP' ? (
                <>
                  <View style={styles.card}>
                    <View style={styles.cardTitleRow}>
                      <View>
                        <Text style={TYPOGRAPHY.h3}>{selectedSide === 'HOME' ? match.homeTeam : match.awayTeam}</Text>
                        {match.lineup?.formation ? (
                          <Text style={TYPOGRAPHY.caption}>
                            Sơ đồ chiến thuật: {match.lineup.formation}
                          </Text>
                        ) : null}
                      </View>
                      {match.lineup?.coach ? (
                        <View style={styles.formationPill}>
                          <Text style={styles.formationPillText}>{match.lineup.coach}</Text>
                        </View>
                      ) : null}
                    </View>
                    {bothTeams && (
                      <View style={styles.cardTitleRow}>
                        {(['HOME', 'AWAY'] as const).map(team => (
                          <TouchableOpacity key={team} style={[styles.tabItem, team === side && styles.tabItemActive]}
                            accessibilityRole="button" accessibilityState={{ selected: team === side }}
                            onPress={() => setSide(team)}>
                            <Text style={{ color: team === side ? COLORS.primaryDark : COLORS.textSecondary }}>
                              {team === 'HOME' ? 'Chủ nhà' : 'Đội khách'}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                    {renderPitch(true)}
                  </View>

                  {substitutes.length ? (
                    <View style={styles.card}>
                      <View style={styles.cardTitleRow}>
                        <Text style={TYPOGRAPHY.h3}>Cầu thủ dự bị</Text>
                        <Text style={TYPOGRAPHY.caption}>
                          {substitutes.length} nhân sự
                        </Text>
                      </View>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                        {substitutes.map((sub, idx) => (
                          <TouchableOpacity
                            key={`sub-${sub.playerId ?? sub.number}-${idx}`}
                            style={styles.subCard}
                            disabled={!sub.playerId}
                            onPress={() =>
                              sub.playerId
                                ? navigation.navigate('PlayerDetail', { playerId: sub.playerId })
                                : undefined
                            }
                          >
                            <View style={styles.subNum}>
                              <Text style={styles.subNumText}>{sub.number}</Text>
                            </View>
                            <View>
                              <Text style={styles.subName}>{sub.name}</Text>
                              <Text style={TYPOGRAPHY.caption}>{sub.role}</Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}
                </>
              ) : null}

              {activeTab === 'OVERVIEW' ? (
                <View style={styles.card}>
                  <Text style={TYPOGRAPHY.h3}>Dòng thời gian sự kiện</Text>
                  {match.events.length ? (
                    match.events.map((event) => (
                      <View key={event.id} style={styles.eventRow}>
                        <Text style={styles.eventMinute}>{event.minute}'</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={[TYPOGRAPHY.body, { fontWeight: '700' }]}>
                            {getEventLabel(event)}
                          </Text>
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

              {activeTab === 'STATS' ? (
                <View style={styles.card}>
                  <View style={styles.cardTitleRow}>
                    <Text style={TYPOGRAPHY.h3}>Thống kê trận đấu</Text>
                    <View style={styles.tagPill}>
                      <Text style={styles.tagPillText}>CHÍNH THỨC</Text>
                    </View>
                  </View>
                  {match.statistics ? (
                    [
                      {
                        label: 'Kiểm soát bóng',
                        h: match.statistics.possessionHome,
                        a: match.statistics.possessionAway,
                        suffix: '%',
                      },
                      {
                        label: 'Tổng số cú sút',
                        h: match.statistics.shotsHome,
                        a: match.statistics.shotsAway,
                        suffix: '',
                      },
                      {
                        label: 'Sút trúng đích',
                        h: match.statistics.shotsOnTargetHome,
                        a: match.statistics.shotsOnTargetAway,
                        suffix: '',
                      },
                      {
                        label: 'Phạt góc',
                        h: match.statistics.cornersHome,
                        a: match.statistics.cornersAway,
                        suffix: '',
                      },
                      {
                        label: 'Thẻ vàng',
                        h: match.statistics.yellowCardsHome,
                        a: match.statistics.yellowCardsAway,
                        suffix: '',
                      },
                    ].map((row) => {
                      const sum = Math.max(1, row.h + row.a);
                      return (
                        <View key={row.label} style={styles.statRow}>
                          <View style={styles.statLabels}>
                            <Text style={styles.statNum}>{row.h}{row.suffix}</Text>
                            <Text style={TYPOGRAPHY.caption}>{row.label}</Text>
                            <Text style={styles.statNum}>{row.a}{row.suffix}</Text>
                          </View>
                          <View style={styles.statBar}>
                            <View style={{ flex: row.h / sum, backgroundColor: COLORS.goldBrown }} />
                            <View style={{ flex: row.a / sum, backgroundColor: COLORS.danger }} />
                          </View>
                        </View>
                      );
                    })
                  ) : (
                    <Text style={[TYPOGRAPHY.body, styles.mutedText]}>
                      Chưa có số liệu thống kê cho trận đấu này.
                    </Text>
                  )}

                  <TouchableOpacity
                    style={styles.mvpBannerBtn}
                    onPress={() => navigation.navigate('TeamTab')}
                  >
                    <Trophy color="#FFFFFF" size={16} />
                    <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
                      Bình chọn Cầu thủ xuất sắc nhất (MVP)
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </>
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
    backgroundColor: COLORS.darkCard,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroStatusPill: {
    backgroundColor: 'rgba(245,158,11,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  heroStatusText: { color: COLORS.primary, fontSize: 10, fontWeight: '800' },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    gap: 8,
  },
  teamBlock: { flex: 1, alignItems: 'center', gap: 4 },
  crest: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.darkSurface,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  awayCrest: { borderColor: '#64748B' },
  crestText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  teamName: { color: '#FFFFFF', textAlign: 'center' },
  heroRole: { color: '#94A3B8', fontSize: 11 },
  matchScore: { alignItems: 'center', minWidth: 96 },
  heroBigScore: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  heroDateText: { color: '#CBD5E1', fontSize: 11, marginTop: 4, textAlign: 'center' },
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
  countdownCard: {
    marginTop: 14,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  countdownTitle: { color: '#CBD5E1', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  countdownRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  timeBox: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
    minWidth: 58,
  },
  timeVal: { color: COLORS.primary, fontSize: 18, fontWeight: '800' },
  timeLabel: { color: '#94A3B8', fontSize: 10, marginTop: 2 },
  heroVenueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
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
  actionPair: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  goldActionBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: RADIUS.button,
  },
  goldActionText: { color: COLORS.textPrimary, fontWeight: '700', fontSize: 13 },
  whiteActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 13,
    borderRadius: RADIUS.button,
  },
  remindedBtn: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  whiteActionText: { color: COLORS.textPrimary, fontWeight: '700', fontSize: 13 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  tagPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  tagPillText: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  infoCell: {
    width: '48%',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
  },
  infoCellVal: { fontWeight: '700', color: COLORS.textPrimary, marginTop: 4, fontSize: 13 },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
  },
  badges: { flexDirection: 'row', gap: 6 },
  formBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBadgeText: { color: '#FFFFFF', fontWeight: '800', fontSize: 11 },
  h2hBox: { marginTop: 12, backgroundColor: COLORS.background, borderRadius: 12, padding: 12 },
  h2hBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginVertical: 8,
  },
  h2hLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  formationPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  formationPillText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },

  pitch: {
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 8,
    gap: 18,
    position: 'relative',
    overflow: 'hidden',
  },
  pitchDark: { backgroundColor: COLORS.darkCard },
  pitchGreen: { backgroundColor: COLORS.pitchGreen },
  pitchHalfLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: '50%',
    height: 1,
    backgroundColor: COLORS.pitchLine,
  },
  pitchCircle: {
    position: 'absolute',
    alignSelf: 'center',
    top: '42%',
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: COLORS.pitchLine,
  },
  pitchRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  pitchPlayer: { alignItems: 'center', maxWidth: 82 },
  pitchDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  fieldDot: { backgroundColor: COLORS.primary, borderColor: COLORS.danger },
  gkDotRed: { backgroundColor: COLORS.danger, borderColor: '#FFFFFF' },
  gkDotLight: { backgroundColor: '#E2E8F0', borderColor: '#FFFFFF' },
  pitchDotText: { fontWeight: '800', fontSize: 13, color: COLORS.textPrimary },
  pitchNameTag: {
    marginTop: 4,
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pitchNameText: { color: '#FFFFFF', fontSize: 10, fontWeight: '600' },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 4,
    marginBottom: SPACING.md,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 10 },
  tabItemActive: { backgroundColor: COLORS.surface },
  tabText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  subCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 10,
    minWidth: 130,
  },
  subNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subNumText: { fontWeight: '700', fontSize: 12, color: COLORS.textPrimary },
  subName: { fontWeight: '700', fontSize: 12, color: COLORS.textPrimary },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: SPACING.sm,
    gap: SPACING.md,
  },
  eventMinute: { width: 34, color: COLORS.primaryDark, fontWeight: '800', fontSize: 13 },
  statRow: { marginBottom: 12 },
  statLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  statNum: { fontWeight: '800', fontSize: 13, color: COLORS.textPrimary },
  statBar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden' },
  mvpBannerBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.goldBrown,
    paddingVertical: 12,
    borderRadius: RADIUS.button,
  },
  mutedText: { marginTop: 6, color: COLORS.textSecondary },
  source: { textAlign: 'center', marginBottom: SPACING.md },
});
