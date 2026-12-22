import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import { usePlayerDetail } from '../../../hooks/usePlayers';
import { useAuth } from '../../../hooks/useAuth';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

// Quy chuan 3.7: Header phai hien thi chinh xac "Hồ Sơ Cầu Thủ"
export const PlayerDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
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
          <View style={styles.hero}>
            <Image source={{ uri: player.avatar }} style={styles.avatar} />
            {player.isCaptain ? (
              <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, marginTop: 8 }]}>
                ĐỘI TRƯỞNG (CAPTAIN)
              </Text>
            ) : null}
            <Text style={[TYPOGRAPHY.h2, { marginTop: 4 }]}>
              #{player.shirtNumber} {player.name}
            </Text>
            <Text style={TYPOGRAPHY.caption}>
              {player.positionLabel} • {player.nationality}
            </Text>
            <Button
              title={isFollowed ? 'Đang theo dõi' : 'Theo dõi'}
              variant={isFollowed ? 'secondary' : 'outline'}
              onPress={handleFollow}
              style={{ marginTop: 12, minWidth: 150 }}
            />
          </View>

          {player.statistics ? (
            <View style={styles.card}>
              <Text style={TYPOGRAPHY.h3}>Thống kê thi đấu</Text>
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={TYPOGRAPHY.h2}>{player.statistics.matches}</Text>
                  <Text style={TYPOGRAPHY.caption}>Trận</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={TYPOGRAPHY.h2}>{player.statistics.goals}</Text>
                  <Text style={TYPOGRAPHY.caption}>Bàn thắng</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={TYPOGRAPHY.h2}>{player.statistics.assists}</Text>
                  <Text style={TYPOGRAPHY.caption}>Kiến tạo</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={TYPOGRAPHY.h2}>{player.statistics.minutes}'</Text>
                  <Text style={TYPOGRAPHY.caption}>Số phút</Text>
                </View>
              </View>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={TYPOGRAPHY.h3}>Thông tin cá nhân</Text>
            <Text style={[TYPOGRAPHY.body, styles.line]}>Ngày sinh: {player.dateOfBirth}</Text>
            {player.hometown ? (
              <Text style={[TYPOGRAPHY.body, styles.line]}>Quê quán: {player.hometown}</Text>
            ) : null}
            {player.height ? (
              <Text style={[TYPOGRAPHY.body, styles.line]}>Chiều cao: {player.height}</Text>
            ) : null}
            {player.weight ? (
              <Text style={[TYPOGRAPHY.body, styles.line]}>Cân nặng: {player.weight}</Text>
            ) : null}
            {player.preferredFoot ? (
              <Text style={[TYPOGRAPHY.body, styles.line]}>Chân thuận: {player.preferredFoot}</Text>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={TYPOGRAPHY.h3}>Giới thiệu ngắn</Text>
            <Text style={[TYPOGRAPHY.body, { marginTop: 6, lineHeight: 21 }]}>
              {player.biography}
            </Text>
          </View>

          <Button
            title={
              hasVotedMvp
                ? 'Đã bình chọn Cầu thủ xuất sắc nhất (MVP)'
                : 'Bình chọn Cầu thủ xuất sắc nhất (MVP)'
            }
            variant={hasVotedMvp ? 'secondary' : 'primary'}
            disabled={hasVotedMvp}
            onPress={handleVoteMvp}
          />
        </ScrollView>
      )}
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  hero: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  avatar: { width: 120, height: 120, borderRadius: 60 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  statBox: { alignItems: 'center', flex: 1 },
  line: { marginTop: 6 },
});
