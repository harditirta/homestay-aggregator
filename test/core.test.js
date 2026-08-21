import test from "node:test";
import assert from "node:assert/strict";
import { bookingNet, findConflicts, nightsBetween, occupancy, platformRate } from "../core.js";

test("calculates stay length",()=>assert.equal(nightsBetween("2026-09-01","2026-09-04"),3));
test("calculates platform markup and rounding",()=>assert.equal(platformRate(301,{percent:15,roundTo:5}),345));
test("calculates expected booking net",()=>assert.equal(bookingNet({gross:1000,commission:150,taxes:20,cleaningFee:60}),890));
test("detects same-property overlap but allows back-to-back stays",()=>{
  const bookings=[{id:"a",propertyId:"p1",checkIn:"2026-09-01",checkOut:"2026-09-04",status:"Confirmed"}];
  assert.equal(findConflicts({id:"b",propertyId:"p1",checkIn:"2026-09-03",checkOut:"2026-09-05",status:"Confirmed"},bookings).length,1);
  assert.equal(findConflicts({id:"c",propertyId:"p1",checkIn:"2026-09-04",checkOut:"2026-09-05",status:"Confirmed"},bookings).length,0);
});
test("calculates occupancy over a window",()=>assert.equal(occupancy([{propertyId:"p1",checkIn:"2026-09-01",checkOut:"2026-09-04",status:"Confirmed"}],"p1","2026-09-01","2026-09-11"),30));
