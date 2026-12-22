import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../../styles/variables';
import { TYPOGRAPHY } from '../../styles/typography';

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  style,
  secureTextEntry,
  ...rest
}) => {
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const isPasswordField = Boolean(secureTextEntry);

  return (
    <View style={styles.container}>
      <Text style={[TYPOGRAPHY.caption, styles.label]}>{label}</Text>
      <View style={[styles.inputWrap, error ? styles.inputError : null]}>
        <TextInput
          placeholderTextColor={COLORS.textSecondary}
          secureTextEntry={isPasswordField ? hidden : false}
          style={[styles.input, style]}
          {...rest}
        />
        {isPasswordField ? (
          <TouchableOpacity
            onPress={() => setHidden((prev) => !prev)}
            style={styles.eyeBtn}
            accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
          >
            {hidden ? (
              <Eye color={COLORS.textSecondary} size={18} />
            ) : (
              <EyeOff color={COLORS.primaryDark} size={18} />
            )}
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.input,
    backgroundColor: COLORS.surface,
  },
  input: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 12,
    color: COLORS.textPrimary,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 4,
  },
});
