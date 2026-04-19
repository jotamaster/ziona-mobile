import { DrawerActions, type NavigationProp, type ParamListBase } from "@react-navigation/native";

/** Stack (u otro hijo) dentro de un `DrawerNavigator`. */
export function openDrawerFromChild(navigation: NavigationProp<ParamListBase>) {
  navigation.getParent()?.dispatch(DrawerActions.openDrawer());
}
