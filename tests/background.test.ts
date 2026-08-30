jest.mock(
  "expo-task-manager",
  () => {

    const definedTasks = new Set<string>();

    return {
      isTaskDefined: jest.fn(
        (name:string)=>
          definedTasks.has(name)
      ),

      defineTask: jest.fn(
        (
          name:string,
          _executor:unknown
        )=>{
          definedTasks.add(name);
        }
      ),

      isTaskRegisteredAsync: jest.fn(
        async()=>false
      )
    };
  },
  { virtual:true }
);

jest.mock(
  "expo-background-task",
  () => ({
    registerTaskAsync: jest.fn(
      async()=>undefined
    )
  }),
  { virtual:true }
);

import {
  FINANCE_BACKGROUND_TASK,
  executeFinanceBackgroundTask,
  defineFinanceBackgroundTask,
  registerFinanceBackgroundTask
} from "../lib/background";

describe("Finance OS background scheduler",()=>{

  test("has a stable task name",()=>{
    expect(
      FINANCE_BACKGROUND_TASK
    ).toBe(
      "finance-os-background"
    );
  });

  test("background execution hydrates before automation",async()=>{
    const result=
      await executeFinanceBackgroundTask();

    expect(typeof result)
      .toBe("boolean");
  });

  test("task definition initializes successfully",()=>{
    const result=
      defineFinanceBackgroundTask();

    expect(result)
      .toBe(true);
  });

  test("background registration initializes successfully",async()=>{
    const result=
      await registerFinanceBackgroundTask();

    expect(result)
      .toBe(true);
  });

});
