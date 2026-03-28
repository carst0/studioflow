import React, { useRef } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import Svg, { Circle, Line, Rect, Path } from "react-native-svg";
import { useTheme } from "@/theme";
import { useAppSelector } from "@/store";
import { trackEvent } from "@/utils/analytics";

// ─── Screen Imports ────────────────────────────────────────
import { DashboardScreen } from "@/screens/DashboardScreen";
import { CalendarScreen } from "@/screens/CalendarScreen";
import { AppointmentDetailScreen } from "@/screens/AppointmentDetailScreen";
import { AppointmentEditScreen } from "@/screens/AppointmentEditScreen";
import { ClientListScreen } from "@/screens/ClientListScreen";
import { ClientDetailScreen } from "@/screens/ClientDetailScreen";
import { ClientEditScreen } from "@/screens/ClientEditScreen";
import { SignupScreen } from "@/screens/SignupScreen";
import { PaymentsScreen } from "@/screens/PaymentsScreen";
import { PaymentCreateScreen } from "@/screens/PaymentCreateScreen";
import { PaymentDetailScreen } from "@/screens/PaymentDetailScreen";
import { MoreScreen } from "@/screens/MoreScreen";
import { TeamManagementScreen } from "@/screens/TeamManagementScreen";
import { SecuritySettingsScreen } from "@/screens/SecuritySettingsScreen";
import { AuditLogsScreen } from "@/screens/AuditLogsScreen";
import { ComplianceToolsScreen } from "@/screens/ComplianceToolsScreen";
import { ServicesScreen } from "@/screens/ServicesScreen";
import { ServiceEditScreen } from "@/screens/ServiceEditScreen";
import { LoyaltyScreen } from "@/screens/LoyaltyScreen";
import { MembershipsScreen } from "@/screens/MembershipsScreen";
import { MarketingScreen } from "@/screens/MarketingScreen";
import { ReviewsScreen } from "@/screens/ReviewsScreen";
import { WorkflowsScreen } from "@/screens/WorkflowsScreen";
import { BillingScreen } from "@/screens/BillingScreen";
import { SettingsScreen } from "@/screens/SettingsScreen";
import { LoginScreen } from "@/screens/LoginScreen";
import { AppLoadingScreen } from "@/components/system/AppLoadingScreen";

// ─── Types ─────────────────────────────────────────────────
import type {
  RootStackParamList,
  AuthStackParamList,
  MainTabParamList,
  ClientStackParamList,
  CalendarStackParamList,
  PaymentsStackParamList,
  MoreStackParamList,
} from "@/types";

// ─── Stacks ────────────────────────────────────────────────

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const ClientStack = createNativeStackNavigator<ClientStackParamList>();
const CalendarStack = createNativeStackNavigator<CalendarStackParamList>();
const PaymentsStack = createNativeStackNavigator<PaymentsStackParamList>();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

function AuthNavigator() {
  const { theme } = useTheme();

  return (
    <AuthStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.headerBackground },
        headerTintColor: theme.colors.headerText,
        headerTitleStyle: {
          fontFamily: "DMSans-Medium",
          fontSize: 16,
        },
        headerShadowVisible: false,
      }}
    >
      <AuthStack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <AuthStack.Screen name="Signup" component={SignupScreen} options={{ title: "Create Account" }} />
    </AuthStack.Navigator>
  );
}

function ClientsNavigator() {
  const { theme } = useTheme();
  return (
    <ClientStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.headerBackground },
        headerTintColor: theme.colors.headerText,
        headerTitleStyle: {
          fontFamily: "DMSans-Medium",
          fontSize: 16,
        },
        headerShadowVisible: false,
      }}
    >
      <ClientStack.Screen
        name="ClientList"
        component={ClientListScreen}
        options={{ title: "Clients" }}
      />
      <ClientStack.Screen
        name="ClientDetail"
        component={ClientDetailScreen}
        options={{ title: "Client" }}
      />
      <ClientStack.Screen
        name="ClientEdit"
        component={ClientEditScreen}
        options={({ route }) => ({
          title: route.params?.clientId ? "Edit Client" : "New Client",
        })}
      />
    </ClientStack.Navigator>
  );
}

