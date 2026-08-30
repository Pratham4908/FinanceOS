jest.mock(
  "expo-task-manager",
  () => ({
    isTaskDefined: jest.fn(() => true),
    defineTask: jest.fn()
  }),
  { virtual:true }
);

jest.mock(
  "expo-background-fetch",
  () => ({
    BackgroundFetchResult:{
      NewData:"new-data",
      Failed:"failed"
    },

    BackgroundFetchStatus:{
      Denied:"denied",
      Available:"available"
    },

    getStatusAsync:jest.fn(
      async()=> "available"
    ),

    registerTaskAsync:jest.fn(
      async()=>undefined
    )
  }),
  { virtual:true }
);

import {
  executeFinanceBackgroundTask
} from "../lib/background";

import {
  useFinanceStore
} from "../lib/store";

describe(
  "background execution idempotency",
  ()=>{

    test(
      "background execution completes successfully",
      async()=>{

        const result=
          await executeFinanceBackgroundTask();

        expect(result)
          .toBe(true);
      }
    );

    test(
      "repeated background execution does not crash",
      async()=>{

        const first=
          await executeFinanceBackgroundTask();

        const second=
          await executeFinanceBackgroundTask();

        expect(first)
          .toBe(true);

        expect(second)
          .toBe(true);

        const state=
          useFinanceStore.getState();

        expect(
          Array.isArray(state.transactions)
        ).toBe(true);

        expect(
          Array.isArray(state.recurring)
        ).toBe(true);
      }
    );

  }
);
