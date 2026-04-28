import { Ionicons } from "@expo/vector-icons";
import { ResponseType } from "expo-auth-session";
import * as Google from "expo-auth-session/providers/google";
import * as Crypto from "expo-crypto";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../services/supabaseCilent";

const { width, height } = Dimensions.get("window");

WebBrowser.maybeCompleteAuthSession();

function generateNonce() {
  const charset =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._";
  let result = "";
  for (let i = 0; i < 32; i++) {
    result += charset[Math.floor(Math.random() * charset.length)];
  }
  return result;
}

let globalNonce = "";
function getNonce() {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") {
      let storedNonce = window.localStorage.getItem("auth_nonce");
      if (!storedNonce) {
        storedNonce = generateNonce();
        window.localStorage.setItem("auth_nonce", storedNonce);
      }
      return storedNonce;
    }
  }
  if (!globalNonce) {
    globalNonce = generateNonce();
  }
  return globalNonce;
}

export default function LoginScreen() {
  const [accessCode, setAccessCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [pendingFamilyId, setPendingFamilyId] = useState<string | null>(null);
  const [nonce] = useState(getNonce());
  const [hashedNonce, setHashedNonce] = useState<string | undefined>(undefined);

  useEffect(() => {
    const hashNonce = async () => {
      try {
        const digest = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          nonce,
        );
        setHashedNonce(digest);
      } catch (e) {
        console.error("Error hashing nonce", e);
      }
    };
    hashNonce();
  }, [nonce]);

  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId:
      "743858030288-5964j833k213684984d465q1qjs6pdtc.apps.googleusercontent.com",
    iosClientId:
      "743858030288-f1s3s702d9s7636713h16t4dpt0s73t5.apps.googleusercontent.com",
    webClientId:
      "743858030288-epn86pja6vel0pd3qlpagbgpq54v0a96.apps.googleusercontent.com",
    responseType: ResponseType.IdToken,
    extraParams: hashedNonce ? { nonce: hashedNonce } : undefined,
  });

  useEffect(() => {
    if (response?.type === "success") {
      const idToken =
        response.authentication?.idToken || response.params?.id_token;
      if (idToken) signInWithSupabase(idToken);
    }
  }, [response]);

  const handleVerifyCode = async () => {
    if (accessCode.length !== 6) {
      Alert.alert("Error", "Please enter a 6-digit code");
      return;
    }

    try {
      setIsVerifying(true);
      const { data, error } = await supabase
        .from("fam_tb")
        .select("id, name")
        .eq("invite_code", accessCode)
        .maybeSingle();

      if (data) {
        setPendingFamilyId(data.id);
        Alert.alert(
          "Family Found!",
          `You will join "${data.name}" after signing in.`,
        );
      } else {
        Alert.alert(
          "Not Found",
          "Invalid access code. Please check and try again.",
        );
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsVerifying(false);
    }
  };

  const signInWithSupabase = async (idToken: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: "google",
        token: idToken,
        nonce: nonce,
      });

      if (error) throw error;

      if (data?.user) {
        const { error: dbError } = await supabase.from("user_tb").upsert(
          {
            id: data.user.id,
            email: data.user.email,
            display_name: data.user.user_metadata?.full_name || "",
            avatar_url: data.user.user_metadata?.avatar_url || "",
            updated_at: new Date().toISOString(),
            // If we have a pending family from code, apply it now
            ...(pendingFamilyId ? { family_id: pendingFamilyId } : {}),
          },
          { onConflict: "id" },
        );

        if (dbError) throw dbError;
      }
    } catch (error: any) {
      Alert.alert("Login Error", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#2D5A3D", "#1B3D2A"]}
        style={styles.background}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Section */}
          <View style={styles.heroSection}>
            <View style={styles.logoBadge}>
              <Image
                source={require("../assets/images/shopping-bag.png")}
                style={{ width: 48, height: 48 }}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.title}>SHOPLISTFAM</Text>
            <Text style={styles.subtitle}>แอปดีๆสำหรับครอบครัว</Text>
          </View>

          {/* Interaction Card */}
          <View style={styles.interactionCard}>
            <Text style={styles.welcomeText}>Welcome Home</Text>
            <Text style={styles.loginDesc}>
              Choose your preferred way to connect with your family.
            </Text>

            {/* Primary Action: Google */}
            <TouchableOpacity
              style={styles.googleButton}
              onPress={() => promptAsync()}
              disabled={!request || isLoading}
            >
              <LinearGradient
                colors={["#FFF", "#F9F9F9"]}
                style={styles.googleGradient}
              >
                <Ionicons name="logo-google" size={22} color="#DB4437" />
                <Text style={styles.googleButtonText}>
                  {isLoading ? "Connecting..." : "Continue with Google"}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Subtle Toggle for Access Code */}
            {!showCodeInput ? (
              <TouchableOpacity
                style={styles.codeToggle}
                onPress={() => setShowCodeInput(true)}
              >
                <Text style={styles.codeToggleText}>Have an access code?</Text>
                <Ionicons name="chevron-down" size={16} color="#AAA" />
              </TouchableOpacity>
            ) : (
              <View style={styles.codeSection}>
                <View style={styles.divider} />
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    width: "100%",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <Text style={styles.inputLabel}>Enter Family Code</Text>
                  {pendingFamilyId && (
                    <View
                      style={{
                        backgroundColor: "#E8F5E9",
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                      }}
                    >
                      <Text
                        style={{
                          color: "#2E7D32",
                          fontSize: 10,
                          fontWeight: "700",
                        }}
                      >
                        CODE APPLIED
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={styles.input}
                    placeholder="6-digit code"
                    placeholderTextColor="#AAA"
                    value={accessCode}
                    onChangeText={setAccessCode}
                    maxLength={6}
                    keyboardType="number-pad"
                  />
                  <TouchableOpacity
                    style={[
                      styles.arrowButton,
                      isVerifying && { backgroundColor: "#AAA" },
                    ]}
                    onPress={handleVerifyCode}
                    disabled={isVerifying}
                  >
                    {isVerifying ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <Ionicons name="arrow-forward" size={24} color="#FFF" />
                    )}
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setShowCodeInput(false);
                    setPendingFamilyId(null);
                  }}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Bottom Branding */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Securely connected by Supabase
            </Text>
            <View style={styles.dotContainer}>
              <View style={styles.dot} />
              <View style={[styles.dot, { opacity: 0.5 }]} />
              <View style={[styles.dot, { opacity: 0.3 }]} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1B3D2A",
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 32,
    paddingTop: height * 0.12,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: "center",
    marginBottom: 48,
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  title: {
    fontSize: 34,
    fontWeight: "900",
    color: "#FFF",
    letterSpacing: -1,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  interactionCard: {
    backgroundColor: "#FFF",
    borderRadius: 32,
    padding: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.2,
    shadowRadius: 30,
    elevation: 10,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1A1A1A",
    marginBottom: 8,
  },
  loginDesc: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
    marginBottom: 32,
  },
  googleButton: {
    width: "100%",
    height: 60,
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  googleGradient: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  codeToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    gap: 8,
  },
  codeToggleText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#AAA",
  },
  codeSection: {
    marginTop: 24,
    alignItems: "center",
  },
  divider: {
    width: "100%",
    height: 1,
    backgroundColor: "#EEE",
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#999",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
    alignSelf: "flex-start",
  },
  inputWrapper: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 16,
    paddingLeft: 20,
    paddingRight: 6,
    height: 64,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontSize: 20,
    fontWeight: "700",
    color: "#1A1A1A",
    letterSpacing: 4,
  },
  arrowButton: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#2D5A3D",
    justifyContent: "center",
    alignItems: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#DB4437",
    marginTop: 8,
  },
  footer: {
    marginTop: 48,
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    fontWeight: "600",
    color: "rgba(255,255,255,0.4)",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 16,
  },
  dotContainer: {
    flexDirection: "row",
    gap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FFF",
  },
});
