import {Goal} from "./types";

export type GoalStatus =
  | "completed"
  | "on_track"
  | "at_risk"
  | "overdue";

export type GoalInsight = {
  percentage:number;
  remaining:number;
  daysRemaining:number|null;
  requiredMonthly:number|null;
  status:GoalStatus;
  statusLabel:string;
};

export function getGoalInsight(goal:Goal, now=new Date()):GoalInsight{
  const percentage=goal.target>0
    ? Math.min(100,Math.max(0,(goal.current/goal.target)*100))
    : 0;

  const remaining=Math.max(0,goal.target-goal.current);

  if(remaining<=0){
    return {
      percentage,
      remaining:0,
      daysRemaining:0,
      requiredMonthly:0,
      status:"completed",
      statusLabel:"Completed"
    };
  }

  if(!goal.deadline){
    return {
      percentage,
      remaining,
      daysRemaining:null,
      requiredMonthly:null,
      status:"on_track",
      statusLabel:"No deadline"
    };
  }

  const deadline=new Date(goal.deadline);
  const diffMs=deadline.getTime()-now.getTime();
  const daysRemaining=Math.ceil(diffMs/(1000*60*60*24));

  if(daysRemaining<0){
    return {
      percentage,
      remaining,
      daysRemaining,
      requiredMonthly:null,
      status:"overdue",
      statusLabel:"Overdue"
    };
  }

  const months=Math.max(daysRemaining/30.4375,1);
  const requiredMonthly=remaining/months;

  const status:GoalStatus=
    requiredMonthly>goal.target/6
      ? "at_risk"
      : "on_track";

  return {
    percentage,
    remaining,
    daysRemaining,
    requiredMonthly,
    status,
    statusLabel:status==="at_risk"?"At risk":"On track"
  };
}