function CalendarNavigator() {
  const { theme } = useTheme();
  return (
    <CalendarStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.headerBackground },
        headerTintColor: theme.colors.headerText,
        headerTitleStyle: {
          fontFamily: "DMSans-Medium",
          fontSize: 16,
        },
        headerShadowVisible: false,
      }}
    >
      <CalendarStack.Screen
        name="CalendarView"
        component={CalendarScreen}
        options={{ headerShown: false }}
      />
      <CalendarStack.Screen
        name="AppointmentDetail"
        component={AppointmentDetailScreen}
        options={{ title: "Appointment" }}
      />
      <CalendarStack.Screen
        name="AppointmentEdit"
        component={AppointmentEditScreen}
        options={({ route }) => ({
          title: route.params?.appointmentId ? "Edit Appointment" : "New Appointment",
        })}
      />
    </CalendarStack.Navigator>
  );
}

function PaymentsNavigator() {
  const { theme } = useTheme();

  return (
    <PaymentsStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.headerBackground },
        headerTintColor: theme.colors.headerText,
        headerTitleStyle: {
          fontFamily: "DMSans-Medium",
          fontSize: 16,
        },
        headerShadowVisible: false,
      }}
    >
      <PaymentsStack.Screen name="PaymentsList" component={PaymentsScreen} options={{ headerShown: false }} />
      <PaymentsStack.Screen name="PaymentCreate" component={PaymentCreateScreen} options={{ title: "New Invoice" }} />
      <PaymentsStack.Screen name="PaymentDetail" component={PaymentDetailScreen} options={{ title: "Payment" }} />
    </PaymentsStack.Navigator>
  );
}

function MoreNavigator() {
  const { theme } = useTheme();

  return (
    <MoreStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.headerBackground },
        headerTintColor: theme.colors.headerText,
        headerTitleStyle: {
          fontFamily: "DMSans-Medium",
          fontSize: 16,
        },
        headerShadowVisible: false,
      }}
    >
      <MoreStack.Screen name="MoreHome" component={MoreScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="TeamManagement" component={TeamManagementScreen} options={{ title: "Team Management" }} />
      <MoreStack.Screen name="SecuritySettings" component={SecuritySettingsScreen} options={{ title: "Security Settings" }} />
      <MoreStack.Screen name="AuditLogs" component={AuditLogsScreen} options={{ title: "Audit Logs" }} />
      <MoreStack.Screen name="ComplianceTools" component={ComplianceToolsScreen} options={{ title: "Compliance Tools" }} />
      <MoreStack.Screen name="Services" component={ServicesScreen} options={{ title: "Services & Pricing" }} />
      <MoreStack.Screen
        name="ServiceEdit"
        component={ServiceEditScreen}
        options={({ route }) => ({ title: route.params?.serviceId ? "Edit Service" : "New Service" })}
      />
      <MoreStack.Screen name="Loyalty" component={LoyaltyScreen} options={{ title: "Loyalty & Rewards" }} />
      <MoreStack.Screen name="Memberships" component={MembershipsScreen} options={{ title: "Memberships" }} />
      <MoreStack.Screen name="Marketing" component={MarketingScreen} options={{ title: "Marketing" }} />
      <MoreStack.Screen name="Reviews" component={ReviewsScreen} options={{ title: "Reviews" }} />
      <MoreStack.Screen name="Workflows" component={WorkflowsScreen} options={{ title: "Workflows" }} />
      <MoreStack.Screen name="Billing" component={BillingScreen} options={{ title: "Billing" }} />
      <MoreStack.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
    </MoreStack.Navigator>
  );
}

// ─── Tab Icons ───────────────────────────────────────────────

