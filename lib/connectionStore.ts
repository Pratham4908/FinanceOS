import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPrivateStorageKey } from "./privateStorage";
import {
  ConsentConnection
} from "./consent";

const KEY="finance-os-connections-v1";

export async function loadConnections():Promise<ConsentConnection[]>{

  try{

    const raw=
      await AsyncStorage.getItem(getPrivateStorageKey(KEY));

    if(!raw)return [];

    const parsed=
      JSON.parse(raw);

    return Array.isArray(parsed)
      ?parsed
      :[];

  }catch{

    return [];
  }
}

export async function saveConnections(
  connections:ConsentConnection[]
){

  await AsyncStorage.setItem(
    getPrivateStorageKey(KEY),
    JSON.stringify(connections)
  );
}

export async function addConnection(
  connection:ConsentConnection
){

  const current=
    await loadConnections();

  const next=[
    ...current.filter(
      x=>x.id!==connection.id
    ),
    connection
  ];

  await saveConnections(next);

  return next;
}

export async function updateConnection(
  id:string,
  patch:Partial<ConsentConnection>
){

  const current=
    await loadConnections();

  const next=
    current.map(x=>
      x.id===id
        ?{...x,...patch}
        :x
    );

  await saveConnections(next);

  return next;
}

export async function removeConnection(
  id:string
){

  const current=
    await loadConnections();

  const next=
    current.filter(
      x=>x.id!==id
    );

  await saveConnections(next);

  return next;
}
