export type RealtimeStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

let status:RealtimeStatus="disconnected";

export function setRealtimeStatus(
  next:RealtimeStatus
){
  status=next;
}

export function getRealtimeStatus(){
  return status;
}
