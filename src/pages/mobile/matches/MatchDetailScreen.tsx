import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import { useMatchDetail } from '../../../hooks/useMatches';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

function getCountdown(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export const MatchDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { matchId } = route.params;
  const { data: match, isLoading, isError, refetch } = useMatchDetail(matchId);
  const { remindedMatchIds, toggleMatchReminder, showToast } = useNotificationStore();
  const [, setTick] = useState(0);

  useEffect(() => {
    if (match?.status !== 'UPCOMING') return;
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [match?.status]);

  const isReminded = remindedMatchIds.includes(matchId);
  const countdown = match ? getCountdown(match.date) : null;

  return (
    <MobileStackLayout title="Chi Tiết Trận Đấu" onBack={() => navigation.goBack()}>
      {isLoading ? (
        <Skeleton count={2} />
      ) : isError || !match ? (
        <EmptyState
          isError
          title="Không thể tải chi tiết trận đấu"
          description="Đã xảy ra lỗi khi kết nối dữ liệu."
          actionLabel="Thử lại"
          onAction={() => refetch()}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          {/* Hero Card (Figma Page 1 + Spec 3.4/3.5) */}
          <View style={styles.hero}>
            <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>
              {match.competition.toUpperCase()} • {match.round.toUpperCase()}
            </Text>
            <Text style={[TYPOGRAPHY.h2, { color: COLORS.textOnDark, marginTop: 8, textAlign: 'center' }]}>
              {match.homeTeam} vs {match.awayTeam}
            </Text>

            {match.status === 'UPCOMING' && countdown ? (
              <>
                <Text style={[TYPOGRAPHY.caption, { color: '#CBD5E1', marginTop: 8 }]}>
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
            ) : (
              <Text style={[TYPOGRAPHY.h1, { color: COLORS.primary, marginTop: 10 }]}>
                {match.homeScore ?? 0} - {match.awayScore ?? 0}
              </Text>
            )}

            <Text style={[TYPOGRAPHY.caption, { color: '#CBD5E1', marginTop: 10 }]}>
              {formatDateTime(match.date)} • {match.venue} ({match.sourceRef})
            </Text>
          </View>

          {/* Dat nhac nho cho tran sap dien ra (Spec 3.4 - khong hien thi mua ve ngoai pham vi) */}
          {match.status === 'UPCOMING' ? (
            <Button
              title={isReminded ? 'Đã đặt nhắc nhở trận đấu' : 'Đặt nhắc nhở'}
              variant={isReminded ? 'secondary' : 'primary'}
              onPress={() => {
                toggleMatchReminder(match.id);
                showToast(
                  isReminded ? 'Đã hủy nhắc nhở trận đấu' : 'Đã lưu nhắc nhở trận đấu'
                );
              }}
              style={{ marginBottom: SPACING.md }}
            />
          ) : null}

          {/* Phong do & Doi dau (chi hien thi khi Backend co du lieu - Spec 3.4) */}
          {match.status === 'UPCOMING' && match.recentForm ? (
            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Phong độ 5 trận gần nhất</Text>
              <View style={styles.formRow}>
                <Text style={TYPOGRAPHY.body}>{match.homeTeam}:</Text>
                <View style={styles.badges}>
                  {match.recentForm.home.map((r, i) => (
                    <View
                      key={i}
                      style={[
                        styles.formBadge,
                        {
                          backgroundColor:
                            r === 'W' ? COLORS.success : r === 'D' ? COLORS.primary : COLORS.danger,
                        },
                      ]}
                    >
                      <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 11 }}>{r}</Text>
                    </View>
                  ))}
                </View>
              </View>
              {match.headToHead ? (
                <Text style={[TYPOGRAPHY.caption, { marginTop: 8 }]}>
                  Đối đầu gần đây: HAGL thắng {match.headToHead.homeWins} • Hòa {match.headToHead.draws} • Thua {match.headToHead.awayWins}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Doi hinh (Spec 3.4 & 3.5) */}
          <View style={styles.card}>
            <Text style={TYPOGRAPHY.h3}>
              {match.status === 'UPCOMING' ? 'Đội hình dự kiến' : 'Đội hình thi đấu'}
            </Text>
            {match.lineup ? (
              <>
                <Text style={[TYPOGRAPHY.body, { marginTop: 6, color: COLORS.secondary, fontWeight: '600' }]}>
                  Sơ đồ chiến thuật: {match.lineup.formation}
                </Text>
                <View style={styles.lineupGrid}>
                  {match.lineup.startingXI.map((p) => (
                    <View key={p.number} style={styles.playerChip}>
                      <Text style={{ fontWeight: '700', color: COLORS.secondary }}>
                        #{p.number} {p.name}
                      </Text>
                      <Text style={TYPOGRAPHY.caption}>{p.role}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <Text style={[TYPOGRAPHY.body, { marginTop: 6, color: COLORS.textSecondary }]}>
                Đội hình thi đấu chưa được cập nhật
              </Text>
            )}
          </View>

          {/* Dien bien & Thong ke (chi tran da/dang da) */}
          {match.status !== 'UPCOMING' && match.events.length > 0 ? (
            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Dòng thời gian sự kiện</Text>
              {match.events.map((ev) => (
                <Text key={ev.id} style={[TYPOGRAPHY.body, { marginTop: 6 }]}>
                  {ev.minute} • {ev.type} — {ev.playerName}
                </Text>
              ))}
            </View>
          ) : null}

          {match.status !== 'UPCOMING' && match.statistics ? (
            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Thống kê trận đấu</Text>
              <Text style={[TYPOGRAPHY.body, { marginTop: 6 }]}>
                Kiểm soát bóng: {match.statistics.possessionHome}% - {match.statistics.possessionAway}%
              </Text>
              <Text style={[TYPOGRAPHY.body, { marginTop: 4 }]}>
                Tổng số cú sút: {match.statistics.shotsHome} - {match.statistics.shotsAway}
              </Text>
              <Text style={[TYPOGRAPHY.body, { marginTop: 4 }]}>
                Sút trúng đích: {match.statistics.shotsOnTargetHome} - {match.statistics.shotsOnTargetAway}
              </Text>
              <Text style={[TYPOGRAPHY.body, { marginTop: 4 }]}>
                Phạt góc: {match.statistics.cornersHome} - {match.statistics.cornersAway}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
  hero: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  countdownRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  timeBox: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 56,
  },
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
    marginTop: 10,
  },
  badges: { flexDirection: 'row', gap: 6 },
  formBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  playerChip: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});
