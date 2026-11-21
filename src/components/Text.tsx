import { Text as RNText, type TextProps } from 'react-native';
import { type, type TypeVariant } from '@/theme';

type Props = TextProps & { variant?: TypeVariant; color?: string; center?: boolean };

export function Text({ variant = 'body', color, center, style, ...rest }: Props) {
  return (
    <RNText
      {...rest}
      style={[type[variant], color ? { color } : null, center ? { textAlign: 'center' } : null, style]}
    />
  );
}
