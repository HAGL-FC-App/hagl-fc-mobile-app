import { useLeagueSeason } from '../../../hooks/useLeagueSeason';
import React from 'react';
import { PlayerPortrait } from '../../../components/mobile/PlayerPortrait';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, Clock, Heart, MapPin, Shield, Trophy, Zap } from 'lucide-react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import { usePlayerDetail } from '../../../hooks/usePlayers';
import { useAuth } from '../../../hooks/useAuth';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

// Quy chuan 3.7 & Page 5 Mockup: Header phai hien thi chinh xac "Hồ Sơ Cầu Thủ"
export const PlayerDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const season = useLeagueSeason();
  const { playerId } = route.params;
  const { data: player, isLoading, isError, refetch } = usePlayerDetail(playerId);
  const {
    isAuthenticated,
    followedPlayerIds,
    votedMvpPlayerIds,
    toggleFollowPlayer,
    voteMvpPlayer,
  } = useAuth();
  const { showToast } = useNotificationStore();

  const isFollowed = followedPlayerIds.includes(playerId);
  const hasVotedMvp = votedMvpPlayerIds.includes(playerId);

  const handleFollow = () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }
    toggleFollowPlayer(playerId);
    showToast(isFollowed ? 'Đã bỏ theo dõi cầu thủ' : 'Đã theo dõi cầu thủ');
  };

  const handleVoteMvp = () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }
    if (hasVotedMvp) return;
    voteMvpPlayer(playerId);
    showToast('Đã ghi nhận bình chọn MVP của bạn');
  };

  return (
    <MobileStackLayout title="Hồ Sơ Cầu Thủ" onBack={() => navigation.goBack()}>
      {isLoading ? (
        <Skeleton count={2} />
      ) : isError || !player ? (
        <EmptyState
          isError
          title="Không tìm thấy hồ sơ cầu thủ"
          description="Dữ liệu không khả dụng."
          actionLabel="Thử lại"
          onAction={() => refetch()}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          {/* Dark Hero Card theo Page 5 mockup */}
          <View style={styles.heroCard}>
            <View style={styles.heroTop}>
              {player.isCaptain ? (
                <View style={styles.captainPill}>
                  <Text style={styles.captainPillText}>★ ĐỘI TRƯỞNG (CAPTAIN)</Text>
                </View>
              ) : (
                <View style={styles.clubPill}>
                  <Text style={styles.clubPillText}>HAGL FC • #{player.shirtNumber}</Text>
                </View>
              )}
              <TouchableOpacity
                style={[styles.followBtn, isFollowed && styles.followBtnActive]}
                onPress={handleFollow}
              >
                <Heart
                  size={14}
                  color={isFollowed ? COLORS.textPrimary : '#FFFFFF'}
                  fill={isFollowed ? COLORS.textPrimary : 'transparent'}
                />
                <Text
                  style={[
                    styles.followText,
                    isFollowed && { color: COLORS.textPrimary },
                  ]}
                >
                  {isFollowed ? 'Đang theo dõi' : 'Theo dõi'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.heroBody}>
              <View style={styles.portraitWrap}>
                <PlayerPortrait uri={player.avatar} name={player.name} style={styles.portrait} />
                <View style={styles.portraitNum}>
                  <Text style={styles.portraitNumText}>#{player.shirtNumber}</Text>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.natPill}>
                  <Text style={styles.natPillText}>{player.nationality}</Text>
                </View>
                <Text style={styles.heroName}>{player.name}</Text>
                <Text style={styles.heroPos}>
                  ⚽ {player.positionLabel} ({player.position})
                </Text>
                <Text style={styles.heroMeta}>HAGL FC • LPBank V.League 1</Text>
              </View>
            </View>
          </View>

          {/* Thong ke V-League Grid 2x2 theo Page 5 mockup */}
          {player.statistics ? (
            <>
              <View style={styles.sectionTitleRow}>
                <View style={styles.goldBar} />
                <Text style={[TYPOGRAPHY.h3, { flex: 1 }]}>Thống kê V-League{season ? ` ${season}` : ''}</Text>
                <View style={styles.seasonTag}>
                  <Text style={TYPOGRAPHY.caption}>{season ? 'Mùa giải hiện tại' : 'V-League 1'}</Text>
                </View>
              </View>

              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <View style={styles.statTop}>
                    <Text style={TYPOGRAPHY.caption}>Số trận ra sân</Text>
                    <View style={styles.statIconBox}>
                      <Calendar size={14} color={COLORS.primaryDark} />
                    </View>
                  </View>
                  <Text style={styles.statValue}>
                    {player.statistics.matches} <Text style={styles.statUnit}>trận</Text>
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <View style={styles.statTop}>
                    <Text style={TYPOGRAPHY.caption}>Bàn thắng</Text>
                    <View style={[styles.statIconBox, { backgroundColor: COLORS.primarySoft }]}>
                      <Trophy size={14} color={COLORS.primaryDark} />
                    </View>
                  </View>
                  <Text style={[styles.statValue, { color: COLORS.primaryDark }]}>
                    {player.statistics.goals} <Text style={styles.statUnit}>bàn</Text>
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <View style={styles.statTop}>
                    <Text style={TYPOGRAPHY.caption}>Kiến tạo</Text>
                    <View style={[styles.statIconBox, { backgroundColor: COLORS.dangerSoft }]}>
                      <Zap size={14} color={COLORS.danger} />
                    </View>
                  </View>
                  <Text style={[styles.statValue, { color: COLORS.danger }]}>
                    {player.statistics.assists} <Text style={styles.statUnit}>đường chuyền</Text>
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <View style={styles.statTop}>
                    <Text style={TYPOGRAPHY.caption}>Số phút thi đấu</Text>
                    <View style={styles.statIconBox}>
                      <Clock size={14} color={COLORS.textSecondary} />
                    </View>
                  </View>
                  <Text style={styles.statValue}>
                    {player.statistics.minutes}' <Text style={styles.statUnit}>phút</Text>
                  </Text>
                </View>
              </View>
            </>
          ) : null}

          {/* Thong tin ca nhan theo Page 5 mockup */}
          <View style={styles.sectionTitleRow}>
            <View style={styles.goldBar} />
            <Text style={TYPOGRAPHY.h3}>Thông tin cá nhân</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.infoLine}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Calendar size={15} color={COLORS.primaryDark} />
                <Text style={TYPOGRAPHY.caption}>Ngày sinh</Text>
              </View>
              <Text style={styles.infoVal}>{player.dateOfBirth}</Text>
            </View>
            {player.hometown ? (
              <View style={styles.infoLine}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} color={COLORS.primaryDark} />
                  <Text style={TYPOGRAPHY.caption}>Quê quán</Text>
                </View>
                <Text style={styles.infoVal}>{player.hometown}</Text>
              </View>
            ) : null}

            {player.height || player.weight ? (
              <View style={styles.hwRow}>
                {player.height ? (
                  <View style={styles.hwBox}>
                    <Text style={TYPOGRAPHY.caption}>Chiều cao</Text>
                    <Text style={styles.hwVal}>{player.height}</Text>
                  </View>
                ) : null}
                {player.weight ? (
                  <View style={styles.hwBox}>
                    <Text style={TYPOGRAPHY.caption}>Cân nặng</Text>
                    <Text style={styles.hwVal}>{player.weight}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {player.preferredFoot ? (
              <View style={[styles.infoLine, { borderBottomWidth: 0 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Shield size={15} color={COLORS.primaryDark} />
                  <Text style={TYPOGRAPHY.caption}>Chân thuận</Text>
                </View>
                <View style={styles.footPill}>
                  <Text style={styles.footPillText}>{player.preferredFoot}</Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Gioi thieu ngan */}
          <View style={styles.sectionTitleRow}>
            <View style={styles.goldBar} />
            <Text style={TYPOGRAPHY.h3}>Giới thiệu ngắn</Text>
          </View>
          <View style={styles.card}>
            <Text style={[TYPOGRAPHY.body, { lineHeight: 22, color: COLORS.textSecondary }]}>
              {player.biography}
            </Text>
          </View>

          <Button
            title={
              hasVotedMvp
                ? 'Đã bình chọn Cầu thủ xuất sắc nhất (MVP)'
                : '🏆 Bình chọn Cầu thủ xuất sắc nhất (MVP)'
            }
            variant={hasVotedMvp ? 'secondary' : 'primary'}
            disabled={hasVotedMvp}
            onPress={handleVoteMvp}
          />
          {player.mvpVotes ? (
            <Text style={[TYPOGRAPHY.caption, { textAlign: 'center', marginTop: 8 }]}>
              {(player.mvpVotes + (hasVotedMvp ? 1 : 0)).toLocaleString('vi-VN')} người hâm mộ đã
              bình chọn cho {player.name}
            </Text>
          ) : null}
        </ScrollView>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  heroCard: {
    backgroundColor: COLORS.darkCard,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  captainPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  captainPillText: { fontSize: 10, fontWeight: '800', color: COLORS.textPrimary },
  clubPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  clubPillText: { fontSize: 10, fontWeight: '700', color: COLORS.primary },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  followBtnActive: { backgroundColor: COLORS.primary },
  followText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  heroBody: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  portraitWrap: { position: 'relative' },
  portrait: { width: 102, height: 122, borderRadius: 14, backgroundColor: COLORS.darkSurface },
  portraitNum: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(15,23,42,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  portraitNumText: { color: COLORS.primary, fontWeight: '800', fontSize: 12 },
  natPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.danger,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    marginBottom: 6,
  },
  natPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  heroName: { color: '#FFFFFF', fontSize: 21, fontWeight: '800' },
  heroPos: { color: COLORS.primary, fontSize: 13, fontWeight: '700', marginTop: 4 },
  heroMeta: { color: '#94A3B8', fontSize: 11, marginTop: 6 },

  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  goldBar: { width: 4, height: 18, borderRadius: 2, backgroundColor: COLORS.primary },
  seasonTag: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: SPACING.lg,
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  statUnit: { fontSize: 12, fontWeight: '500', color: COLORS.textSecondary },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  infoLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoVal: { fontWeight: '700', color: COLORS.textPrimary, fontSize: 13 },
  hwRow: { flexDirection: 'row', gap: 10, marginVertical: 10 },
  hwBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
  },
  hwVal: { fontWeight: '800', fontSize: 15, color: COLORS.textPrimary, marginTop: 4 },
  footPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  footPillText: { color: COLORS.primaryDark, fontWeight: '700', fontSize: 12 },
});
