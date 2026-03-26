// packages/react/filterFns/gpu.js - Built-in GPU filter functions

const gpuEquals = { name: 'gpuEquals', operator: '==' };
const gpuNotEquals = { name: 'gpuNotEquals', operator: '!=' };
const gpuGreaterThan = { name: 'gpuGreaterThan', operator: '>' };
const gpuGreaterEqual = { name: 'gpuGreaterEqual', operator: '>=' };
const gpuLessThan = { name: 'gpuLessThan', operator: '<' };
const gpuLessEqual = { name: 'gpuLessEqual', operator: '<=' };
const gpuRange = { name: 'gpuRange', operator: 'between' };
const gpuInSet = { name: 'gpuInSet', operator: 'in' };
const gpuIsNull = { name: 'gpuIsNull', operator: 'isNull' };
const gpuIsNotNull = { name: 'gpuIsNotNull', operator: 'isNotNull' };
const gpuThreshold = { name: 'gpuThreshold', operator: '>=' };

function createGPUFilterFn({ name, expression, paramType }) {
  return { name, expression, paramType, custom: true };
}

export {
  gpuEquals,
  gpuNotEquals,
  gpuGreaterThan,
  gpuGreaterEqual,
  gpuLessThan,
  gpuLessEqual,
  gpuRange,
  gpuInSet,
  gpuIsNull,
  gpuIsNotNull,
  gpuThreshold,
  createGPUFilterFn,
};
