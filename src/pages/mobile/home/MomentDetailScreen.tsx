import React from 'react';
import { Image, ScrollView, StyleSheet, Text } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { StoryItem } from '../../../types/models';
import { RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

export const MomentDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const story: StoryItem = route.params.story;

  return (
    <MobileStackLayout title="Khoảnh Khắc Pleiku" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <Image source={{ uri: story.mediaUrl }} style={styles.image} />
        <Text style={[TYPOGRAPHY.h2, { marginTop: SPACING.md }]}>{story.title}</Text>
        <Text style={[TYPOGRAPHY.caption, { marginTop: 4 }]}>
          {formatDateTime(story.publishedAt)}
        </Text>
        <Text style={[TYPOGRAPHY.body, { marginTop: SPACING.md }]}>{story.description}</Text>
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
  image: { width: '100%', height: 420, borderRadius: RADIUS.card },
});
