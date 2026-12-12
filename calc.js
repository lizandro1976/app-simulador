function even(x){
 const n=Math.floor(x);
 return x-n===.5 ? n+(Math.abs(n)%2) : Math.round(x);
}
function simulate([balance,payment,years,inflation,rate],adjust,full=true){
 const points=full?[[balance,balance,payment]]:null;
 let end=null;
 for(let m=1;m<=years*12;m++){
  if(adjust && m>1 && m%12===1) payment=even(payment*(1+inflation/100));
  balance+=even(balance*rate/100);
  const paid=Math.min(balance,payment);
  balance-=paid;
  if(!balance && end===null) end=m;
  if(full) points.push([balance,even(balance/(1+inflation/100)**(m/12)),paid]);
  else if(!balance) return 0;
 }
 return full?{points,end}:even(balance/(1+inflation/100)**years);
}
function target([b,,y,f,r],a){
 const ok=p=>simulate([b,p,y,f,r],a,false)>=b;
 if(!ok(0)) return null;
 let lo=0,hi=b+even(b*r/100)+1;
 while(hi-lo>1){
  const mid=Math.floor((hi+lo)/2);
  if(ok(mid))lo=mid;else hi=mid;
 }
 return lo;
}
