export type RealtimeStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

let status:RealtimeStatus="disconnected";
let dataResetInProgress=false;
let dataResetGeneration=0;

export function setRealtimeStatus(
  next:RealtimeStatus
){
  status=next;
}

export function getRealtimeStatus(){
  return status;
}

export function beginDataReset():number{
  dataResetInProgress=true;
  dataResetGeneration+=1;
  return dataResetGeneration;
}

export function endDataReset():void{
  dataResetInProgress=false;
}

export function isDataResetInProgress():boolean{
  return dataResetInProgress;
}

export function getDataResetGeneration():number{
  return dataResetGeneration;
}
