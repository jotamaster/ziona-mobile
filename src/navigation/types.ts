import type { CompositeScreenProps, NavigatorScreenParams } from "@react-navigation/native";
import type { DrawerScreenProps } from "@react-navigation/drawer";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

export type HomeStackParamList = {
  HomeHub: undefined;
  SpacesList: undefined;
  SpaceDetail: { spaceId: string; spaceName: string };
  TaskDetail: { spaceId: string; taskId: string; spaceName: string };
  SpaceAdmin: { spaceId: string; spaceName: string };
};

export type AppDrawerParamList = {
  Home: NavigatorScreenParams<HomeStackParamList> | undefined;
  Invitations: undefined;
};

export type HomeStackScreenProps<T extends keyof HomeStackParamList> = NativeStackScreenProps<
  HomeStackParamList,
  T
>;

export type AppDrawerScreenProps<T extends keyof AppDrawerParamList> = CompositeScreenProps<
  DrawerScreenProps<AppDrawerParamList, T>,
  NativeStackScreenProps<HomeStackParamList>
>;
