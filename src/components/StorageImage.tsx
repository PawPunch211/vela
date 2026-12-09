import { Image, type ImageStyle } from 'expo-image';
import { View, type StyleProp } from 'react-native';
import { useSignedUrls, type Bucket } from '@/lib/storage';
import { colors } from '@/theme';

/** Shows a photo from private storage (via a short-lived signed URL). */
export function StorageImage({ bucket, path, style }: { bucket: Bucket; path: string | null | undefined; style?: StyleProp<ImageStyle> }) {
  const urls = useSignedUrls(bucket, [path]);
  const uri = path ? urls[path] : undefined;
  if (!uri) return <View style={[{ backgroundColor: colors.sand }, style as object]} />;
  return <Image source={{ uri }} style={style} contentFit="cover" transition={200} />;
}
