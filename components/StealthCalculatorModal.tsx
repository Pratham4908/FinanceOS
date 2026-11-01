import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";

export interface StealthCalculatorModalProps {
  visible: boolean;
  onUnlock: () => void;
  secretPin?: string;
}

export function StealthCalculatorModal({
  visible,
  onUnlock,
  secretPin = "0000",
}: StealthCalculatorModalProps) {
  const [displayValue, setDisplayValue] = useState<string>("0");
  const [expression, setExpression] = useState<string>("");
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);

  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleDigit = (digit: string) => {
    void Haptics.selectionAsync();

    if (waitingForOperand) {
      setDisplayValue(digit);
      setWaitingForOperand(false);
    } else {
      setDisplayValue(displayValue === "0" ? digit : displayValue + digit);
    }
  };

  const handleDecimal = () => {
    void Haptics.selectionAsync();
    if (waitingForOperand) {
      setDisplayValue("0.");
      setWaitingForOperand(false);
      return;
    }
    if (!displayValue.includes(".")) {
      setDisplayValue(displayValue + ".");
    }
  };

  const handleClear = () => {
    void Haptics.selectionAsync();
    setDisplayValue("0");
    setExpression("");
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  };

  const handleToggleSign = () => {
    void Haptics.selectionAsync();
    const val = parseFloat(displayValue);
    if (!isNaN(val)) {
      setDisplayValue(String(-val));
    }
  };

  const handlePercentage = () => {
    void Haptics.selectionAsync();
    const val = parseFloat(displayValue);
    if (!isNaN(val)) {
      setDisplayValue(String(val / 100));
    }
  };

  const handleOperator = (nextOp: string) => {
    void Haptics.selectionAsync();
    const inputValue = parseFloat(displayValue);

    if (prevValue === null) {
      setPrevValue(inputValue);
      setExpression(`${displayValue} ${nextOp}`);
    } else if (operator) {
      const result = computeResult(prevValue, inputValue, operator);
      setPrevValue(result);
      setDisplayValue(String(result));
      setExpression(`${result} ${nextOp}`);
    }

    setWaitingForOperand(true);
    setOperator(nextOp);
  };

  const computeResult = (a: number, b: number, op: string): number => {
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        return b !== 0 ? a / b : 0;
      default:
        return b;
    }
  };

  const handleEqualPress = () => {
    // Check if displayValue matches the secret PIN!
    if (displayValue === secretPin) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      handleClear();
      onUnlock();
      return;
    }

    void Haptics.selectionAsync();
    const inputValue = parseFloat(displayValue);

    if (prevValue !== null && operator) {
      const result = computeResult(prevValue, inputValue, operator);
      setDisplayValue(String(result));
      setExpression(`${prevValue} ${operator} ${inputValue} =`);
      setPrevValue(null);
      setOperator(null);
      setWaitingForOperand(true);
    }
  };

  // Long press on = button unlocks stealth mode
  const handleEqualPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.92,
      useNativeDriver: Platform.OS !== "web",
    }).start();

    longPressTimer.current = setTimeout(() => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      handleClear();
      onUnlock();
    }, 1100);
  };

  const handleEqualPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: Platform.OS !== "web",
    }).start();

    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      onRequestClose={() => {
        // Prevent accidental hardware back button reveal
        handleClear();
      }}
    >
      <View style={s.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />

        {/* Minimal stealth header */}
        <View style={s.topBar}>
          <Text style={s.appTitle}>Calculator</Text>
          <View style={s.stealthIndicator}>
            <View style={s.stealthDot} />
          </View>
        </View>

        {/* Screen Display */}
        <View style={s.displayContainer}>
          {expression ? <Text style={s.expressionText}>{expression}</Text> : null}
          <Text
            style={[
              s.displayText,
              displayValue.length > 8 && { fontSize: 44 },
              displayValue.length > 12 && { fontSize: 32 },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {displayValue}
          </Text>
        </View>

        {/* Calculator Keypad */}
        <View style={s.keypad}>
          {/* Row 1 */}
          <View style={s.row}>
            <Pressable style={[s.btn, s.btnFunc]} onPress={handleClear}>
              <Text style={[s.btnText, s.btnTextFunc]}>C</Text>
            </Pressable>
            <Pressable style={[s.btn, s.btnFunc]} onPress={handleToggleSign}>
              <Text style={[s.btnText, s.btnTextFunc]}>±</Text>
            </Pressable>
            <Pressable style={[s.btn, s.btnFunc]} onPress={handlePercentage}>
              <Text style={[s.btnText, s.btnTextFunc]}>%</Text>
            </Pressable>
            <Pressable
              style={[s.btn, s.btnOp, operator === "÷" && s.btnOpActive]}
              onPress={() => handleOperator("÷")}
            >
              <Text style={[s.btnText, s.btnTextOp]}>÷</Text>
            </Pressable>
          </View>

          {/* Row 2 */}
          <View style={s.row}>
            <Pressable style={s.btn} onPress={() => handleDigit("7")}>
              <Text style={s.btnText}>7</Text>
            </Pressable>
            <Pressable style={s.btn} onPress={() => handleDigit("8")}>
              <Text style={s.btnText}>8</Text>
            </Pressable>
            <Pressable style={s.btn} onPress={() => handleDigit("9")}>
              <Text style={s.btnText}>9</Text>
            </Pressable>
            <Pressable
              style={[s.btn, s.btnOp, operator === "×" && s.btnOpActive]}
              onPress={() => handleOperator("×")}
            >
              <Text style={[s.btnText, s.btnTextOp]}>×</Text>
            </Pressable>
          </View>

          {/* Row 3 */}
          <View style={s.row}>
            <Pressable style={s.btn} onPress={() => handleDigit("4")}>
              <Text style={s.btnText}>4</Text>
            </Pressable>
            <Pressable style={s.btn} onPress={() => handleDigit("5")}>
              <Text style={s.btnText}>5</Text>
            </Pressable>
            <Pressable style={s.btn} onPress={() => handleDigit("6")}>
              <Text style={s.btnText}>6</Text>
            </Pressable>
            <Pressable
              style={[s.btn, s.btnOp, operator === "-" && s.btnOpActive]}
              onPress={() => handleOperator("-")}
            >
              <Text style={[s.btnText, s.btnTextOp]}>−</Text>
            </Pressable>
          </View>

          {/* Row 4 */}
          <View style={s.row}>
            <Pressable style={s.btn} onPress={() => handleDigit("1")}>
              <Text style={s.btnText}>1</Text>
            </Pressable>
            <Pressable style={s.btn} onPress={() => handleDigit("2")}>
              <Text style={s.btnText}>2</Text>
            </Pressable>
            <Pressable style={s.btn} onPress={() => handleDigit("3")}>
              <Text style={s.btnText}>3</Text>
            </Pressable>
            <Pressable
              style={[s.btn, s.btnOp, operator === "+" && s.btnOpActive]}
              onPress={() => handleOperator("+")}
            >
              <Text style={[s.btnText, s.btnTextOp]}>+</Text>
            </Pressable>
          </View>

          {/* Row 5 */}
          <View style={s.row}>
            <Pressable style={[s.btn, s.btnZero]} onPress={() => handleDigit("0")}>
              <Text style={[s.btnText, { textAlign: "left", paddingLeft: 28 }]}>
                0
              </Text>
            </Pressable>
            <Pressable style={s.btn} onPress={handleDecimal}>
              <Text style={s.btnText}>.</Text>
            </Pressable>
            <Animated.View style={{ flex: 1, transform: [{ scale: scaleAnim }] }}>
              <Pressable
                style={[s.btn, s.btnEqual]}
                onPress={handleEqualPress}
                onPressIn={handleEqualPressIn}
                onPressOut={handleEqualPressOut}
              >
                <Text style={[s.btnText, s.btnTextEqual]}>=</Text>
              </Pressable>
            </Animated.View>
          </View>
        </View>

        {/* Discreet hint for user */}
        <View style={s.footerHint}>
          <Text style={s.footerHintText}>
            Tip: Hold = for 1s or enter {secretPin} and press = to return
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const screenWidth = Dimensions.get("window").width;
const btnSize = Math.min(76, Math.floor((screenWidth - 60) / 4));

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "flex-end",
    paddingBottom: 28,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 36 : 48,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  appTitle: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  stealthIndicator: {
    width: 14,
    height: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  stealthDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(16, 185, 129, 0.4)",
  },
  displayContainer: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "flex-end",
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  expressionText: {
    color: "#64748B",
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 6,
  },
  displayText: {
    color: "#FFFFFF",
    fontSize: 64,
    fontWeight: "300",
    letterSpacing: -1,
  },
  keypad: {
    paddingHorizontal: 16,
    gap: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  btn: {
    width: btnSize,
    height: btnSize,
    borderRadius: btnSize / 2,
    backgroundColor: "#27272A",
    justifyContent: "center",
    alignItems: "center",
  },
  btnZero: {
    flex: 2,
    width: undefined,
    alignItems: "flex-start",
  },
  btnFunc: {
    backgroundColor: "#3F3F46",
  },
  btnOp: {
    backgroundColor: "#F59E0B",
  },
  btnOpActive: {
    backgroundColor: "#FFFFFF",
  },
  btnEqual: {
    backgroundColor: "#10B981",
    width: "100%",
  },
  btnText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "500",
  },
  btnTextFunc: {
    color: "#E4E4E7",
    fontWeight: "600",
  },
  btnTextOp: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 32,
  },
  btnTextEqual: {
    color: "#052E16",
    fontWeight: "900",
    fontSize: 32,
  },
  footerHint: {
    alignItems: "center",
    marginTop: 12,
  },
  footerHintText: {
    color: "#334155",
    fontSize: 10,
    fontWeight: "600",
  },
});
