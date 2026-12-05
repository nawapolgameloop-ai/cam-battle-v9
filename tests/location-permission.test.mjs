import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requestLocationPermission,locationError,LOCATION_OPTIONS} from '../src/location-permission.js';
test('location permission is requested immediately through browser API',()=>{
 let called=0,granted=false; const pos={coords:{accuracy:20}};
 requestLocationPermission({secure:true,geolocation:{getCurrentPosition(ok,err,options){called++;assert.deepEqual(options,LOCATION_OPTIONS);ok(pos);}},onGranted:v=>{assert.equal(v,pos);granted=true;},onError:assert.fail});
 assert.equal(called,1);assert.equal(granted,true);
});
test('insecure context, blocked policy and missing API are diagnosed',()=>{
 for(const options of [{secure:false},{secure:true,policy:{allowsFeature:()=>false}},{secure:true}]){let message;requestLocationPermission({...options,onGranted:assert.fail,onError:e=>message=locationError(e)});assert.ok(message);}
});
test('denial, unavailable location and timeout are distinguished',()=>{
 const messages=[];for(const code of [1,2,3])requestLocationPermission({secure:true,geolocation:{getCurrentPosition(ok,err){err({code});}},onGranted:assert.fail,onError:e=>messages.push(locationError(e))});assert.equal(new Set(messages).size,3);
});
test('synchronous browser exceptions are handled',()=>{let msg;requestLocationPermission({secure:true,geolocation:{getCurrentPosition(){throw Error('blocked');}},onGranted:assert.fail,onError:e=>msg=locationError(e)});assert.equal(msg,'blocked');});
