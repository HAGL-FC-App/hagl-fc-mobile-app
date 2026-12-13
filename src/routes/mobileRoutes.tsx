import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Home, Calendar, ShoppingBag, Users, User as UserIcon } from 'lucide-react-native';

import { HomeScreen } from '../pages/mobile/home/HomeScreen';
import { MomentDetailScreen } from '../pages/mobile/home/MomentDetailScreen';
import { NewsDetailScreen } from '../pages/mobile/home/NewsDetailScreen';
import { MatchesScreen } from '../pages/mobile/matches/MatchesScreen';
import { MatchDetailScreen } from '../pages/mobile/matches/MatchDetailScreen';
import { ShopScreen } from '../pages/mobile/shop/ShopScreen';
import { ProductDetailScreen } from '../pages/mobile/shop/ProductDetailScreen';
import { WishlistScreen } from '../pages/mobile/shop/WishlistScreen';
import { CartScreen } from '../pages/mobile/shop/CartScreen';
import { ShippingInfoScreen } from '../pages/mobile/shop/ShippingInfoScreen';
import { OrderConfirmationScreen } from '../pages/mobile/shop/OrderConfirmationScreen';
import { OrderSuccessScreen } from '../pages/mobile/shop/OrderSuccessScreen';
import { PaymentFailedScreen } from '../pages/mobile/shop/PaymentFailedScreen';
import { OrderDetailScreen } from '../pages/mobile/shop/OrderDetailScreen';
import { TeamScreen } from '../pages/mobile/team/TeamScreen';
import { PlayerDetailScreen } from '../pages/mobile/team/PlayerDetailScreen';
import { AccountScreen } from '../pages/mobile/account/AccountScreen';
import { EditProfileScreen } from '../pages/mobile/account/EditProfileScreen';
import { SettingsScreen } from '../pages/mobile/account/SettingsScreen';
import { NotificationsScreen } from '../pages/mobile/account/NotificationsScreen';
import { LoginScreen } from '../pages/mobile/account/LoginScreen';
import { COLORS } from '../styles/variables';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Quy tac 2.1: Thu tu 5 tab co dinh: Trang chu -> Tran dau -> Cua hang -> Doi tuyen -> Tai khoan
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: '#94A3B8',
        tabBarStyle: {
          backgroundColor: COLORS.secondary,
          borderTopColor: 'transparent',
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="MatchesTab"
        component={MatchesScreen}
        options={{
          title: 'Trận đấu',
          tabBarIcon: ({ color, size }) => <Calendar color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="ShopTab"
        component={ShopScreen}
        options={{
          title: 'Cửa hàng',
          tabBarIcon: ({ color, size }) => <ShoppingBag color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="TeamTab"
        component={TeamScreen}
        options={{
          title: 'Đội tuyển',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="AccountTab"
        component={AccountScreen}
        options={{
          title: 'Tài khoản',
          tabBarIcon: ({ color, size }) => <UserIcon color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export const MobileRoutes: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="MomentDetail" component={MomentDetailScreen} />
      <Stack.Screen name="NewsDetail" component={NewsDetailScreen} />
      <Stack.Screen name="MatchDetail" component={MatchDetailScreen} />
      <Stack.Screen name="PlayerDetail" component={PlayerDetailScreen} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="Wishlist" component={WishlistScreen} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="ShippingInfo" component={ShippingInfoScreen} />
      <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
      <Stack.Screen name="OrderSuccess" component={OrderSuccessScreen} />
      <Stack.Screen name="PaymentFailed" component={PaymentFailedScreen} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
    </Stack.Navigator>
  );
};
