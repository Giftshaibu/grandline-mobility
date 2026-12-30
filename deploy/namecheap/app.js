// Build with NITRO_PRESET=node-server before starting Passenger.
import('../../.output/server/index.mjs').catch(() => {
  console.error('Grandline Mobility startup failed. Check the private application logs.');
  process.exitCode = 1;
});
