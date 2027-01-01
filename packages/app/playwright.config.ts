import { defineConfig } from '@playwright/test'

// Tests that need a real GPU: they read what lands in the frame, load a heavy scene (the large
// models, the Apollo 11 tour) or boot the app twice. The CI runners have none - their software
// WebGPU takes far too long or loses its device - so CI leaves them out; they run on a machine with
// a GPU (npm run test:e2e). A single test elsewhere carries the tag @gpu instead.
const GPU_SPECS = [
  'apollo11Tour.spec.ts',
  'cabinTours.spec.ts',
  'columbiaLesson.spec.ts',
  'coronaAndNightSide.spec.ts',
  'eagleLesson.spec.ts',
  'freeFlight.spec.ts',
  'launcherLesson.spec.ts',
  'moonPhasesLesson.spec.ts',
  'rendering.spec.ts',
  'saturnVLesson.spec.ts',
  'skyAndSmallBodies.spec.ts',
  'solarEclipseLesson.spec.ts',
  'sunLook.spec.ts',
]
const withoutGpu = !!process.env.CI

export default defineConfig({
  testDir: './e2e',
  testIgnore: withoutGpu ? GPU_SPECS : [],
  grepInvert: withoutGpu ? /@gpu/ : undefined,
  forbidOnly: !!process.env.CI,
  // On CI the scene renders in software (SwiftShader), and a label now and then shows a moment
  // after a test looks for it - a different test each run. Tried again there: a real failure fails
  // all three times, a slow one passes and is reported as flaky.
  retries: process.env.CI ? 2 : 0,
  webServer: {
    command: 'npm run dev',
    port: 5173,
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chromium',
    launchOptions: {
      // --enable-unsafe-swiftshader lets GPU-less machines (CI runners) fall back to SwiftShader's
      // software Vulkan instead of reporting no WebGPU adapter; machines with a GPU still use it.
      args: [
        '--enable-unsafe-webgpu',
        '--enable-features=Vulkan',
        '--use-gpu-in-tests',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
      ],
    },
  },
})
