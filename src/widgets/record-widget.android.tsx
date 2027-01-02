import { Box, Column, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  openURL,
  padding,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

/** Tapping anywhere opens the recorder. It shows nothing saved in Heedwell. */
const RecordWidget = () => {
  'widget';
  // A widget runs on its own and cannot reach the theme, so the brand colours are repeated here.
  return (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxSize(),
        background('#17264F'),
        cornerRadius(20),
        paddingAll(12),
        openURL('heedwell://record'),
      ]}>
      <Column horizontalAlignment="center" verticalArrangement="center">
        <Box
          contentAlignment="center"
          modifiers={[background('#315BC3'), cornerRadius(24), padding(20, 10, 20, 10)]}>
          <Text color="#FFFFFF" maxLines={1} style={{ fontSize: 16, fontWeight: '700' }}>
            Record
          </Text>
        </Box>
        <Text
          color="#B7C1CC"
          maxLines={1}
          style={{ fontSize: 12 }}
          modifiers={[padding(0, 8, 0, 0)]}>
          Something they said
        </Text>
      </Column>
    </Box>
  );
};

export default createWidget('RecordWidget', RecordWidget);
