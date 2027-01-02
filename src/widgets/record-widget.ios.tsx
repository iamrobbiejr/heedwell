import { Image, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

/** Tapping anywhere opens the recorder. It shows nothing saved in Heedwell. */
const RecordWidget = () => {
  'widget';
  // A widget runs on its own and cannot reach the theme, so the brand colours are repeated here.
  return (
    <VStack
      spacing={8}
      modifiers={[containerBackground('#17264F', 'widget'), widgetURL('heedwell://record')]}>
      <Image systemName="mic.circle.fill" size={44} color="#FFFFFF" />
      <Text modifiers={[font({ weight: 'bold', size: 16 }), foregroundStyle('#FFFFFF')]}>
        Record
      </Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle('#B7C1CC')]}>Something they said</Text>
    </VStack>
  );
};

export default createWidget('RecordWidget', RecordWidget);
