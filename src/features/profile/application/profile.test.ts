import { describe, expect, it } from "vitest";
import { createProfile as sharedProfile } from "../../../shared/application/profile.svelte";
import { PROFILE_PATH } from "../../../shared/data/profile";
import { createProfile } from "./profile.svelte";

describe("profile resource", () => {
  it("is the shared profile loader on the one profile path", () => {
    expect(PROFILE_PATH).toBe("/api/v1/me/profile");
    expect(createProfile).toBe(sharedProfile);
  });
});
