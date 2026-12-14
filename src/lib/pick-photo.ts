import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

/** 카메라로 찍거나 앨범에서 고른 사진의 uri. 취소하면 null. */
export async function pickMealPhoto(source: 'camera' | 'library'): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };

  if (source === 'camera' && Platform.OS !== 'web') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('카메라 권한이 필요해요', '설정에서 카메라 권한을 허용해 주세요.');
      return null;
    }
    const res = await ImagePicker.launchCameraAsync(options);
    return res.canceled ? null : res.assets[0].uri;
  }

  const res = await ImagePicker.launchImageLibraryAsync(options);
  return res.canceled ? null : res.assets[0].uri;
}
