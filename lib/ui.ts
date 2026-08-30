import {AccessibilityInfo,Animated,Easing} from "react-native";
export function fadeIn(value:Animated.Value,duration=280){Animated.timing(value,{toValue:1,duration,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start();}
export async function announceForAccessibility(message:string){try{await AccessibilityInfo.announceForAccessibility(message)}catch{}}
export const a11y=(label:string)=>({accessible:true,accessibilityLabel:label});
