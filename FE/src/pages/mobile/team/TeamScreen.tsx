import { useLeagueSeason } from '../../../hooks/useLeagueSeason';
import React, { useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowRight, Bell, MapPin, Search, Shield, X } from 'lucide-react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { PlayerCard } from '../../../components/mobile/PlayerCard';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { usePlayers, useStaff } from '../../../hooks/usePlayers';
import { PlayerPosition } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

const POSITIONS: { key: 'ALL' | PlayerPosition; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'GK', label: 'Thủ môn' },
  { key: 'DF', label: 'Hậu vệ' },
  { key: 'MF', label: 'Tiền vệ' },
  { key: 'FW', label: 'Tiền đạo' },
];

export const TeamScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const season = useLeagueSeason();
  const [pos, setPos] = useState<'ALL' | PlayerPosition>('ALL');
  const [keyword, setKeyword] = useState('');
  const [showStaffModal, setShowStaffModal] = useState(false);
  const playersQuery = usePlayers();
  const staffQuery = useStaff();

  const allPlayers = playersQuery.data ?? [];
  const filtered = allPlayers.filter((p) => {
    const matchPos = pos === 'ALL' || p.position === pos;
    const q = keyword.trim().toLowerCase();
    const matchQuery =
      !q || p.name.toLowerCase().includes(q) || String(p.shirtNumber) === q;
    return matchPos && matchQuery;
  });

  const countByPos = (key: 'ALL' | PlayerPosition) =>
    key === 'ALL' ? allPlayers.length : allPlayers.filter((p) => p.position === key).length;

  const headCoach = staffQuery.data?.[0]?.fullName ?? 'Ban huấn luyện HAGL';

  const renderHeader = () => (
    <View>
      {/* Search bar bo tron theo Page 11 mockup */}
      <View style={styles.searchBox}>
        <Search color={COLORS.textSecondary} size={17} />
        <TextInput
          placeholder="Tìm kiếm theo tên hoặc số áo..."
          placeholderTextColor={COLORS.textSecondary}
          value={keyword}
          onChangeText={setKeyword}
          style={styles.searchInput}
        />
        {keyword.length > 0 ? (
          <TouchableOpacity onPress={() => setKeyword('')} style={{ padding: 6 }}>
            <X color={COLORS.textSecondary} size={16} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Card CLB nen kem am theo Page 11 mockup */}
      <View style={styles.clubCard}>
        <View style={styles.clubTop}>
          <View style={styles.clubCrest}>
            <Text style={styles.clubCrestText}>HAGL</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.clubSeason}>
              {season ? `MÙA GIẢI ${season} • ` : ''}<Text style={{ color: COLORS.danger }}>V-LEAGUE 1</Text>
            </Text>
            <Text style={TYPOGRAPHY.h2}>CLB Hoàng Anh Gia Lai</Text>
            <Text style={TYPOGRAPHY.caption}>Thành lập 2001 • Bản sắc phố Núi Pleiku</Text>
          </View>
        </View>
        <View style={styles.stadiumStrip}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MapPin color={COLORS.primaryDark} size={14} />
            <Text style={[TYPOGRAPHY.caption, { fontWeight: '700', color: COLORS.textPrimary }]}>
              SVĐ Pleiku
            </Text>
          </View>
          <View style={styles.capPill}>
            <Text style={styles.capPillText}>12.000 chỗ</Text>
          </View>
        </View>
      </View>

      {/* Filter pills co so luong dem (Page 11) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {POSITIONS.map((item) => {
          const active = pos === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => setPos(item.key)}
              style={[styles.chip, active && styles.activeChip]}
            >
              <Text
                style={[
                  TYPOGRAPHY.caption,
                  { fontWeight: '700', color: active ? '#FFFFFF' : COLORS.textPrimary },
                ]}
              >
                {item.label}
              </Text>
              <View style={[styles.countChip, active && styles.countChipActive]}>
                <Text
                  style={[
                    styles.countChipText,
                    active && { color: '#FFFFFF' },
                  ]}
                >
                  {countByPos(item.key)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderFooter = () => (
    <View>
      {/* Banner Ban huan luyen o cuoi trang theo Page 11 mockup */}
      <TouchableOpacity
        style={styles.staffBanner}
        onPress={() => setShowStaffModal((v) => !v)}
      >
        <View style={styles.staffBannerIcon}>
          <Shield color={COLORS.primaryDark} size={18} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.staffEyebrow}>BAN HUẤN LUYỆN</Text>
          <Text style={TYPOGRAPHY.h3}>{headCoach} & Trợ lý</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ color: COLORS.primaryDark, fontWeight: '700', fontSize: 13 }}>
            {showStaffModal ? 'Thu gọn' : 'Chi tiết'}
          </Text>
          <ArrowRight color={COLORS.primaryDark} size={15} />
        </View>
      </TouchableOpacity>

      {showStaffModal ? (
        <View style={{ marginTop: 10 }}>
          {(staffQuery.data ?? []).map((member) => (
            <View key={member.id} style={styles.staffCard}>
              {member.avatar ? (
                <Image source={{ uri: member.avatar }} style={styles.staffAvatar} />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={TYPOGRAPHY.h3}>{member.fullName}</Text>
                <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, fontWeight: '700' }]}>
                  {member.role}
                </Text>
                {member.biography ? (
                  <Text style={[TYPOGRAPHY.caption, { marginTop: 4 }]}>{member.biography}</Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );

  return (
    <MobileLayout>
      <MobileHeader
        title="Đội Tuyển"
        subtitle="HAGL FC"
        onProfilePress={() => navigation.navigate('AccountTab')}
        rightSlot={
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={{ padding: 6 }}>
            <Bell color={COLORS.textPrimary} size={20} />
          </TouchableOpacity>
        }
      />

      {playersQuery.isLoading ? (
        <Skeleton count={2} />
      ) : playersQuery.isError ? (
        <EmptyState
          isError
          title="Không thể tải danh sách cầu thủ"
          description="Vui lòng thử lại sau."
          actionLabel="Thử lại"
          onAction={() => playersQuery.refetch()}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ padding: SPACING.md, paddingBottom: SPACING.xl }}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            <EmptyState
              title="Không có cầu thủ phù hợp"
              description="Thử thay đổi bộ lọc vị trí hoặc từ khóa tìm kiếm."
            />
          }
          renderItem={({ item }) => (
            <PlayerCard
              player={item}
              onPress={() => navigation.navigate('PlayerDetail', { playerId: item.id })}
            />
          )}
        />
      )}
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    marginBottom: SPACING.md,
  },
  searchInput: { flex: 1, minHeight: 42, color: COLORS.textPrimary },
  clubCard: {
    backgroundColor: COLORS.primaryWarm,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: SPACING.md,
  },
  clubTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  clubCrest: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clubCrestText: { fontSize: 12, fontWeight: '800', color: COLORS.secondary },
  clubSeason: { fontSize: 10, fontWeight: '800', color: COLORS.primaryDark, marginBottom: 2 },
  stadiumStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 12,
  },
  capPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  capPillText: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary },
  filterRow: { gap: 8, paddingBottom: SPACING.md },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeChip: { backgroundColor: COLORS.textPrimary, borderColor: COLORS.textPrimary },
  countChip: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  countChipActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  countChipText: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  staffBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 4,
  },
  staffBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staffEyebrow: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  staffCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  staffAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.darkCard },
});
