import { describe, expect, it } from "vitest";
import { validator, required, minLength, maxLength, email, phone, url, eq, hasNumber, hasUpperCase, hasLowerCase, hasSpecialChar, matchesPattern, pastDate, numberRange } from "../index";

describe("required", () => {
    it("fails on empty, whitespace and missing values", () => {
        expect(required("")).toBeDefined();
        expect(required("   ")).toBeDefined();
        expect(required(undefined)).toBeDefined();
        expect(required("x")).toBeUndefined();
    });
});

describe("format validators skip empty values", () => {
    const optional = [minLength(3), maxLength(3), email, phone, url, eq("a"), hasNumber, hasUpperCase, hasLowerCase, hasSpecialChar, matchesPattern(/x/, "no"), pastDate];
    it.each(optional.map((v, i) => [i, v] as const))("validator %i passes an empty value", (_, v) => {
        expect(v("")).toBeUndefined();
        expect(v(undefined)).toBeUndefined();
    });
});

describe("format validators", () => {
    it("checks lengths", () => {
        expect(minLength(3)("ab")).toEqual(["Must be at least 3 characters"]);
        expect(minLength(3)("abc")).toBeUndefined();
        expect(maxLength(3)("abcd")).toEqual(["Must be 3 characters or fewer"]);
    });

    it("checks email, phone and url", () => {
        expect(email("a@b.co")).toBeUndefined();
        expect(email("a@b")).toBeDefined();
        expect(phone("+15551234567")).toBeUndefined();
        expect(phone("abc")).toBeDefined();
        expect(url("example.com/path")).toBeUndefined();
        expect(url("example")).toBeDefined();
    });

    it("checks character classes and patterns", () => {
        expect(hasNumber("a1")).toBeUndefined();
        expect(hasNumber("a")).toBeDefined();
        expect(hasUpperCase("aB")).toBeUndefined();
        expect(hasLowerCase("AB")).toBeDefined();
        expect(hasSpecialChar("a!")).toBeUndefined();
        expect(matchesPattern(/^\d+$/, "digits only")("12a")).toEqual(["digits only"]);
    });

    it("checks equality and past dates", () => {
        expect(eq("secret")("secret")).toBeUndefined();
        expect(eq("secret")("other")).toEqual(["Values do not match"]);
        expect(pastDate("2000-01-01")).toBeUndefined();
        expect(pastDate("2999-01-01")).toBeDefined();
    });
});

describe("validator", () => {
    it("returns the first failing condition's messages", () => {
        expect(validator({ value: "", conditions: [required, email] })).toEqual(["This field is required"]);
        expect(validator({ value: "x", conditions: [required, email] })).toEqual(["Please enter a valid email address"]);
        expect(validator({ value: "a@b.co", conditions: [required, email] })).toBeUndefined();
    });
});

describe("numberRange", () => {
    it("checks both ends inclusively and rejects non-numbers", () => {
        const v = numberRange(1, 600);
        expect(v("1")).toBeUndefined();
        expect(v("600")).toBeUndefined();
        expect(v(" 30 ")).toBeUndefined();
        expect(v("0")).toEqual(["Must be between 1 and 600"]);
        expect(v("601")).toEqual(["Must be between 1 and 600"]);
        expect(v("abc")).toEqual(["Must be a number"]);
        expect(v("")).toBeUndefined();
    });

    it("takes one end alone", () => {
        expect(numberRange(5)("4")).toEqual(["Must be at least 5"]);
        expect(numberRange(undefined, 5)("6")).toEqual(["Must be at most 5"]);
        expect(numberRange(undefined, 5)("-100")).toBeUndefined();
    });
});
