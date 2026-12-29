import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  Bell,
  Flame,
  Heart,
  PlayCircle,
  ShoppingBag,
  Ticket,
  Trophy,
} from 'lucide-react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { useHome, useMatches, useNews, useStories } from '../../../hooks/useMatches';
import { useAuth } from '../../../hooks/useAuth';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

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

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const homeQuery = useHome();
  const matchesQuery = useMatches();
  const storiesQuery = useStories();
  const newsQuery = useNews();
  const [newsLimit, setNewsLimit] = useState(10);
  const [cheers, setCheers] = useState(12480);
  const [cheered, setCheered] = useState(false);

  const heroMatch =
    matchesQuery.data?.find((m) => m.status === 'LIVE') ??
    homeQuery.data?.latestMatch ??
    homeQuery.data?.upcomingMatches?.[0] ??
    matchesQuery.data?.[0];

  const newsList = newsQuery.data?.length
    ? newsQuery.data
    : (homeQuery.data?.featuredNews ?? []);

  const homeGoals = (heroMatch?.events ?? []).filter(
    (e) => e.type === 'GOAL' && e.team !== 'AWAY'
  );
  const awayGoals = (heroMatch?.events ?? []).filter(
    (e) => e.type === 'GOAL' && e.team === 'AWAY'
  );

  return (
    <MobileLayout>
      <MobileHeader
        title="Trang Chủ"
        subtitle="HAGL FC"
        onProfilePress={() => navigation.navigate('AccountTab')}
        rightSlot={
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.headerBell}
            accessibilityLabel="Thông báo"
          >
            <Bell color={COLORS.textPrimary} size={20} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Greeting bar theo Page 7 mockup */}
        <View style={styles.greetingRow}>
          <View style={styles.greetingLeft}>
            <View style={styles.smallCrest}>
              <Text style={styles.smallCrestText}>HAGL</Text>
            </View>
            <View>
              <Text style={TYPOGRAPHY.caption}>Hoàng Anh Gia Lai FC</Text>
              <Text style={TYPOGRAPHY.h3}>
                {user ? `Chào ${user.fullName}! ⚽` : 'Chào Fan HAGL! ⚽'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.notifCircle}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Bell color={COLORS.textPrimary} size={18} />
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>

        {/* Khoanh khac Pleiku — Avatar tron vien vang theo Page 7 mockup */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleWrap}>
            <PlayCircle color={COLORS.primaryDark} size={16} />
            <Text style={TYPOGRAPHY.h3}>Khoảnh khắc Pleiku</Text>
          </View>
          <Text style={styles.eyebrowRight}>STORIES</Text>
        </View>

        {storiesQuery.isLoading ? (
          <Skeleton count={1} />
        ) : storiesQuery.isError ? (
          <EmptyState
            isError
            title="Không thể tải khoảnh khắc"
            description="Kiểm tra kết nối và thử tải lại."
            actionLabel="Thử lại"
            onAction={() => storiesQuery.refetch()}
          />
        ) : storiesQuery.data?.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storiesRow}
          >
            {storiesQuery.data.map((story, index) => (
              <TouchableOpacity
                key={story.id}
                style={styles.storyItem}
                onPress={() =>
                  navigation.navigate('MomentDetail', {
                    story,
                    stories: storiesQuery.data,
                    initialIndex: index,
                  })
                }
              >
                <View style={styles.storyRing}>
                  <Image source={{ uri: story.mediaUrl }} style={styles.storyAvatar} />
                </View>
                <Text style={styles.storyLabel} numberOfLines={2}>
                  {story.title}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <EmptyState
            title="Chưa có khoảnh khắc mới"
            description="Những hình ảnh và video mới nhất sẽ xuất hiện tại đây."
          />
        )}

        {/* Hero Match Card — nen kem am + 3 pill + ty so lon theo Page 7 mockup */}
        {matchesQuery.isLoading ? (
          <Skeleton count={1} />
        ) : matchesQuery.isError ? (
          <EmptyState
            isError
            title="Không thể tải trận đấu"
            description="Kiểm tra kết nối Internet và thử lại."
            actionLabel="Thử lại"
            onAction={() => matchesQuery.refetch()}
          />
        ) : heroMatch ? (
          <TouchableOpacity
            style={styles.heroCard}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('MatchDetail', { matchId: heroMatch.id })}
          >
            <View style={styles.heroMetaRow}>
              <View style={styles.metaPill}>
                <Trophy color={COLORS.primaryDark} size={12} />
                <Text style={styles.metaPillText} numberOfLines={1}>
                  {heroMatch.competition}
                  {heroMatch.round ? ` • ${heroMatch.round}` : ''}
                </Text>
              </View>
              <View style={styles.metaPill}>
                <Text style={styles.metaPillText} numberOfLines={1}>
                  {heroMatch.venue}
                </Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  heroMatch.status === 'LIVE' && { backgroundColor: COLORS.danger },
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    heroMatch.status === 'LIVE' && { color: '#FFFFFF' },
                  ]}
                >
                  •{' '}
                  {heroMatch.status === 'FINISHED'
                    ? 'ĐÃ KẾT THÚC'
                    : heroMatch.status === 'LIVE'
                      ? 'TRỰC TIẾP'
                      : 'SẮP DIỄN RA'}
                </Text>
              </View>
            </View>

            <View style={styles.heroTeamsRow}>
              <View style={styles.heroTeamCol}>
                <View style={styles.heroCrest}>
                  <Text style={styles.heroCrestText}>{getTeamMark(heroMatch.homeTeam)}</Text>
                </View>
                <Text style={styles.heroTeamName} numberOfLines={2}>
                  {heroMatch.homeTeam}
                </Text>
                <Text style={[styles.teamSub, { color: COLORS.primaryDark }]}>CHỦ NHÀ</Text>
              </View>

              <View style={styles.heroScoreCol}>
                {heroMatch.status === 'UPCOMING' ? (
                  <>
                    <Text style={[TYPOGRAPHY.h1, { color: COLORS.primaryDark }]}>VS</Text>
                    <Text style={TYPOGRAPHY.caption}>{formatDateTime(heroMatch.date)}</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.bigScore}>
                      {heroMatch.homeScore ?? 0} - {heroMatch.awayScore ?? 0}
                    </Text>
                    <Text style={TYPOGRAPHY.caption}>
                      {heroMatch.status === 'LIVE'
                        ? `LIVE ${heroMatch.minute ?? ''}'`
                        : "FT 90'"}
                    </Text>
                  </>
                )}
              </View>

              <View style={styles.heroTeamCol}>
                <View style={[styles.heroCrest, styles.awayCrest]}>
                  <Text style={[styles.heroCrestText, { color: COLORS.textSecondary }]}>
                    {getTeamMark(heroMatch.awayTeam)}
                  </Text>
                </View>
                <Text style={styles.heroTeamName} numberOfLines={2}>
                  {heroMatch.awayTeam}
                </Text>
                <Text style={styles.teamSub}>ĐỘI KHÁCH</Text>
              </View>
            </View>

            {(heroMatch.status === 'FINISHED' || heroMatch.status === 'LIVE') &&
            (homeGoals.length > 0 || awayGoals.length > 0) ? (
              <View style={styles.scorersGrid}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.scorerHeader}>⚽ BÀN THẮNG CHỦ NHÀ</Text>
                  {homeGoals.map((g) => (
                    <Text key={g.id} style={styles.scorerText}>
                      {g.playerName} {g.minute}'
                    </Text>
                  ))}
                </View>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text style={styles.scorerHeader}>BÀN THẮNG KHÁCH ⚽</Text>
                  {awayGoals.map((g) => (
                    <Text key={g.id} style={styles.scorerText}>
                      {g.playerName} {g.minute}'
                    </Text>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={styles.heroFooter}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Trophy color={COLORS.primaryDark} size={14} />
                <Text style={TYPOGRAPHY.caption} numberOfLines={1}>
                  {heroMatch.status === 'UPCOMING'
                    ? `Khởi tranh: ${formatDateTime(heroMatch.date)}`
                    : heroMatch.sourceRef || 'Xem chi tiết diễn biến & đội hình'}
                </Text>
              </View>
              <View style={styles.heroArrowBtn}>
                <ArrowRight color={COLORS.textPrimary} size={16} />
              </View>
            </View>
          </TouchableOpacity>
        ) : (
          <EmptyState
            title="Chưa có trận đấu"
            description="Lịch thi đấu mới sẽ được cập nhật tại đây."
          />
        )}

        {/* Dark Promo Banner theo Page 7 mockup */}
        <View style={styles.promoCard}>
          <View style={styles.promoBadges}>
            <View style={styles.promoGoldPill}>
              <Text style={styles.promoGoldPillText}>HỘI VIÊN FC</Text>
            </View>
            <Text style={styles.promoSubBadge}>HAGL FC</Text>
          </View>
          <Text style={[TYPOGRAPHY.h2, { color: '#FFFFFF', marginTop: 8 }]}>
            Đồng hành cùng đội bóng phố Núi
          </Text>
          <Text style={[TYPOGRAPHY.body, { color: '#CBD5E1', marginTop: 6, lineHeight: 20 }]}>
            Theo dõi lịch thi đấu và khám phá bộ sưu tập áo đấu HAGL.
          </Text>
          <View style={styles.promoActions}>
            <TouchableOpacity
              style={styles.promoPrimaryBtn}
              onPress={() => navigation.navigate('MatchesTab')}
            >
              <Ticket color={COLORS.textPrimary} size={16} />
              <Text style={styles.promoPrimaryText}>Xem lịch đấu</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.promoSecondaryBtn}
              onPress={() => navigation.navigate('ShopTab')}
            >
              <ShoppingBag color="#FFFFFF" size={16} />
              <Text style={styles.promoSecondaryText}>Áo đấu</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tin tuc moi nhat — vach vang ben trai + card anh full-width theo Page 7 mockup */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleWrap}>
            <View style={styles.goldBar} />
            <Text style={TYPOGRAPHY.h3}>Tin tức mới nhất</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MatchesTab')}>
            <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, fontWeight: '700' }]}>
              Xem tất cả ›
            </Text>
          </TouchableOpacity>
        </View>

        {newsQuery.isLoading ? (
          <Skeleton count={2} />
        ) : newsQuery.isError ? (
          <EmptyState
            isError
            title="Không thể tải tin tức"
            description="Kiểm tra kết nối và thử tải lại."
            actionLabel="Thử lại"
            onAction={() => newsQuery.refetch()}
          />
        ) : newsList.length ? (
          newsList.slice(0, newsLimit).map((item, idx) => (
            <TouchableOpacity
              key={item.id}
              style={styles.newsCard}
              activeOpacity={0.9}
              onPress={() => navigation.navigate('NewsDetail', { news: item })}
            >
              <View style={styles.newsImageWrap}>
                <Image source={{ uri: item.thumbnail }} style={styles.newsImage} />
                <View
                  style={[
                    styles.newsCatBadge,
                    { backgroundColor: idx % 2 === 1 ? COLORS.danger : COLORS.goldBrown },
                  ]}
                >
                  <Text style={styles.newsCatText}>{item.category}</Text>
                </View>
                <View style={styles.newsTimeBadge}>
                  <Text style={styles.newsTimeText}>{formatDateTime(item.publishedAt)}</Text>
                </View>
              </View>
              <View style={styles.newsBody}>
                <Text style={TYPOGRAPHY.h3} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.summary ? (
                  <Text style={styles.newsSummary} numberOfLines={2}>
                    {item.summary}
                  </Text>
                ) : null}
                <View style={styles.newsFooter}>
                  <Text style={TYPOGRAPHY.caption}>{item.sourceRef}</Text>
                  <Text
                    style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, fontWeight: '700' }]}
                  >
                    Đọc tiếp →
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState
            title="Chưa có tin tức mới"
            description="Bài viết mới nhất của CLB sẽ được cập nhật tại đây."
          />
        )}

        {newsList.length > newsLimit && (
          <TouchableOpacity onPress={() => setNewsLimit(n => n + 10)} style={{ padding: SPACING.md }}>
            <Text style={{ textAlign: 'center', color: COLORS.primaryDark, fontWeight: '700' }}>
              Xem thêm tin ({newsList.length - newsLimit} bài)
            </Text>
          </TouchableOpacity>
        )}

        {/* Widget Tiep lua Pho Nui theo Page 7 mockup */}
        <View style={styles.cheerCard}>
          <View style={styles.cheerLeft}>
            <View style={styles.cheerIcon}>
              <Flame color={COLORS.danger} size={18} />
            </View>
            <View>
              <Text style={TYPOGRAPHY.h3}>Tiếp lửa Phố Núi!</Text>
              <Text style={TYPOGRAPHY.caption}>
                {cheers.toLocaleString('vi-VN')} tiếng reo hò hôm nay
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.cheerBtn}
            onPress={() => {
              setCheered(true);
              setCheers((c) => c + 1);
            }}
          >
            <Heart color="#FFFFFF" fill={cheered ? '#FFFFFF' : 'transparent'} size={15} />
            <Text style={styles.cheerBtnText}>Cổ vũ</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  headerBell: { padding: 6 },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  greetingLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  smallCrest: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallCrestText: { fontSize: 10, fontWeight: '800', color: COLORS.secondary },
  notifCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.danger,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  sectionTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goldBar: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  eyebrowRight: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
    letterSpacing: 0.5,
  },
  storiesRow: { paddingBottom: SPACING.md, gap: 14 },
  storyItem: { width: 74, alignItems: 'center' },
  storyRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    padding: 3,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  storyAvatar: { width: '100%', height: '100%', borderRadius: 30 },
  storyLabel: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: COLORS.primaryWarm,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: SPACING.md,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: SPACING.md,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  metaPillText: { fontSize: 11, fontWeight: '600', color: COLORS.textPrimary },
  statusPill: {
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusPillText: { fontSize: 10, fontWeight: '800', color: COLORS.danger },
  heroTeamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  heroTeamCol: { flex: 1, alignItems: 'center', gap: 4 },
  heroCrest: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  awayCrest: { backgroundColor: COLORS.surfaceMuted },
  heroCrestText: { fontSize: 12, fontWeight: '800', color: COLORS.secondary },
  heroTeamName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  teamSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  heroScoreCol: { alignItems: 'center', minWidth: 92 },
  bigScore: { fontSize: 32, fontWeight: '800', color: COLORS.textPrimary },
  scorersGrid: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 10,
    gap: 10,
    marginBottom: 12,
  },
  scorerHeader: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  scorerText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary, marginTop: 2 },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(245,158,11,0.2)',
  },
  heroArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoCard: {
    backgroundColor: COLORS.darkCard,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  promoBadges: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  promoGoldPill: {
    backgroundColor: 'rgba(245,158,11,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  promoGoldPillText: { fontSize: 10, fontWeight: '800', color: COLORS.primary },
  promoSubBadge: { fontSize: 10, fontWeight: '700', color: '#CBD5E1' },
  promoActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  promoPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 11,
    borderRadius: RADIUS.button,
  },
  promoPrimaryText: { fontWeight: '700', color: COLORS.textPrimary, fontSize: 13 },
  promoSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADIUS.button,
  },
  promoSecondaryText: { fontWeight: '700', color: '#FFFFFF', fontSize: 13 },
  newsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  newsImageWrap: { position: 'relative' },
  newsImage: { width: '100%', height: 170 },
  newsCatBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  newsCatText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  newsTimeBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(15,23,42,0.72)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  newsTimeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '600' },
  newsBody: { padding: SPACING.md },
  newsSummary: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
  newsFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cheerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 4,
  },
  cheerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  cheerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cheerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.danger,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.button,
  },
  cheerBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