function TabIcon({ name, focused, color }: { name: string; focused: boolean; color: string }) {
  const opacity = focused ? 1 : 0.65;

  if (name === "Dashboard") {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Rect x={2} y={2} width={6} height={6} rx={1.5} stroke={color} strokeWidth={1.8} opacity={opacity} fill="none" />
        <Rect x={12} y={2} width={6} height={10} rx={1.5} stroke={color} strokeWidth={1.8} opacity={opacity} fill="none" />
        <Rect x={2} y={12} width={6} height={6} rx={1.5} stroke={color} strokeWidth={1.8} opacity={opacity} fill="none" />
        <Rect x={12} y={14} width={6} height={4} rx={1.5} stroke={color} strokeWidth={1.8} opacity={opacity} fill="none" />
      </Svg>
    );
  }

  if (name === "Calendar") {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Rect x={2.5} y={4} width={15} height={13.5} rx={2.5} stroke={color} strokeWidth={1.8} opacity={opacity} fill="none" />
        <Line x1={6} y1={2.5} x2={6} y2={6} stroke={color} strokeWidth={1.8} opacity={opacity} />
        <Line x1={14} y1={2.5} x2={14} y2={6} stroke={color} strokeWidth={1.8} opacity={opacity} />
        <Line x1={2.5} y1={8} x2={17.5} y2={8} stroke={color} strokeWidth={1.8} opacity={opacity} />
      </Svg>
    );
  }

  if (name === "Clients") {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Circle cx={10} cy={7} r={3.3} stroke={color} strokeWidth={1.8} opacity={opacity} fill="none" />
        <Path d="M4.5 16c1.4-2.6 4-4 5.5-4s4.1 1.4 5.5 4" stroke={color} strokeWidth={1.8} opacity={opacity} fill="none" strokeLinecap="round" />
      </Svg>
    );
  }

  if (name === "Payments") {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Rect x={2.5} y={5} width={15} height={10} rx={2.5} stroke={color} strokeWidth={1.8} opacity={opacity} fill="none" />
        <Line x1={2.5} y1={8} x2={17.5} y2={8} stroke={color} strokeWidth={1.8} opacity={opacity} />
        <Circle cx={13.5} cy={11.5} r={1.6} fill={color} opacity={opacity} />
      </Svg>
    );
  }

  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
      <Circle cx={10} cy={4.5} r={1.3} fill={color} opacity={opacity} />
      <Circle cx={10} cy={10} r={1.3} fill={color} opacity={opacity} />
      <Circle cx={10} cy={15.5} r={1.3} fill={color} opacity={opacity} />
    </Svg>
  );
}

// ─── Main Tabs ─────────────────────────────────────────────

function MainTabs() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.tabBarBackground,
          borderTopColor: theme.colors.tabBarBorder,
          borderTopWidth: 0.5,
          paddingTop: 6,
        },
        tabBarActiveTintColor: theme.colors.tabBarActive,
        tabBarInactiveTintColor: theme.colors.tabBarInactive,
        tabBarLabelStyle: {
          fontFamily: "DMSans-Medium",
          fontSize: 10,
          marginTop: 2,
        },
        tabBarIcon: ({ focused, color }) => (
          <TabIcon name={route.name} focused={focused} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Calendar" component={CalendarNavigator} />
      <Tab.Screen name="Clients" component={ClientsNavigator} />
      <Tab.Screen name="Payments" component={PaymentsNavigator} />
      <Tab.Screen name="More" component={MoreNavigator} />
    </Tab.Navigator>
  );
}

// ─── Root Navigator ────────────────────────────────────────

export function AppNavigator() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const isLoading = useAppSelector((s) => s.auth.isLoading);
  const { theme } = useTheme();
  const currentRouteNameRef = useRef<string | undefined>(undefined);

  if (isLoading) {
    return <AppLoadingScreen />;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={{
        dark: false,
        colors: {
          primary: theme.colors.primary,
          background: theme.colors.background,
          card: theme.colors.card,
          text: theme.colors.text,
          border: theme.colors.border,
          notification: theme.colors.danger,
        },
        fonts: {
          regular: { fontFamily: "DMSans-Regular", fontWeight: "400" },
          medium: { fontFamily: "DMSans-Medium", fontWeight: "500" },
          bold: { fontFamily: "DMSans-Medium", fontWeight: "700" },
          heavy: { fontFamily: "DMSans-Medium", fontWeight: "900" },
        },
      }}
      onReady={() => {
        currentRouteNameRef.current = navigationRef.getCurrentRoute()?.name;
        if (currentRouteNameRef.current) {
          void trackEvent({
            name: "screen_view",
            category: "navigation",
            screen: currentRouteNameRef.current,
          });
        }
      }}
      onStateChange={() => {
        const nextRouteName = navigationRef.getCurrentRoute()?.name;
        if (nextRouteName && nextRouteName !== currentRouteNameRef.current) {
          currentRouteNameRef.current = nextRouteName;
          void trackEvent({
            name: "screen_view",
            category: "navigation",
            screen: nextRouteName,
          });
        }
      }}
    >
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <RootStack.Screen name="Main" component={MainTabs} />
        ) : (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
