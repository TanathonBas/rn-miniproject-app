import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { supabase } from "../../services/supabaseCilent";

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1A1A1A",
    letterSpacing: -0.5,
  },
  profileCard: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 24,
    marginBottom: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
    alignItems: "center",
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#26A69A",
    marginBottom: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#F0F0F0",
  },
  avatarImage: {
    width: 74,
    height: 74,
    borderRadius: 37,
  },
  avatarInitial: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FFF",
  },
  userName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
  },
  editBtn: {
    backgroundColor: "#F5F5F5",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#999",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 16,
    marginLeft: 4,
  },
  prefList: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 8,
    marginBottom: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
  },
  prefItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F8F8F8",
  },
  prefIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  prefInfo: {
    flex: 1,
  },
  prefTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1A1A1A",
    marginBottom: 2,
  },
  prefDesc: {
    fontSize: 12,
    color: "#666",
  },
  colorPicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    padding: 16,
    backgroundColor: "#F9F9F9",
    borderRadius: 16,
    marginHorizontal: 8,
    marginBottom: 8,
  },
  colorBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorBubbleActive: {
    borderColor: "#2D5A3D",
  },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    backgroundColor: "#FFF1F0",
    borderRadius: 20,
    marginBottom: 40,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#C62828",
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalContent: {
    width: "100%",
    backgroundColor: "#FFF",
    borderRadius: 32,
    padding: 32,
    alignItems: "center",
  },
  modalIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#FFF1F0",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1A1A1A",
    marginBottom: 12,
    textAlign: "center",
  },
  modalDesc: {
    fontSize: 15,
    color: "#666",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 32,
  },
  modalBtns: {
    flexDirection: "row",
    gap: 16,
    width: "100%",
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  modalBtnCancel: {
    backgroundColor: "#F5F5F5",
  },
  modalBtnConfirm: {
    backgroundColor: "#2D5A3D",
  },
  aboutModalIcon: {
    backgroundColor: "#E8F5E9",
  },
  versionText: {
    fontSize: 12,
    color: "#999",
    fontWeight: "600",
    marginTop: 8,
  },
});

