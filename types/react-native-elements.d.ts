import 'react-native-elements';

declare module 'react-native-elements' {
  export interface SearchBarProps {
    onChangeText?: (text: string) => void;
  }
}
