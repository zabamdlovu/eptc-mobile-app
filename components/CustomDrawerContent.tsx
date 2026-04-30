import { View, Text, Pressable, Alert, Button, Image } from 'react-native'
import React from 'react'
import FontAwesome from '@expo/vector-icons/FontAwesome';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { DrawerContentScrollView, DrawerItemList, DrawerItem } from '@react-navigation/drawer'

import { useNavigation } from 'expo-router';
import { DrawerActions } from '@react-navigation/native';
import * as Linking from 'expo-linking';
export default function CustomDrawerContent(props:any) {

  const { state, ...rest } = props;
  const newState = { ...state}  //copy from state before applying any filter. do not change original state
  newState.routes = newState.routes.filter((item: { name: string; }) => 
  !['user/ChangePasswordScreen', 'user/UpdateInfoScreen','screens/FaultReportingScreen',
  ,'screens/PhilatelyScreen','screens/PostalServicesScreen','screens/BroadbandScreen',
  ,'screens/CourierServicesScreen','screens/WhistleBlowingScreen'].includes(item.name)) //replace with your route name
  
    const navigation = useNavigation();
    
    const closeDrawer = ()=>{
        navigation.dispatch(DrawerActions.closeDrawer())
    }
  return (
    
    <View
        style={{flex: 1, margin:5, justifyContent:'center', alignItems:'center'}}
    >
      <DrawerContentScrollView scrollEnabled={false} {...props}>
        <View style={{padding: 20, alignContent: "center"}}>
            <Image style={{height: 50}} resizeMode='contain' source={require('../assets/images/logo.png')} />
        </View>
        <DrawerItemList state={newState} {...rest} />
        <DrawerItem
          label="Visit Website"
          icon={()=>(<FontAwesome5 name="globe" size={24} color="black" /> )}
          onPress={() => Linking.openURL('http://www.eswatinitelecom.co.sz/')}
      />
      </DrawerContentScrollView>

    <FontAwesome.Button name="sign-out" style={{width:100}} backgroundColor="#000000" onPress={closeDrawer}>
      Signout
    </FontAwesome.Button>
  
    </View>

  )

}
