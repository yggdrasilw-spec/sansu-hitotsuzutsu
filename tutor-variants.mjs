// Same phase sequence. Never mutate the exported question arrays.
const carry=[
 [[8,5],[9,3],[6,6]],[[7,4],[3,8],[5,7]],[[4,9],[3,9],[5,9]]
]
// Fixed targets from DivisionData.variant. A digit represents divisor or quotient.
const division=[[35,27,24],[38,26,54],[42,33,26],[44,27,32],[28,28,43]]
export function alternate(unit,index,stage,divisionData,fractionData){
 if(unit==='carry')return carry[index]
 if(unit==='division')return stage.rows.map((r,i)=>{
  const target=division[index][i]
  for(let round=1;round<=40;round++){
   const row=divisionData.variant(r,round,false)
   if(row.d*10+row.q===target)return {...row,contrast:r.contrast}
  }
  throw Error('Unknown division variant')
 })
 return stage.rows.map((_,i)=>fractionData.variant(stage,i,'practice'))
}
