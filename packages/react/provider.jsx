// packages/react/provider.jsx - GPUTableProvider: initializes WebGPU device and shares via context
import { createContext, useContext, useState, useEffect } from 'react';

const GPUDeviceContext = createContext(null);

function GPUTableProvider({ children, fallback = 'cpu', maxMemoryMB = 512 }) {
  const [device, setDevice] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        if (typeof navigator !== 'undefined' && navigator.gpu) {
          const adapter = await navigator.gpu.requestAdapter();
          if (adapter && !cancelled) {
            const dev = await adapter.requestDevice();
            if (!cancelled) setDevice(dev);
          }
        }
      } catch {
        // WebGPU not available
      }
      if (!cancelled) setReady(true);
    }

    init();
    return () => { cancelled = true; };
  }, []);

  const value = { device, fallback, maxMemoryMB, ready };

  return (
    <GPUDeviceContext.Provider value={value}>
      {children}
    </GPUDeviceContext.Provider>
  );
}

function useGPUDevice() {
  const ctx = useContext(GPUDeviceContext);
  return ctx ? ctx.device : null;
}

function useGPUContext() {
  return useContext(GPUDeviceContext);
}

export { GPUTableProvider, useGPUDevice, useGPUContext, GPUDeviceContext };
