import { localAnalysisApi } from "../analysisApi";

jest.mock("jszip", () => ({
  loadAsync: jest.fn(),
}));

const FS = 60;
const DURATION = 12;
const TOTAL_SAMPLES = FS * DURATION;

function generateSensorCSV(deviceTag: number): string {
  const rows: string[] = [];

  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    const time = i / FS;
    let eulerX = 0;

    // Only the right thigh (DeviceTag 1) moves.
    // 2 seconds of neutral calibration, followed by 5 cycles.
    if (deviceTag === 1 && time >= 2) {
      const phase = (2 * Math.PI * (time - 2)) / 2;
      eulerX = 15 * (1 - Math.cos(phase));
    }

    const sampleTimeFine = Math.round(i * 1_000_000 / FS);

    rows.push(
      `${i},${sampleTimeFine},${eulerX},0,0,0,0,0,0`
    );
  }

  return [
    `DeviceTag: ${deviceTag}`,
    "PacketCounter,SampleTimeFine,Euler_X,Euler_Y,Euler_Z,FreeAcc_X,FreeAcc_Y,FreeAcc_Z,Status",
    ...rows,
  ].join("\n");
}

describe("Hip repetitions integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should detect repetitions from five right hip movement cycles", async () => {
    const mockZipContent: Record<string, string> = {
      "1_hip_test.csv": generateSensorCSV(1),
      "2_hip_test.csv": generateSensorCSV(2),
      "3_hip_test.csv": generateSensorCSV(3),
      "4_hip_test.csv": generateSensorCSV(4),
      "5_hip_test.csv": generateSensorCSV(5),
    };

    const mockZip = {
      files: Object.fromEntries(
        Object.entries(mockZipContent).map(([fileName, content]) => [
          fileName,
          {
            dir: false,
            async: jest.fn().mockResolvedValue(content),
          },
        ])
      ),
    };

    (require("jszip") as any).loadAsync.mockResolvedValue(mockZip);

    const result = await localAnalysisApi.analyzeZip("mock-zip-content", {
      artificialDelayMs: 0,
    });


    expect(result.hip.right.repetitions).toBe(5);
  });
});



