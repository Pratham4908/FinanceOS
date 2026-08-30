export type SyncStatus="idle"|"syncing"|"synced"|"offline"|"error";
export function syncLabel(status:SyncStatus){
  if(status==="synced")return "Synced";
  if(status==="syncing")return "Syncing…";
  if(status==="offline")return "Offline";
  if(status==="error")return "Sync error";
  return "Ready";
}
