import test from "node:test";import assert from "node:assert";
import {validateSub,advanceRenewal,summarize} from "../src/index.js";
test("validate",()=>{assert.equal(validateSub({name:"x",amount:10,currency:"IRT",period:"monthly"}).value.name,"x");assert.ok(validateSub({name:"",amount:1,currency:"IRT",period:"monthly"}).error)});
test("advance",()=>{assert.equal(advanceRenewal("2026-01-31","monthly"),"2026-02-28");assert.equal(advanceRenewal("2026-01-01","weekly"),"2026-01-08")});
test("summary isolation of currencies",()=>{const s=summarize([{name:"a",amount:120,currency:"IRT",period:"yearly",active:1,category:"hosting",next_renewal:"2026-12-27"}], "2026-12-26");assert.equal(s.totals.IRT.monthly,10);assert.equal(s.upcoming[0].days_left,1)});
