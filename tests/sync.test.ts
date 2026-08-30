import {describe,it,expect} from "@jest/globals";
import {chooseLatest} from "../lib/syncQueue";

describe("sync conflict resolution",()=>{
 it("chooses the higher client version",()=>{
  const local:any={id:"1",version:20,name:"Local"};
  const remote:any={id:"1",version:10,name:"Remote"};
  expect(chooseLatest(local,remote).name).toBe("Local");
 });
 it("chooses remote when its version is newer",()=>{
  const local:any={id:"1",version:2,name:"Local"};
  const remote:any={id:"1",version:9,name:"Remote"};
  expect(chooseLatest(local,remote).name).toBe("Remote");
 });
});
