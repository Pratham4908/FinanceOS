import{describe,it,expect}from"@jest/globals";
import{errorMessage}from"../lib/errors";
describe("errorMessage",()=>{
 it("uses Error messages",()=>expect(errorMessage(new Error("Network failed"))).toBe("Network failed"));
 it("uses fallback for unknown values",()=>expect(errorMessage(null,"Fallback")).toBe("Fallback"));
});
