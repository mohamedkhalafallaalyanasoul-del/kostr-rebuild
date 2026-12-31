import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/schemas/auth";

describe("loginSchema", () => {
  it("accepts a valid email and password", () => {
    expect(
      loginSchema.safeParse({
        email: "sender@example.com",
        password: "secure-pass-123"
      }).success
    ).toBe(true);
  });

  it("rejects an invalid email", () => {
    expect(
      loginSchema.safeParse({
        email: "not-an-email",
        password: "secure-pass-123"
      }).success
    ).toBe(false);
  });

  it("rejects passwords shorter than eight characters", () => {
    expect(
      loginSchema.safeParse({
        email: "sender@example.com",
        password: "short"
      }).success
    ).toBe(false);
  });
});

describe("registerSchema", () => {
  const validRegistration = {
    fullName: "KOSTR Sender",
    email: "sender@example.com",
    password: "secure-pass-123",
    confirmPassword: "secure-pass-123",
    acceptTerms: true
  };

  it("accepts valid registration data", () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    expect(
      registerSchema.safeParse({
        ...validRegistration,
        confirmPassword: "different-pass"
      }).success
    ).toBe(false);
  });

  it("requires terms acceptance", () => {
    expect(
      registerSchema.safeParse({
        ...validRegistration,
        acceptTerms: false
      }).success
    ).toBe(false);
  });

  it("rejects names shorter than two characters", () => {
    expect(
      registerSchema.safeParse({
        ...validRegistration,
        fullName: "A"
      }).success
    ).toBe(false);
  });
});
