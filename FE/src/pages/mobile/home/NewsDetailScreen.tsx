import React from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { NewsItem } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

export const NewsDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const news: NewsItem = route.params.news;

  return (
    <MobileStackLayout title="Chi Tiết Tin Tức" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <Image source={{ uri: news.thumbnail }} style={styles.image} />
        <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark, marginTop: SPACING.md }]}>
          {news.category} • {news.sourceRef} • {formatDateTime(news.publishedAt)}
        </Text>
        <Text style={[TYPOGRAPHY.h2, { marginTop: 6 }]}>{news.title}</Text>
        <Text style={[TYPOGRAPHY.body, { marginTop: SPACING.md, lineHeight: 22 }]}>
          {news.content}
        </Text>
        {news.sourceUrl?.startsWith('https://') && (
          <Text accessibilityRole="link" style={[TYPOGRAPHY.body, { marginTop: SPACING.md, color: COLORS.primaryDark }]}
            onPress={() => Linking.openURL(news.sourceUrl!)}>
            Xem nguồn • {news.sourceRef} ↗
          </Text>
        )}
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
  image: { width: '100%', height: 210, borderRadius: RADIUS.card },
});
