import assert from "node:assert/strict";
import { describe, it } from "node:test";

import hre, { network } from "hardhat";

describe("EDR deployment size bug", async () => {
  const { viem } = await network.connect();

  it("deployment size in gas stats includes ABI-encoded constructor args", async () => {
    // Short greeting: ABI args = offset(32) + length(32) + data(32) = 96 bytes
    await viem.sendDeploymentTransaction("Greeter", ["Hi"]);

    // Long greeting (33 chars): ABI args = offset(32) + length(32) + data(64) = 128 bytes
    await viem.sendDeploymentTransaction("Greeter", ["A".repeat(33)]);

    const analytics = (hre as any)._gasAnalytics;
    if (analytics === undefined) {
      console.log("Re-run with --gasStats to see deployment sizes");
      return;
    }

    const deployments = analytics.gasMeasurements.filter(
      (m: any) => m.type === "deployment",
    );

    for (const m of deployments) {
      console.log(`Greeter deployment: gas=${m.gas}, size=${m.size} bytes`);
    }

    assert.equal(deployments.length, 2);
    // The sizes should differ by 32 bytes (one extra ABI slot for the longer string)
    assert.equal(
      Math.abs(deployments[1].size - deployments[0].size),
      32,
      "EDR size includes constructor args — same contract, different sizes",
    );
  });
});
