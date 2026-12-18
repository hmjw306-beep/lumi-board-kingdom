export function memoryStarLimit(pairs){
  return Math.ceil(pairs*1.5);
}

export function mazeStarLimit(stage){
  return stage.starLimit??(stage.limit?stage.limit-2:Infinity);
}