export default function SettingsScreen() {
  const { user } = useAuth();
  const { backgroundColor, setBackgroundColor } = useTheme();
  const router = useRouter();
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  const colors = [
    { name: "Mint", value: "#F5F9F6" },
    { name: "Sky", value: "#F0F7FF" },
    { name: "Rose", value: "#FFF5F5" },
    { name: "Lavender", value: "#F7F4FF" },
    { name: "Sand", value: "#FAF9F5" },
    { name: "Dark", value: "#1A1A1A" },
  ];

  const isDark = backgroundColor === "#1A1A1A";

  const handleSignOut = async () => {
    try {
      setShowSignOutModal(false);
      await supabase.auth.signOut();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Modern Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, isDark && { color: "#FFF" }]}>
            Settings
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: isDark ? "#333" : "#FFF",
              padding: 8,
              borderRadius: 12,
            }}
            onPress={() => setShowAboutModal(true)}
          >
            <Ionicons
              name="help-circle-outline"
              size={24}
              color={isDark ? "#FFF" : "#1A1A1A"}
            />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View
          style={[styles.profileCard, isDark && { backgroundColor: "#2A2A2A" }]}
        >
          <View
            style={[styles.avatarContainer, isDark && { borderColor: "#444" }]}
          >
            {user?.user_metadata?.avatar_url ? (
              <Image
                source={{ uri: user.user_metadata.avatar_url }}
                style={styles.avatarImage}
              />
            ) : (
              <Text style={styles.avatarInitial}>
                {(
                  user?.user_metadata?.full_name?.[0] || user?.email?.[0]
                )?.toUpperCase()}
              </Text>
            )}
          </View>
          <Text style={[styles.userName, isDark && { color: "#FFF" }]}>
            {user?.user_metadata?.full_name || "Family Member"}
          </Text>
          <Text style={[styles.userEmail, isDark && { color: "#AAA" }]}>
            {user?.email}
          </Text>
          <TouchableOpacity
            style={[styles.editBtn, isDark && { backgroundColor: "#333" }]}
            onPress={() => router.push("/profile")}
          >
            <Text style={[styles.editBtnText, isDark && { color: "#FFF" }]}>
              Edit Profile
            </Text>
          </TouchableOpacity>
        </View>

        {/* Preferences Section */}
        <Text style={styles.sectionTitle}>App Preferences</Text>
        <View
          style={[styles.prefList, isDark && { backgroundColor: "#2A2A2A" }]}
        >
          <TouchableOpacity
            style={styles.prefItem}
            onPress={() => setShowColorPicker(!showColorPicker)}
          >
            <View style={[styles.prefIcon, { backgroundColor: "#E8F5E9" }]}>
              <Ionicons name="color-palette" size={22} color="#2D5A3D" />
            </View>
            <View style={styles.prefInfo}>
              <Text style={[styles.prefTitle, isDark && { color: "#FFF" }]}>
                Appearance
              </Text>
              <Text style={[styles.prefDesc, isDark && { color: "#AAA" }]}>
                Customize background and theme
              </Text>
            </View>
            <Ionicons
              name={showColorPicker ? "chevron-up" : "chevron-down"}
              size={20}
              color="#CCC"
            />
          </TouchableOpacity>

          {showColorPicker && (
            <View
              style={[
                styles.colorPicker,
                isDark && { backgroundColor: "#333" },
              ]}
            >
              {colors.map((color) => (
                <TouchableOpacity
                  key={color.value}
                  style={[
                    styles.colorBubble,
                    { backgroundColor: color.value },
                    backgroundColor === color.value && styles.colorBubbleActive,
                  ]}
                  onPress={() => setBackgroundColor(color.value)}
                >
                  {backgroundColor === color.value && (
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={color.value === "#1A1A1A" ? "#FFF" : "#2D5A3D"}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={[styles.prefItem, { borderBottomWidth: 0 }]}
            onPress={() => setShowAboutModal(true)}
          >
            <View style={[styles.prefIcon, { backgroundColor: "#E0F2F1" }]}>
              <Ionicons name="information-circle" size={22} color="#00796B" />
            </View>
            <View style={styles.prefInfo}>
              <Text style={[styles.prefTitle, isDark && { color: "#FFF" }]}>
                About App
              </Text>
              <Text style={[styles.prefDesc, isDark && { color: "#AAA" }]}>
                Learn more about SHOPLISTFAM
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>
        </View>

        {/* Sign Out Section */}
        <TouchableOpacity
          style={[
            styles.signOutBtn,
            isDark && { backgroundColor: "rgba(198, 40, 40, 0.1)" },
          ]}
          onPress={() => setShowSignOutModal(true)}
        >
          <Ionicons name="log-out" size={22} color="#C62828" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modern Sign Out Modal */}
      <Modal visible={showSignOutModal} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              isDark && { backgroundColor: "#2A2A2A" },
            ]}
          >
            <View style={styles.modalIcon}>
              <Ionicons name="log-out" size={32} color="#C62828" />
            </View>
            <Text style={[styles.modalTitle, isDark && { color: "#FFF" }]}>
              Sign Out?
            </Text>
            <Text style={[styles.modalDesc, isDark && { color: "#AAA" }]}>
              Are you sure you want to log out? You will need to sign back in to
              access your shared family pantry.
            </Text>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  styles.modalBtnCancel,
                  isDark && { backgroundColor: "#333" },
                ]}
                onPress={() => setShowSignOutModal(false)}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: isDark ? "#FFF" : "#666",
                  }}
                >
                  Stay
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnConfirm]}
                onPress={handleSignOut}
              >
                <Text
                  style={{ fontSize: 16, fontWeight: "700", color: "#FFF" }}
                >
                  Log Out
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* About App Modal */}
      <Modal visible={showAboutModal} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              isDark && { backgroundColor: "#2A2A2A" },
            ]}
          >
            <View style={[styles.modalIcon, styles.aboutModalIcon]}>
              <Image
                source={require("../../assets/images/shopping-bag.png")}
                style={{ width: 40, height: 40 }}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.modalTitle, isDark && { color: "#FFF" }]}>
              SHOPLISTFAM
            </Text>
            <Text style={[styles.modalDesc, isDark && { color: "#AAA" }]}>
              SHOPLISTFAM เป็นแอปพลิเคชันจัดการวิถีชีวิตระดับพรีเมียม
              ที่ออกแบบมาเพื่อให้ครอบครัวของคุณใกล้ชิดกันมากขึ้นผ่านการจัดการที่ลงตัว
              ไม่ว่าจะเป็นการแชร์รายการซื้อของร่วมกัน
              หรือการติดตามสถานะทางการเงินของครอบครัว
              ทุกอย่างถูกรวบรวมไว้ในอินเทอร์เฟซที่ทันสมัย ปลอดภัย และสวยงาม
              เพื่อทุกช่วงเวลาที่มีค่าของครอบครัวคุณ
            </Text>
            <Text style={styles.versionText}>Version 1.0.0</Text>

            <View style={[styles.modalBtns, { marginTop: 24 }]}>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  styles.modalBtnConfirm,
                  { backgroundColor: "#2D5A3D" },
                ]}
                onPress={() => setShowAboutModal(false)}
              >
                <Text
                  style={{ fontSize: 16, fontWeight: "700", color: "#FFF" }}
                >
                  Close
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
