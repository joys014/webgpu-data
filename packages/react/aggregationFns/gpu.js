// packages/react/aggregationFns/gpu.js - GPU aggregation function definitions

const gpuSum = { name: 'gpuSum', fn: 'sum' };
const gpuMean = { name: 'gpuMean', fn: 'mean' };
const gpuMin = { name: 'gpuMin', fn: 'min' };
const gpuMax = { name: 'gpuMax', fn: 'max' };
const gpuCount = { name: 'gpuCount', fn: 'count' };
const gpuStd = { name: 'gpuStd', fn: 'std' };
const gpuVariance = { name: 'gpuVariance', fn: 'variance' };
const gpuMedian = { name: 'gpuMedian', fn: 'median' };
const gpuCountDistinct = { name: 'gpuCountDistinct', fn: 'countDistinct' };

export {
  gpuSum, gpuMean, gpuMin, gpuMax, gpuCount,
  gpuStd, gpuVariance, gpuMedian, gpuCountDistinct,
};
