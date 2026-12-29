import React, { useState } from 'react';
import { Image, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

// Original club asset from https://haglfc.vn/images/logo/hagl.png
const hagl = require('../../assets/logos/hagl.png');

type Props = {
  name?: string;
  url?: string;
  textStyle?: StyleProp<TextStyle>;
};

export function TeamCrest({ name = 'HAGL', url, textStyle }: Props) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const isClub = /\bHAGL\b|Hoàng Anh Gia Lai|Hoang Anh Gia Lai/i.test(name);
  if (!isClub && (!url || url === failedUrl)) {
    const initials = name.trim().split(/\s+/).slice(0, 3).map(word => word[0]).join('').toUpperCase();
    return <Text style={textStyle}>{initials}</Text>;
  }
  return (
    <Image
      accessibilityLabel={name}
      source={isClub ? hagl : { uri: url }}
      resizeMode="contain"
      style={styles.image}
      onError={() => setFailedUrl(url)}
    />
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%', backgroundColor: '#FFFFFF' },
});
