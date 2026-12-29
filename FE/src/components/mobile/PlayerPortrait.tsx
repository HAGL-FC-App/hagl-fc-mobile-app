import React, { useState } from 'react';
import { Image, StyleSheet, View, type ViewStyle, type StyleProp } from 'react-native';
import { User } from 'lucide-react-native';
import { COLORS } from '../../styles/variables';

export function PlayerPortrait({ uri, name, style }: {
  uri?: string;
  name: string;
  style: StyleProp<ViewStyle>;
}) {
  const [failed, setFailed] = useState<string>();
  const missing = !uri || uri === failed;
  return (
    <View style={[style, styles.frame]} accessible accessibilityLabel={missing ? `${name}, chưa có ảnh` : name}>
      {missing ? (
        <User size={48} color="#FFFFFF" />
      ) : (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} onError={() => setFailed(uri)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.darkCard },
});
