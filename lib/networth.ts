import {Account,Asset,Liability} from "./types";
import {netWorth,totalAssets,totalLiabilities} from "./finance";

export type Snapshot={id:string;date:string;netWorth:number;assets:number;liabilities:number};

export function makeSnapshot(accounts:Account[],assets:Asset[],liabilities:Liability[],date=new Date()):Snapshot{
 return {id:`snap_${date.getTime()}`,date:date.toISOString(),netWorth:netWorth(accounts,assets,liabilities),assets:totalAssets(accounts,assets),liabilities:totalLiabilities(accounts,liabilities)};
}
export function changePct(current:number,previous:number){return previous?((current-previous)/Math.abs(previous))*100:0}
export function seriesChange(s:Snapshot[]){if(s.length<2)return null;const a=s[s.length-2],b=s[s.length-1];return {amount:b.netWorth-a.netWorth,percent:changePct(b.netWorth,a.netWorth)}}
